-- The extension now asks for time and space complexity separately; earlier answers were about time.
ALTER TABLE leetcode_problems RENAME COLUMN complexity TO time_complexity;
ALTER TABLE leetcode_problems ADD COLUMN space_complexity TEXT;
