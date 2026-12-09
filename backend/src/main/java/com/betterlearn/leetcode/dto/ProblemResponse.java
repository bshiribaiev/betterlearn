package com.betterlearn.leetcode.dto;

import com.betterlearn.leetcode.LeetcodeProblem;

import java.time.LocalDate;

public record ProblemResponse(
        Long id,
        String url,
        String title,
        String notes,
        LocalDate firstAttempted,
        LocalDate nextReview,
        LocalDate lastReviewed,
        int intervalDays,
        double easinessFactor,
        int repetition,
        String status,
        String confidence,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        // The time complexity again, for extension versions before 1.0.2.
        String complexity
) {
    public static ProblemResponse from(LeetcodeProblem p) {
        return new ProblemResponse(
                p.getId(), p.getUrl(), p.getTitle(), p.getNotes(),
                p.getFirstAttempted(), p.getNextReview(), p.getLastReviewed(),
                p.getIntervalDays(), p.getEasinessFactor(), p.getRepetition(),
                p.getStatus(), p.getConfidence(), p.getDifficulty(),
                p.getTimeComplexity(), p.getSpaceComplexity(), p.getTimeComplexity()
        );
    }
}
