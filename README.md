[![Contributors](https://img.shields.io/github/contributors/bshiribaiev/betterlearn.svg?style=for-the-badge)](https://github.com/bshiribaiev/betterlearn/graphs/contributors)
[![Stars](https://img.shields.io/github/stars/bshiribaiev/betterlearn.svg?style=for-the-badge)](https://github.com/bshiribaiev/betterlearn/stargazers)
[![Issues](https://img.shields.io/github/issues/bshiribaiev/betterlearn.svg?style=for-the-badge)](https://github.com/bshiribaiev/betterlearn/issues)
[![License](https://img.shields.io/github/license/bshiribaiev/betterlearn.svg?style=for-the-badge)](https://github.com/bshiribaiev/betterlearn/blob/main/LICENSE)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-blue?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/shiribaiev/)

<div align="center">
  <img src="frontend/public/favicon.svg" alt="BetterLearn" width="80" height="80"/>
  <h3>BetterLearn</h3>
  <p>Spaced repetition learning app with notes and AI-generated quizzes/flashcards, plus a Chrome extension for LeetCode practice.<br/>Built to actually retain what you study.</p>
  <a href="https://betterlearn.app" target="_blank">Visit</a> ·
  <a href="https://github.com/bshiribaiev/betterlearn/issues">Report Bug</a> ·
  <a href="https://github.com/bshiribaiev/betterlearn/issues">Request Feature</a>
</div>

<br/>

<div align="center">
  <img src="walkthrough.gif" alt="Walkthrough" width="700"/>
</div>

<details>
  <summary>Table of Contents</summary>

  - [About the Project](#about-the-project)
  - [Built With](#built-with)
  - [Architecture](#architecture)
  - [Getting Started](#getting-started)
  - [LeetCode Chrome Extension](#leetcode-chrome-extension)
  - [License](#license)
</details>

## About the Project

BetterLearn is a full-stack spaced repetition app that helps you retain what you study. Instead of cramming, it uses the SM-2 algorithm (same as Anki) to schedule reviews at optimal intervals.

- Take notes on any topic, and Gemini generates quizzes from your content
- Define terms in your notes and review them as flashcards
- Track LeetCode problems with automatic review scheduling from a Chrome extension on LeetCode and NeetCode (the web app has no LeetCode page)
- Add vocabulary words with AI-generated definitions
- One dashboard shows everything due today across all modules

## Architecture

![System Architecture](system-architecture.png)

## Built With

* [![Angular](https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
* [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
* [![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
* [![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)](https://spring.io/projects/spring-boot)
* [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
* [![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
* [![AWS](https://img.shields.io/badge/AWS-232F3E?style=for-the-badge&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/)
* [![Flyway](https://img.shields.io/badge/Flyway-CC0200?style=for-the-badge&logo=flyway&logoColor=white)](https://flywaydb.org/)

## Getting Started

### Prerequisites

* Java 21+
* Node.js 18+
* Docker (for PostgreSQL)

### Installation

1. Clone the repo
   ```sh
   git clone https://github.com/bshiribaiev/betterlearn.git
   ```
2. Start PostgreSQL
   ```sh
   docker compose -f docker-compose.dev.yml up -d
   ```
3. Set up the backend
   ```sh
   cd backend
   cp .env.example .env    # fill in GEMINI_API_KEY, Google OAuth keys
   ./mvnw spring-boot:run
   ```
4. Set up the frontend
   ```sh
   cd frontend
   npm install
   npx ng serve
   ```
5. Open [http://localhost:4200](http://localhost:4200)

## LeetCode Chrome Extension

The `extension/` folder holds a Chrome extension that brings LeetCode tracking onto LeetCode and NeetCode. It is the only place to track LeetCode problems; the web app doesn't show them. It signs in with your BetterLearn account and stores problems through the same backend.

- **Panel on the page:** on LeetCode and NeetCode, a blue BetterLearn tab sticks out from the right edge, near the bottom. Click it to open a panel (a third of the page) on the right with the problem you're on and everything due for review. To hide the tab, untick "Show the BetterLearn tab on problem pages" at the bottom of the panel; the panel still opens by itself on an Accepted submit. The toolbar icon opens the same panel anywhere, and its badge shows how many problems are due.
- **Rate after you submit:** on LeetCode the panel opens by itself when a Submit is Accepted. Pick Bad, Good or Great: a new problem is added to BetterLearn, a tracked one gets its next review scheduled. It then asks for the time complexity, then the space complexity, in your own words (a bare `n` is saved as `O(n)`). Each box starts empty so you work it out again; your previous answer shows after you save. The extension then resets LeetCode's editor to the default code, so your next attempt starts fresh (your submissions keep the code).
- **Manage each problem:** for the current problem, or any due one (click its row), change the difficulty, see your last rating, move the last-reviewed or next-review date, log a review, edit notes, and change the problem link (it must be a LeetCode or NeetCode problem page).
- **Login:** sign in with email and password inside the panel, or with Google (a Chrome sign-in window). Sign out from the panel's header. A sign-in lasts 30 days.

### Install

1. Open `chrome://extensions` and turn on **Developer mode**
2. Click **Load unpacked** and pick the `extension/` folder
3. After pulling changes, click the reload icon on the extension card and refresh open LeetCode tabs

### Local development

Set `APP_ORIGIN` in `extension/config.js` to `http://localhost:4200`, then reload the extension. The extension calls the API through the Angular dev server's proxy.

## License

Distributed under the Apache 2.0 License. See `LICENSE` for more information.
