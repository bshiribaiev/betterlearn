-- Titles built from the URL slug capitalized sequel numerals as words ("House Robber Ii").
UPDATE leetcode_problems SET title = regexp_replace(title, '\mIii\M', 'III', 'g') WHERE title ~ '\mIii\M';
UPDATE leetcode_problems SET title = regexp_replace(title, '\mIi\M', 'II', 'g') WHERE title ~ '\mIi\M';
UPDATE leetcode_problems SET title = regexp_replace(title, '\mIv\M', 'IV', 'g') WHERE title ~ '\mIv\M';
UPDATE leetcode_problems SET title = regexp_replace(title, '\mVi\M', 'VI', 'g') WHERE title ~ '\mVi\M';
