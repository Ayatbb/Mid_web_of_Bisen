<!--
  Student Names: [Full name 1], [Full name 2], [Full name 3]
  Student IDs:   [ID 1], [ID 2], [ID 3]
  Course:        PED 379 — Web Programming
  Section:       [Section number]
  Assignment:    Midterm 2 Project
-->

# Career Compass — Skills-to-Jobs Finder

Career Compass helps students who feel unsure about the job market. A student enters their **major** and **skills**, and the app shows **live remote job listings** plus a chart of the **skills those listings ask for most**. Skills the student already has are shown in blue, and skills worth learning are shown in orange.

- **Live app:** [add your GitHub Pages link here]
- **Canva design:** [add your Canva design link here]
- **Repository:** [add your GitHub repository link here]

## Features

| Requirement | Where it is in the project |
|---|---|
| Semantic HTML5 | `index.html` uses `header`, `nav`, `main`, `section`, `aside`, `fieldset`, `footer`, `template` |
| External CSS, Flexbox and Grid | `styles.css`: Flexbox for the header, search bar and cards; Grid for the job cards, skill bars and the sidebar layout |
| Media queries | `styles.css` section 10: breakpoints at 1080px, 820px and 560px |
| Form with labels | Search form: every input has a `<label for>` that matches its `id` |
| `event.preventDefault()` | `app.js` section 6, the `submit` listener |
| Custom validation messages | `app.js` section 4: major required, 2+ characters, letters only; 1–10 skills, letters, numbers and `+ # .` only, no duplicates |
| Success state | Green "Search accepted" message under the search bar |
| `fetch`, `async/await`, `try/catch` | `app.js` section 7, `loadJobs()` |
| JSON parsing | `response.json()`, then `data.jobs` is checked to be an array |
| Loading, success, empty and error states | Loading spinner and skeleton cards; listing count; "No matching jobs"; "Jobs didn't load" with a **Try again** button |
| DOM manipulation | Job cards are cloned from a `<template>` and filled with `textContent`; skill bars and category filters are built with `createElement` |
| Event listeners, no inline JS | All events use `addEventListener` in `app.js` |

Extra features:

- **Skills in demand chart:** counts how many listings mention each skill and suggests the top two skills to learn next.
- **Filters:** job type, category and "open worldwide only". Filters run in the browser, so they never send a new request.
- **Category from major:** for example, "Computer Science" selects Software Development automatically.
- **Sort:** by best skill match or most recent.
- **Saved jobs:** the heart button saves a job in `localStorage`, and the **Saved** button in the header shows only saved jobs.

## How to run it

The app is plain HTML, CSS and JavaScript. There is nothing to install and no build step.

1. Clone the repository: `git clone [your repository URL]`
2. Open the folder in VS Code.
3. Start a local server with the **Live Server** extension (right-click `index.html`, then **Open with Live Server**), or run `python -m http.server 8000` and open <http://localhost:8000>.
4. Enter a major and at least one skill, then press **Search**.

A local server is recommended. Opening `index.html` directly as a `file://` page can make some browsers block the API request.

## API information

- **API:** [Remotive Remote Jobs API](https://github.com/remotive-com/remote-jobs-api)
- **Endpoint:** `GET https://remotive.com/api/remote-jobs`
- **Cost and key:** free, and **no API key is needed**. The repository contains no secrets. `.gitignore` still ignores `.env` files in case a key is ever added.
- **Fields we use:** `id`, `url`, `title`, `company_name`, `company_logo`, `category`, `job_type`, `publication_date`, `candidate_required_location`, `salary`, `description`, and `tags` when present.

Remotive's usage rules, and how the app follows them:

- **Few requests:** Remotive asks apps to make only a few requests a day and blocks more than 2 requests a minute. The app downloads the job list once and keeps it in `localStorage` for **6 hours**. Searching again or changing filters uses the saved list.
- **Attribution:** Remotive asks apps to link back to each listing and name Remotive as the source. Every job title links to its Remotive page, and the footer names Remotive.
- **24-hour delay:** listings appear 24 hours after they are posted, as Remotive's terms require. The footer says so.

How errors are handled:

- **Network failure:** shows "Couldn't reach the job service".
- **Error status from the server:** shows the status code.
- **HTTP 429 (too many requests):** shows a message asking the student to wait a minute.
- **Older saved results:** if a request fails but older saved results exist, the app shows those instead of an error.

**Safety:** job descriptions arrive as HTML. The app turns them into plain text with `DOMParser`, which does not run scripts. It never puts API text into `innerHTML`.

## Known limitations

- **Thin data:** Remotive's public feed sometimes has only a small number of jobs, so the chart can be based on few listings. When fewer than 5 listings match, the chart says its numbers are only a rough guide.
- **Remote only:** all jobs are remote, and most are in tech.
- **Keyword-based skill detection:** skills are found by matching a list of about 40 known skill names, plus the student's own skills, as whole words in each listing. It does not understand meaning.

## Project structure

```
project-root/
├── index.html          page structure and the job card <template>
├── styles.css          all styles, design tokens, media queries
├── app.js              validation, fetch, filters, rendering, saved jobs
├── README.md
├── AGENTS.md           instructions for AI assistants used on this project
├── .gitignore
└── assets/
    └── images/
        ├── logo.svg
        ├── compass-burst.svg
        └── compass-start.svg
```

## Group members and roles

| Name | Student ID | Main responsibilities |
|---|---|---|
| [Name 1] | [ID] | [e.g. Canva design, HTML structure, CSS layout and responsiveness] |
| [Name 2] | [ID] | [e.g. form validation, skill chips, success and error messages] |
| [Name 3] | [ID] | [e.g. API request, loading/empty/error states, skill chart, README] |

Individual contributions can be checked in the GitHub commit history.

## AI assistance disclosure

We used AI tools during this project, as the course allows. This section describes what the AI did and what we did. **[Edit this section so it matches exactly what your group did.]**

**Claude (Anthropic)** was used for:

- **Planning:** checking whether the Remotive API was free, needed no key and was suitable for the project, and finding its rate limits and attribution rules.
- **Design:** making three design mockups (desktop, mobile, and the validation and API states). Version 3, inspired by a job-board reference image we provided, was chosen as the basis for our Canva design and the code.
- **Coding:** writing the first version of `index.html`, `styles.css` and `app.js`. This covers the form validation, `fetch` with `async/await` and `try/catch`, the caching, filters, skill chart and saved jobs.
- **Testing:** writing automated browser tests with a fake API response to check validation, all four API states, filters and the mobile layout.
- **Documentation:** writing the first drafts of this README and `AGENTS.md`.

**GitHub Copilot:** [describe how Copilot was used, or remove this line].

**What our group did:** [describe it, for example: chose the topic and the reference design; recreated the design in Canva; read, tested and changed every file; fixed bugs; changed X, Y and Z; tested in Chrome and on our phones]. Every member has reviewed all of the code and can explain and change any part of it.
