package com.betterlearn.leetcode;

import com.betterlearn.leetcode.dto.ProblemCreateRequest;
import com.betterlearn.leetcode.dto.ProblemResponse;
import com.betterlearn.leetcode.dto.ProblemUpdateRequest;
import com.betterlearn.leetcode.dto.ReviewResponse;
import com.betterlearn.spacedrepetition.Sm2Result;
import com.betterlearn.spacedrepetition.Sm2Service;
import com.betterlearn.user.User;
import com.betterlearn.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class LeetcodeService {

    private static final Logger log = LoggerFactory.getLogger(LeetcodeService.class);

    private final LeetcodeRepository problemRepo;
    private final LeetcodeReviewRepository reviewRepo;
    private final UserRepository userRepo;
    private final Sm2Service sm2Service;
    private final RestTemplate restTemplate;

    public LeetcodeService(LeetcodeRepository problemRepo,
                           LeetcodeReviewRepository reviewRepo,
                           UserRepository userRepo,
                           Sm2Service sm2Service,
                           RestTemplate restTemplate) {
        this.problemRepo = problemRepo;
        this.reviewRepo = reviewRepo;
        this.userRepo = userRepo;
        this.sm2Service = sm2Service;
        this.restTemplate = restTemplate;
    }

    @PostConstruct
    void onStartup() {
        backfillDifficulties();
    }

    public List<ProblemResponse> findAll(Long userId) {
        return problemRepo.findAllByUserId(userId, com.betterlearn.common.UserClock.today()).stream()
                .map(ProblemResponse::from)
                .toList();
    }

    public List<ProblemResponse> findDue(Long userId) {
        return problemRepo.findDueByUserId(userId, com.betterlearn.common.UserClock.today()).stream()
                .map(ProblemResponse::from)
                .toList();
    }

    @Transactional
    public ProblemResponse create(Long userId, ProblemCreateRequest request) {
        if (problemRepo.existsByUserIdAndUrl(userId, request.url())) {
            throw new IllegalArgumentException("Problem already tracked: " + request.url());
        }

        User user = userRepo.getReferenceById(userId);
        String slug = parseSlugFromUrl(request.url());
        LeetcodeQuestion question = slug != null ? fetchQuestionFromLeetCode(slug) : LeetcodeQuestion.UNKNOWN;
        String title = chooseTitle(request, question);

        String confidence = request.confidence() != null ? request.confidence() : "none";
        LeetcodeProblem problem = new LeetcodeProblem(user, request.url(), title, request.notes(), confidence);

        String difficulty = request.difficulty() != null ? request.difficulty() : question.difficulty();
        if (difficulty != null) problem.setDifficulty(difficulty);

        if (!"none".equals(confidence)) {
            int quality = confidenceToQuality(confidence);
            Sm2Result result = sm2Service.calculate(
                    problem.getEasinessFactor(), problem.getRepetition(),
                    problem.getIntervalDays(), quality);
            problem.applySmResult(result.easinessFactor(), result.repetition(),
                    result.intervalDays(), result.nextReview(), result.status());
        }

        return ProblemResponse.from(problemRepo.save(problem));
    }

    // LeetCode's own title beats one rebuilt from the slug, which can't know "II" or "Pow(x, n)".
    private static String chooseTitle(ProblemCreateRequest request, LeetcodeQuestion question) {
        if (request.title() != null && !request.title().isBlank()) return request.title();
        if (question.title() != null) return question.title();
        return parseTitleFromUrl(request.url());
    }

    @Transactional
    public ProblemResponse update(Long userId, Long problemId, ProblemUpdateRequest request) {
        LeetcodeProblem problem = findOwnedProblem(userId, problemId);

        if (request.title() != null) problem.setTitle(request.title());
        if (request.notes() != null) problem.setNotes(request.notes());
        if (request.lastReviewed() != null) problem.setLastReviewed(request.lastReviewed());
        if (request.difficulty() != null) problem.setDifficulty(request.difficulty());
        if (request.timeComplexityOrLegacy() != null) problem.setTimeComplexity(request.timeComplexityOrLegacy());
        if (request.spaceComplexity() != null) problem.setSpaceComplexity(request.spaceComplexity());
        if (request.url() != null) changeUrl(userId, problem, request.url().trim());

        return ProblemResponse.from(problemRepo.save(problem));
    }

    // The extension finds a problem by the slug in its link, so a link without one can't be matched.
    private void changeUrl(Long userId, LeetcodeProblem problem, String url) {
        if (url.equals(problem.getUrl())) return;
        String slug = parseSlugFromUrl(url);
        if (slug == null || slug.isBlank()) {
            throw new IllegalArgumentException("Link must point to a problem page (/problems/<name>): " + url);
        }
        if (problemRepo.existsByUserIdAndUrl(userId, url)) {
            throw new IllegalArgumentException("Problem already tracked: " + url);
        }
        problem.setUrl(url);
    }

    @Transactional
    public ProblemResponse reschedule(Long userId, Long problemId, java.time.LocalDate nextReview) {
        LeetcodeProblem problem = findOwnedProblem(userId, problemId);
        problem.setNextReview(nextReview);
        int gap = (int) java.time.temporal.ChronoUnit.DAYS.between(com.betterlearn.common.UserClock.today(), nextReview);
        if (gap > 0) problem.setIntervalDays(gap);
        return ProblemResponse.from(problemRepo.save(problem));
    }

    @Transactional
    public void delete(Long userId, Long problemId) {
        LeetcodeProblem problem = findOwnedProblem(userId, problemId);
        problemRepo.delete(problem);
    }

    @Transactional
    public ProblemResponse submitReview(Long userId, Long problemId, int quality) {
        LeetcodeProblem problem = findOwnedProblem(userId, problemId);

        Sm2Result result = sm2Service.calculate(
                problem.getEasinessFactor(),
                problem.getRepetition(),
                problem.getIntervalDays(),
                quality,
                daysSinceLastReview(problem)
        );

        problem.applySmResult(
                result.easinessFactor(),
                result.repetition(),
                result.intervalDays(),
                result.nextReview(),
                result.status()
        );
        problem.setConfidence(deriveConfidence(quality));
        problem.setLastReviewed(com.betterlearn.common.UserClock.today());

        reviewRepo.save(new LeetcodeReview(problem, quality));
        return ProblemResponse.from(problemRepo.save(problem));
    }

    private static int daysSinceLastReview(LeetcodeProblem problem) {
        if (problem.getLastReviewed() == null) return 0;
        long days = java.time.temporal.ChronoUnit.DAYS.between(problem.getLastReviewed(), com.betterlearn.common.UserClock.today());
        return (int) Math.max(0, days);
    }

    public List<ReviewResponse> getHistory(Long userId, Long problemId) {
        findOwnedProblem(userId, problemId);
        return reviewRepo.findByProblemIdOrderByReviewedAtDesc(problemId).stream()
                .map(ReviewResponse::from)
                .toList();
    }

    private LeetcodeProblem findOwnedProblem(Long userId, Long problemId) {
        LeetcodeProblem problem = problemRepo.findById(problemId)
                .orElseThrow(() -> new IllegalArgumentException("Problem not found"));

        if (!problem.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Problem not found");
        }
        return problem;
    }

    static int confidenceToQuality(String confidence) {
        return switch (confidence) {
            case "low" -> 1;
            case "average" -> 3;
            case "high" -> 5;
            default -> 3;
        };
    }

    static String deriveConfidence(int quality) {
        if (quality <= 2) return "low";
        if (quality <= 3) return "average";
        return "high";
    }

    static String parseTitleFromUrl(String url) {
        String path = url.replaceAll("\\?.*", "").replaceAll("/$", "");

        // Extract slug from /problems/<slug> pattern
        int problemsIdx = path.indexOf("/problems/");
        if (problemsIdx >= 0) {
            String afterProblems = path.substring(problemsIdx + "/problems/".length());
            String slug = afterProblems.contains("/")
                    ? afterProblems.substring(0, afterProblems.indexOf('/'))
                    : afterProblems;
            return slugToTitle(slug);
        }

        // Fallback: use last path segment
        String slug = path.substring(path.lastIndexOf('/') + 1);
        return slugToTitle(slug);
    }

    @Transactional
    public int backfillDifficulties() {
        List<LeetcodeProblem> problems = problemRepo.findAllWithoutDifficulty();
        int updated = 0;
        for (LeetcodeProblem p : problems) {
            String slug = parseSlugFromUrl(p.getUrl());
            if (slug == null) continue;
            String difficulty = fetchQuestionFromLeetCode(slug).difficulty();
            if (difficulty != null) {
                p.setDifficulty(difficulty);
                problemRepo.save(p);
                updated++;
            }
        }
        log.info("Backfilled difficulty for {} / {} problems", updated, problems.size());
        return updated;
    }

    static String parseSlugFromUrl(String url) {
        String path = url.replaceAll("\\?.*", "").replaceAll("/$", "");
        int idx = path.indexOf("/problems/");
        if (idx < 0) return null;
        String after = path.substring(idx + "/problems/".length());
        return after.contains("/") ? after.substring(0, after.indexOf('/')) : after;
    }

    private record LeetcodeQuestion(String title, String difficulty) {
        static final LeetcodeQuestion UNKNOWN = new LeetcodeQuestion(null, null);
    }

    private LeetcodeQuestion fetchQuestionFromLeetCode(String slug) {
        try {
            String query = "query { question(titleSlug: \"" + slug + "\") { title difficulty } }";
            Map<String, Object> body = Map.of("query", query);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Referer", "https://leetcode.com");

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            JsonNode response = restTemplate.postForObject("https://leetcode.com/graphql", request, JsonNode.class);
            if (response == null) return LeetcodeQuestion.UNKNOWN;
            JsonNode question = response.path("data").path("question");
            String title = question.path("title").asText(null);
            String difficulty = question.path("difficulty").asText(null);
            return new LeetcodeQuestion(title, difficulty != null ? difficulty.toLowerCase() : null);
        } catch (Exception e) {
            log.warn("Failed to fetch LeetCode question for {}: {}", slug, e.getMessage());
            return LeetcodeQuestion.UNKNOWN;
        }
    }

    // Fallback when LeetCode can't be reached. Sequels like "House Robber II" keep their numerals.
    private static final java.util.Set<String> ROMAN_NUMERALS = java.util.Set.of("ii", "iii", "iv", "v", "vi");

    private static String slugToTitle(String slug) {
        String title = java.util.Arrays.stream(slug.split("-"))
                .filter(word -> !word.isEmpty())
                .map(LeetcodeService::capitalizeTitleWord)
                .collect(java.util.stream.Collectors.joining(" "));
        return title.isEmpty() ? slug : title;
    }

    private static String capitalizeTitleWord(String word) {
        if (ROMAN_NUMERALS.contains(word)) return word.toUpperCase();
        return Character.toUpperCase(word.charAt(0)) + word.substring(1);
    }
}
