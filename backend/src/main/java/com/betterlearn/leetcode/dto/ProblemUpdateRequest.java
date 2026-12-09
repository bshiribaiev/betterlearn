package com.betterlearn.leetcode.dto;

import java.time.LocalDate;

// complexity: the time complexity, as sent by extension versions before 1.0.2.
public record ProblemUpdateRequest(
        String title,
        String notes,
        LocalDate lastReviewed,
        String difficulty,
        String timeComplexity,
        String spaceComplexity,
        String url,
        String complexity
) {
    public String timeComplexityOrLegacy() {
        return timeComplexity != null ? timeComplexity : complexity;
    }
}
