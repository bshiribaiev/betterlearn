package com.betterlearn.spacedrepetition;

import org.springframework.stereotype.Service;

import com.betterlearn.common.UserClock;

import java.time.LocalDate;

@Service
public class Sm2Service {

    private static final int PERFECT_QUALITY = 5;
    private static final int FIRST_PERFECT_INTERVAL_DAYS = 4;

    // For callers that don't track when the item was last reviewed.
    public Sm2Result calculate(double easinessFactor, int repetition,
                               int intervalDays, int quality) {
        return calculate(easinessFactor, repetition, intervalDays, quality, 0);
    }

    // elapsedDays: days since the last review. When it's longer than intervalDays the item was
    // reviewed late and still remembered, so the next gap grows from the gap that actually passed.
    public Sm2Result calculate(double easinessFactor, int repetition,
                               int intervalDays, int quality, int elapsedDays) {
        if (quality < 0 || quality > 5) {
            throw new IllegalArgumentException("Quality must be 0-5, got: " + quality);
        }

        double newEf = easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
        newEf = Math.max(1.3, newEf);

        int newRepetition = quality < 3 ? 0 : repetition + 1;
        int newInterval = quality < 3
                ? 1
                : nextInterval(newRepetition, Math.max(intervalDays, elapsedDays), newEf, quality);

        LocalDate nextReview = UserClock.today().plusDays(newInterval);
        String status = deriveStatus(newRepetition, newInterval);

        return new Sm2Result(newEf, newRepetition, newInterval, nextReview, status);
    }

    // Early steps are fixed, but never shorter than the gap the user just proved they can handle.
    // A perfect first answer skips the 1-day step, as Anki's "Easy" does.
    private int nextInterval(int newRepetition, int gapDays, double newEf, int quality) {
        return switch (newRepetition) {
            case 1 -> Math.max(quality == PERFECT_QUALITY ? FIRST_PERFECT_INTERVAL_DAYS : 1, gapDays);
            case 2 -> Math.max(6, gapDays);
            default -> (int) Math.round(gapDays * newEf);
        };
    }

    private String deriveStatus(int repetition, int interval) {
        if (repetition == 0) return "learning";
        if (interval >= 21) return "mastered";
        if (interval >= 7) return "review";
        return "learning";
    }
}
