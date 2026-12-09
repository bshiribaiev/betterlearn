package com.betterlearn.leetcode;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LeetcodeServiceUrlParsingTest {

    private static final String LEETCODE_URL = "https://leetcode.com/problems/two-sum/";
    private static final String NEETCODE_URL = "https://neetcode.io/problems/sliding-window-maximum/question";

    @Test
    void leetcodeUrl_parsesSlug() {
        assertEquals("two-sum", LeetcodeService.parseSlugFromUrl(LEETCODE_URL));
    }

    @Test
    void leetcodeUrl_parsesTitle() {
        assertEquals("Two Sum", LeetcodeService.parseTitleFromUrl(LEETCODE_URL));
    }

    @Test
    void neetcodeUrl_parsesSlug() {
        assertEquals("sliding-window-maximum", LeetcodeService.parseSlugFromUrl(NEETCODE_URL));
    }

    @Test
    void neetcodeUrl_parsesTitle() {
        assertEquals("Sliding Window Maximum", LeetcodeService.parseTitleFromUrl(NEETCODE_URL));
    }

    @Test
    void sequelTitle_keepsRomanNumeral() {
        assertEquals("House Robber II",
                LeetcodeService.parseTitleFromUrl("https://leetcode.com/problems/house-robber-ii/"));
        assertEquals("Single Number III",
                LeetcodeService.parseTitleFromUrl("https://leetcode.com/problems/single-number-iii/"));
    }

    @Test
    void neetcodeUrlWithQueryString_parsesSlug() {
        assertEquals("sliding-window-maximum",
                LeetcodeService.parseSlugFromUrl(NEETCODE_URL + "?list=neetcode150"));
    }
}
