<!--
  Student Names: [Full name 1], [Full name 2], [Full name 3]
  Student IDs:   [ID 1], [ID 2], [ID 3]
  Course:        PED 379 — Web Programming
  Section:       [Section number]
  Assignment:    Midterm 2 Project
-->

# AGENTS.md — instructions for AI assistants

This file tells any AI assistant (Claude, GitHub Copilot, ChatGPT and others) how to help with this project. Read it fully before suggesting or changing code.

## Project context

- **Course:** PED 379 Web Programming, Midterm 2. This is a student group project, and **every student must be able to explain and change every line** in an individual oral defense.
- **App:** Career Compass, a skills-to-jobs finder. The student enters a major and skills, the app fetches remote jobs from the Remotive API, and it shows matching listings plus a chart of the most requested skills.
- **Files:** `index.html`, `styles.css`, `app.js`, `assets/images/`. Do not rename or move them.

## Hard rules

1. **Plain code only:** use HTML5, CSS3 and vanilla ES6+ JavaScript. **No** frameworks or libraries: no Bootstrap, Tailwind, jQuery or React, and no npm packages or build tools.
2. **One stylesheet:** all styling goes in `styles.css`. No `<style>` blocks, and no inline `style=""` attributes in HTML (setting `element.style.width` from JS for the chart bars is fine).
3. **No inline event handlers:** never use `onclick=""` or similar attributes. Use `addEventListener` in `app.js`.
4. **Labels:** every form control needs a `<label>` whose `for` matches the control's `id`.
5. **Image alt text:** every meaningful image needs descriptive `alt` text. Decorative images use `alt=""`.
6. **API requests:** use `fetch()` with `async/await`, `response.ok` checks, `response.json()` and `try/catch`. Keep the loading, success, empty and error states working.
7. **No `innerHTML` with API data.** Use `textContent`, `createElement` or the `<template>`, because API text could contain HTML.
8. **No secrets:** never add API keys, tokens or passwords to the repository. Remotive needs no key. If a future API needs one, it goes in an ignored file and must be documented in the README.
9. **Respect Remotive's limits:** at most a few requests per day, and never more than 2 per minute. Keep the 6-hour `localStorage` cache, and never fetch on every keystroke or filter change. Keep the link back to each listing and the "Remotive" attribution.
10. **File headers:** every source file starts with the header comment (student names, IDs, course, section, assignment). Keep it.

## Coding style

- **Indentation and quotes:** 2 spaces; double quotes in JS and HTML; semicolons in JS.
- **Names:** clear names such as `validateMajor`, `renderSkillChart` and `jobTypeBoxes`. Do not use one-letter names except in short arrow callbacks.
- **Keep the sections:** `app.js` is split into numbered sections (settings, state, DOM elements, validation, chips, submit, API, preparing data, filters, rendering, saved jobs, helpers, start-up). Put new code in the right section.
- **Comments:** short comments that explain *why*, not *what*. Write them in simple English so classmates can read them.
- **Simple code:** prefer simple, readable code over clever one-liners. Students must be able to explain it.
- **Colours and sizes:** use the CSS custom properties in `:root` instead of new hex values when possible.

## How to help

- **Explain changes:** before writing code, explain the change in a few sentences. After writing it, list which functions changed and why.
- **Small changes:** make one feature or fix per change, so each can be its own Git commit with a clear message such as `Add 429 error message to loadJobs`.
- **Testing:** suggest how to test a change by hand in the browser, including the error states. In DevTools, set Network to "Offline" to test the error state.
- **Don't guess:** if a request is unclear or would break a rule above, ask instead of guessing.
- **Disclosure:** remind the team to note important AI help in the "AI assistance disclosure" section of `README.md`.
