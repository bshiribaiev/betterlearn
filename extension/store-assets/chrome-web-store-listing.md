# Chrome Web Store listing: BetterLearn: Spaced Repetition for LeetCode

## Package
Upload: a zip of extension/ without store-assets/ (cd extension && zip -r ~/Downloads/betterlearn-extension.zip . -x ".*" "store-assets/*")

## Store listing tab
Description:
Spaced repetition for LeetCode problems, so you remember the problems you've solved.

When your LeetCode submission is accepted, a BetterLearn panel opens on the right. Rate how it went (Bad, Good or Great) and BetterLearn schedules the next review: sooner for problems you struggled with, later for ones you nailed.

- Rate right after you solve: the panel opens on its own when a submission is Accepted.
- Say the complexity: after each rating, write the time and space complexity in your own words, so you never skip thinking about it.
- Start fresh next time: after you rate, the editor is reset to the starting code, so your next attempt is from scratch. Your accepted code stays in Submissions.
- See what's due: the review queue shows every problem due today, on LeetCode and NeetCode. Open any problem in one click.
- Edit anything: difficulty, review dates, notes, complexity and the problem link.

Sign in with your BetterLearn account (email and password, or Google). Free.

Category: Education (or Developer Tools)
Language: English
Icon: extension/store-assets/store-icon-128.png
Screenshots (1280x800):
  extension/store-assets/store-1-rate.png
  extension/store-assets/store-2-complexity.png
  extension/store-assets/store-3-queue.png
Homepage URL: https://betterlearn.app
Support URL: https://betterlearn.app

## Privacy tab
Single purpose:
Track LeetCode and NeetCode problems with spaced repetition: rate a problem after solving it, record its complexity, and see which problems are due for review.

Permission justifications:
- storage: keeps the user's BetterLearn sign-in on their computer so they stay signed in.
- alarms: refreshes the toolbar badge count of problems due for review once an hour.
- identity: runs "Continue with Google" sign-in in a Chrome sign-in window.
- Host permission https://betterlearn.app/*: the extension's only server; it loads and saves the user's tracked problems there.
- Content scripts on leetcode.com and neetcode.io: show the BetterLearn panel on problem pages, detect an accepted submission, read which problem is open, and reset the code editor after a rating.

Remote code: No, I am not using remote code. (All JavaScript is in the package.)

Data usage, check:
- Personally identifiable information (email address, name)
- Authentication information (sign-in token)
- Website content (which LeetCode/NeetCode problem is open; the user's notes and complexity answers)
Certify all three: not sold to third parties; not used for unrelated purposes; not used for creditworthiness or lending.

Privacy policy URL: https://betterlearn.app/privacy

## Distribution tab
Visibility: Public. Regions: all.
