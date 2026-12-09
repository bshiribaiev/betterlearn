package com.betterlearn.leetcode;

import com.betterlearn.leetcode.dto.ProblemUpdateRequest;
import com.betterlearn.spacedrepetition.Sm2Service;
import com.betterlearn.user.User;
import com.betterlearn.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestTemplate;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class LeetcodeServiceUrlUpdateTest {

    private static final long USER_ID = 1L;
    private static final long PROBLEM_ID = 7L;
    private static final String OLD_URL = "https://neetcode.io/problems/two-sum/question";
    private static final String NEW_URL = "https://leetcode.com/problems/two-sum/";

    private LeetcodeRepository problemRepo;
    private LeetcodeService service;
    private LeetcodeProblem problem;

    @BeforeEach
    void setUp() {
        problemRepo = mock(LeetcodeRepository.class);
        service = new LeetcodeService(problemRepo, mock(LeetcodeReviewRepository.class),
                mock(UserRepository.class), mock(Sm2Service.class), mock(RestTemplate.class));

        User owner = mock(User.class);
        when(owner.getId()).thenReturn(USER_ID);
        problem = new LeetcodeProblem(owner, OLD_URL, "Two Sum", null, "none");
        when(problemRepo.findById(PROBLEM_ID)).thenReturn(Optional.of(problem));
        when(problemRepo.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
    }

    private ProblemUpdateRequest urlChange(String url) {
        return new ProblemUpdateRequest(null, null, null, null, null, null, url, null);
    }

    @Test
    void newProblemLink_isSaved() {
        service.update(USER_ID, PROBLEM_ID, urlChange("  " + NEW_URL + " "));
        assertEquals(NEW_URL, problem.getUrl());
    }

    @Test
    void linkWithoutProblemSlug_isRejected() {
        assertThrows(IllegalArgumentException.class,
                () -> service.update(USER_ID, PROBLEM_ID, urlChange("https://leetcode.com/problems/")));
        assertEquals(OLD_URL, problem.getUrl());
    }

    @Test
    void linkAlreadyTrackedByAnotherProblem_isRejected() {
        when(problemRepo.existsByUserIdAndUrl(USER_ID, NEW_URL)).thenReturn(true);
        assertThrows(IllegalArgumentException.class,
                () -> service.update(USER_ID, PROBLEM_ID, urlChange(NEW_URL)));
        assertEquals(OLD_URL, problem.getUrl());
    }

    @Test
    void legacyComplexityField_isSavedAsTimeComplexity() {
        service.update(USER_ID, PROBLEM_ID, new ProblemUpdateRequest(null, null, null, null, null, null, null, "O(n)"));
        assertEquals("O(n)", problem.getTimeComplexity());
    }

    @Test
    void timeAndSpaceComplexity_areSavedSeparately() {
        service.update(USER_ID, PROBLEM_ID, new ProblemUpdateRequest(null, null, null, null, "O(n)", "O(1)", null, null));
        assertEquals("O(n)", problem.getTimeComplexity());
        assertEquals("O(1)", problem.getSpaceComplexity());
    }

    @Test
    void sameLink_isNotCheckedAgainstOtherProblems() {
        service.update(USER_ID, PROBLEM_ID, urlChange(OLD_URL));
        verify(problemRepo, never()).existsByUserIdAndUrl(any(), any());
    }
}
