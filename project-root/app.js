/*
  Student Names: [Full name 1], [Full name 2], [Full name 3]
  Student IDs:   [ID 1], [ID 2], [ID 3]
  Course:        PED 379 — Web Programming
  Section:       [Section number]
  Assignment:    Midterm 2 Project
  File:          app.js — form validation, API request and page updates
*/

"use strict";

/* =====================================================================
   1. SETTINGS
   ===================================================================== */

// Remotive public API: free, no API key, so there is no secret to protect.
const API_URL = "https://remotive.com/api/remote-jobs";

// Remotive asks apps to call the API only a few times a day and blocks
// more than 2 requests per minute. We keep the result in localStorage for
// 6 hours and filter it in the browser, so most searches need no request.
const CACHE_KEY = "careerCompass.jobsCache";
const CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
const SAVED_KEY = "careerCompass.savedJobs";

const MAX_SKILLS = 10;
const PAGE_SIZE = 12; // job cards shown before "Show more"

// \p{L} = any letter (Latin, Cyrillic, ...), \p{N} = any digit
const MAJOR_PATTERN = /^\p{L}[\p{L}\s&.,'()-]*$/u;
const SKILL_PATTERN = /^[\p{L}\p{N}+#. -]+$/u;

// Skills we look for in job titles, tags and descriptions.
const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "React", "Vue", "Angular", "Node.js", "HTML", "CSS",
  "Python", "Java", "C#", "C++", "PHP", "Ruby", "Kotlin", "Swift", "Flutter",
  "SQL", "PostgreSQL", "MySQL", "MongoDB", "GraphQL", "REST API",
  "AWS", "Azure", "GCP", "Docker", "Kubernetes", "Linux", "Git",
  "Figma", "Photoshop", "Excel", "Tableau", "Power BI", "Machine Learning",
  "SEO", "Salesforce", "Django", "Laravel", "English"
];

// Job type codes used by the API, and how we show them.
const JOB_TYPE_LABELS = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  freelance: "Freelance",
  internship: "Internship",
  other: "Other"
};

// Words in a major -> words to look for in Remotive category names.
const MAJOR_RULES = [
  { major: ["computer", "software", "information", "programming", "it", "cyber"], category: ["software"] },
  { major: ["data", "statistic", "math", "analytics"], category: ["data"] },
  { major: ["design", "art", "media", "architecture"], category: ["design"] },
  { major: ["marketing", "business", "management", "advertising"], category: ["marketing", "sales"] },
  { major: ["finance", "account", "economic", "bank"], category: ["finance"] },
  { major: ["journalism", "english", "literature", "philology", "translation"], category: ["writing"] },
  { major: ["psychology", "hr"], category: ["human", "hr"] },
  { major: ["education", "pedagog", "teaching"], category: ["teach", "education"] }
];

/* =====================================================================
   2. APP STATE — everything the page needs to remember
   ===================================================================== */

const state = {
  major: "",
  skills: [],               // skills the student added, e.g. ["JavaScript", "SQL"]
  jobs: [],                 // all jobs from the API, prepared by prepareJob()
  fetchedAt: null,          // when the jobs were downloaded (ms)
  savedIds: loadSavedIds(), // ids of jobs the student saved with the heart
  showSavedOnly: false,
  visibleCount: PAGE_SIZE,
  isLoading: false
};

/* =====================================================================
   3. DOM ELEMENTS
   ===================================================================== */

const form = document.getElementById("search-form");
const majorInput = document.getElementById("major");
const majorError = document.getElementById("major-error");
const skillInput = document.getElementById("skill-input");
const skillsBox = document.getElementById("skills-box");
const skillChips = document.getElementById("skill-chips");
const skillsError = document.getElementById("skills-error");
const formSuccess = document.getElementById("form-success");
const searchBtn = document.getElementById("search-btn");

const skillsSection = document.getElementById("skills-section");
const skillsSubtitle = document.getElementById("skills-subtitle");
const skillBars = document.getElementById("skill-bars");
const skillsTip = document.getElementById("skills-tip");

const resultsStatus = document.getElementById("results-status");
const sortSelect = document.getElementById("sort-select");
const categoryOptions = document.getElementById("category-options");
const jobTypeBoxes = document.querySelectorAll('input[name="jobType"]');
const worldwideOnly = document.getElementById("worldwide-only");
const clearFiltersBtn = document.getElementById("clear-filters");

const stateStart = document.getElementById("state-start");
const stateLoading = document.getElementById("state-loading");
const stateError = document.getElementById("state-error");
const stateEmpty = document.getElementById("state-empty");
const errorText = document.getElementById("error-text");
const emptyText = document.getElementById("empty-text");
const retryBtn = document.getElementById("retry-btn");
const emptyClearBtn = document.getElementById("empty-clear-btn");
const jobList = document.getElementById("job-list");
const cardTemplate = document.getElementById("job-card-template");

const savedToggle = document.getElementById("saved-toggle");
const savedCount = document.getElementById("saved-count");

/* =====================================================================
   4. FORM VALIDATION
   Each function returns an error message, or "" when the value is valid.
   ===================================================================== */

function validateMajor(value) {
  const major = value.trim();
  if (major === "") {
    return "Enter your major, for example Computer Science.";
  }
  if (major.length < 2) {
    return "Your major must be at least 2 characters long.";
  }
  if (!MAJOR_PATTERN.test(major)) {
    return "Start your major with a letter and use only letters, spaces and & . , ' ( ) -";
  }
  return "";
}

function validateNewSkill(skill) {
  if (skill.length > 30) {
    return "Each skill can be at most 30 characters.";
  }
  if (!SKILL_PATTERN.test(skill)) {
    return "Skills can use letters, numbers, spaces and + # . only.";
  }
  const alreadyAdded = state.skills.some((s) => s.toLowerCase() === skill.toLowerCase());
  if (alreadyAdded) {
    return `You already added ${skill}.`;
  }
  if (state.skills.length >= MAX_SKILLS) {
    return `You can add up to ${MAX_SKILLS} skills.`;
  }
  return "";
}

function validateSkillList() {
  if (state.skills.length === 0) {
    return "Add at least one skill, then press Enter.";
  }
  return "";
}

// Show or clear a message under a field and mark the field as invalid.
function setFieldError(field, input, messageEl, message) {
  messageEl.textContent = message;
  messageEl.hidden = message === "";
  field.classList.toggle("has-error", message !== "");
  input.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}

/* =====================================================================
   5. SKILL CHIPS (the tags inside the search bar)
   ===================================================================== */

// Use the usual spelling for known skills, e.g. "javascript" -> "JavaScript".
function normaliseSkill(skill) {
  const known = KNOWN_SKILLS.find((k) => k.toLowerCase() === skill.toLowerCase());
  return known || skill;
}

// Adds the text in the skill input as a chip. Returns false if it was invalid.
function addSkillFromInput() {
  const text = skillInput.value.replace(/,/g, "").trim();
  if (text === "") {
    return true; // nothing typed, nothing to add
  }

  const error = validateNewSkill(text);
  if (error !== "") {
    setFieldError(skillsBox, skillInput, skillsError, error);
    return false;
  }

  state.skills.push(normaliseSkill(text));
  skillInput.value = "";
  setFieldError(skillsBox, skillInput, skillsError, "");
  renderSkillChips();
  return true;
}

function removeSkill(index) {
  state.skills.splice(index, 1);
  renderSkillChips();
  skillInput.focus();
}

function renderSkillChips() {
  skillChips.replaceChildren(); // remove old chips

  state.skills.forEach((skill, index) => {
    const chip = document.createElement("li");
    chip.className = "skill-chip";
    chip.append(skill);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "chip-remove";
    removeBtn.textContent = "×";
    removeBtn.setAttribute("aria-label", `Remove ${skill}`);
    removeBtn.addEventListener("click", () => removeSkill(index));

    chip.append(removeBtn);
    skillChips.append(chip);
  });
}

skillInput.addEventListener("keydown", (event) => {
  // Enter or comma turns the typed text into a chip.
  // If the box is empty, Enter is left alone so it submits the form.
  if ((event.key === "Enter" || event.key === ",") && skillInput.value.trim() !== "") {
    event.preventDefault();
    addSkillFromInput();
  }
  // Backspace in an empty box removes the last chip.
  if (event.key === "Backspace" && skillInput.value === "" && state.skills.length > 0) {
    removeSkill(state.skills.length - 1);
  }
});

// Clear the major error as soon as the student fixes it.
majorInput.addEventListener("input", () => {
  if (majorError.hidden === false && validateMajor(majorInput.value) === "") {
    setFieldError(majorInput.parentElement, majorInput, majorError, "");
  }
});

/* =====================================================================
   6. FORM SUBMIT
   ===================================================================== */

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the page from reloading
  formSuccess.hidden = true;

  // A skill still typed in the box (without Enter) is added first.
  const typedSkillOk = addSkillFromInput();

  const majorMessage = validateMajor(majorInput.value);
  setFieldError(majorInput.parentElement, majorInput, majorError, majorMessage);

  if (typedSkillOk) {
    setFieldError(skillsBox, skillInput, skillsError, validateSkillList());
  }

  // Stop here if anything is invalid, and move focus to the first problem.
  if (majorMessage !== "") {
    majorInput.focus();
    return;
  }
  if (skillsError.hidden === false) {
    skillInput.focus();
    return;
  }

  // Valid data: save it and show the success message.
  state.major = majorInput.value.trim();
  state.visibleCount = PAGE_SIZE;
  formSuccess.textContent = `Search accepted: ${state.major} jobs that use ${state.skills.join(", ")}.`;
  formSuccess.hidden = false;

  const loaded = await loadJobs(false);
  if (loaded) {
    buildCategoryOptions(guessCategory(state.major));
    renderResults();
  }
});

/* =====================================================================
   7. LOADING JOBS FROM THE API (fetch + async/await + try/catch)
   ===================================================================== */

// Returns true when state.jobs is ready to show, false when loading failed.
async function loadJobs(forceRefresh) {
  const cache = readCache();

  // 1) Use jobs we downloaded recently, without a new request.
  if (!forceRefresh && cache && Date.now() - cache.savedAt < CACHE_MAX_AGE_MS) {
    state.jobs = cache.jobs.map(prepareJob);
    state.fetchedAt = cache.savedAt;
    return true;
  }

  // 2) Otherwise ask the API.
  showState("loading");
  resultsStatus.textContent = "Loading jobs…";
  state.isLoading = true;
  searchBtn.disabled = true;

  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      const httpError = new Error(`HTTP ${response.status}`);
      httpError.status = response.status;
      throw httpError;
    }

    const data = await response.json(); // parse the JSON text into an object

    if (!data || !Array.isArray(data.jobs)) {
      throw new Error("The response did not contain a jobs list.");
    }

    writeCache(data.jobs);
    state.jobs = data.jobs.map(prepareJob);
    state.fetchedAt = Date.now();
    return true;
  } catch (error) {
    console.warn("Could not load jobs:", error.message);

    // If we still have older jobs saved, show those instead of nothing.
    if (cache) {
      state.jobs = cache.jobs.map(prepareJob);
      state.fetchedAt = cache.savedAt;
      return true;
    }

    showError(error);
    return false;
  } finally {
    state.isLoading = false;
    searchBtn.disabled = false;
  }
}

function showError(error) {
  if (error.status === 429) {
    errorText.textContent = "Too many requests. The job service allows only a few searches per minute. Wait a minute, then try again.";
  } else if (error.status) {
    errorText.textContent = `The job service answered with an error (${error.status}). Try again later.`;
  } else {
    errorText.textContent = "Couldn't reach the job service. Check your internet connection, then try again.";
  }
  resultsStatus.textContent = "";
  skillsSection.hidden = true;
  formSuccess.hidden = true; // don't show "Search accepted" next to an error
  showState("error");
}

/* =====================================================================
   8. PREPARING JOB DATA
   ===================================================================== */

// Turn one raw job from the API into the shape the page uses.
function prepareJob(raw) {
  const plainText = htmlToText(raw.description || "");
  const searchText = `${raw.title || ""} ${plainText}`.toLowerCase();

  const skills = new Set();
  KNOWN_SKILLS.forEach((skill) => {
    if (textHasSkill(searchText, skill)) {
      skills.add(skill);
    }
  });
  // Some listings also have a "tags" list; we count those too.
  if (Array.isArray(raw.tags)) {
    raw.tags.forEach((tag) => skills.add(normaliseSkill(String(tag).trim())));
  }

  return {
    id: String(raw.id),
    title: raw.title || "Untitled job",
    company: raw.company_name || "Unknown company",
    logo: raw.company_logo || "",
    url: raw.url || "https://remotive.com",
    category: raw.category || "Other",
    type: raw.job_type || "other",
    location: raw.candidate_required_location || "Location not listed",
    salary: (raw.salary || "").trim(),
    date: new Date(raw.publication_date),
    summary: plainText.slice(0, 180),
    searchText,
    skills
  };
}

// The description is HTML. DOMParser reads it as text WITHOUT running
// any scripts, so it is safe. We never put API text into innerHTML.
function htmlToText(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style").forEach((el) => el.remove()); // drop code, keep words
  return doc.body.textContent.replace(/\s+/g, " ").trim();
}

// Finds a skill as a whole word, so "Java" does not match "JavaScript".
const skillRegexCache = new Map();
function textHasSkill(text, skill) {
  const key = skill.toLowerCase();
  if (!skillRegexCache.has(key)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    skillRegexCache.set(key, new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`));
  }
  return skillRegexCache.get(key).test(text);
}

// Which of the student's skills does this job mention?
function matchedSkills(job) {
  return state.skills.filter((skill) =>
    job.skills.has(skill) || textHasSkill(job.searchText, skill)
  );
}

/* =====================================================================
   9. FILTERS
   ===================================================================== */

// Pick a category from the major, e.g. "Computer Science" -> "Software Development".
function guessCategory(major) {
  const words = major.toLowerCase().split(/[^\p{L}]+/u);
  const categoryNames = [...new Set(state.jobs.map((job) => job.category))];

  for (const rule of MAJOR_RULES) {
    const majorMatches = rule.major.some((w) =>
      words.some((word) => (w.length <= 3 ? word === w : word.startsWith(w)))
    );
    if (majorMatches) {
      const found = categoryNames.find((name) =>
        rule.category.some((c) => name.toLowerCase().includes(c))
      );
      if (found) {
        return found;
      }
    }
  }
  return "all";
}

// Build the category radio buttons from the categories in the data.
function buildCategoryOptions(selected) {
  const counts = new Map();
  state.jobs.forEach((job) => counts.set(job.category, (counts.get(job.category) || 0) + 1));
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  categoryOptions.replaceChildren();
  addCategoryRadio("all", "All categories", state.jobs.length, selected === "all", 0);
  sorted.forEach(([name, count], index) => addCategoryRadio(name, name, count, selected === name, index + 1));
}

// number gives each radio its own id, e.g. "category-0", so the label's "for" can point to it.
function addCategoryRadio(value, text, count, checked, number) {
  const id = `category-${number}`;
  const label = document.createElement("label");
  label.htmlFor = id;
  const radio = document.createElement("input");
  radio.id = id;
  radio.type = "radio";
  radio.name = "category";
  radio.value = value;
  radio.checked = checked;
  radio.addEventListener("change", onFiltersChanged);

  const name = document.createElement("span");
  name.textContent = text;
  const countEl = document.createElement("span");
  countEl.className = "category-count";
  countEl.textContent = count;

  label.append(radio, name, countEl);
  categoryOptions.append(label);
}

function selectedCategory() {
  const checked = categoryOptions.querySelector('input[name="category"]:checked');
  return checked ? checked.value : "all";
}

// Jobs that pass the sidebar filters (category, job type, location).
function filteredJobs() {
  const category = selectedCategory();
  const types = [...jobTypeBoxes].filter((box) => box.checked).map((box) => box.value);

  return state.jobs.filter((job) => {
    if (category !== "all" && job.category !== category) {
      return false;
    }
    if (types.length > 0 && !types.includes(job.type)) {
      return false;
    }
    if (worldwideOnly.checked && !/worldwide|anywhere/i.test(job.location)) {
      return false;
    }
    return true;
  });
}

function onFiltersChanged() {
  state.visibleCount = PAGE_SIZE;
  renderResults();
}

function clearFilters() {
  jobTypeBoxes.forEach((box) => { box.checked = false; });
  worldwideOnly.checked = false;
  const allRadio = categoryOptions.querySelector('input[value="all"]');
  if (allRadio) {
    allRadio.checked = true;
  }
  state.showSavedOnly = false;
  savedToggle.setAttribute("aria-pressed", "false");
  onFiltersChanged();
}

/* =====================================================================
   10. RENDERING (DOM manipulation)
   ===================================================================== */

// Show exactly one of: start, loading, error, empty, results.
function showState(name) {
  stateStart.hidden = name !== "start";
  stateLoading.hidden = name !== "loading";
  stateError.hidden = name !== "error";
  stateEmpty.hidden = name !== "empty";
  jobList.hidden = name !== "results";
}

function renderResults() {
  if (state.major === "") {
    return; // nothing searched yet
  }

  const jobs = filteredJobs();
  renderSkillChart(jobs);

  // Add the student's matching skills to each job, then sort.
  let list = jobs.map((job) => ({ job, matches: matchedSkills(job) }));
  if (state.showSavedOnly) {
    list = list.filter((item) => state.savedIds.has(item.job.id));
  }
  list.sort((a, b) => {
    if (sortSelect.value === "match" && b.matches.length !== a.matches.length) {
      return b.matches.length - a.matches.length;
    }
    return b.job.date - a.job.date; // newest first
  });

  const updated = timeAgo(new Date(state.fetchedAt));
  if (list.length === 0) {
    if (state.jobs.length === 0) {
      emptyText.textContent = "The job service has no open listings right now. Try again later.";
    } else if (state.showSavedOnly) {
      emptyText.textContent = "You haven't saved any of these jobs yet. Tap the heart on a job to save it.";
    } else {
      emptyText.textContent = "No listings match these filters. Clear a filter or choose All categories.";
    }
    resultsStatus.textContent = `0 listings, updated ${updated}`;
    showState("empty");
    return;
  }

  resultsStatus.textContent = `${list.length} ${list.length === 1 ? "listing" : "listings"}, updated ${updated}`;
  jobList.replaceChildren();
  list.slice(0, state.visibleCount).forEach((item) => jobList.append(createJobCard(item.job, item.matches)));

  if (list.length > state.visibleCount) {
    jobList.append(createShowMoreButton(list.length - state.visibleCount));
  }
  showState("results");
}

function createJobCard(job, matches) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true);

  // Title links to the original listing on Remotive (required attribution).
  const link = card.querySelector(".job-link");
  link.href = job.url;
  link.textContent = job.title;
  card.querySelector(".job-company").textContent = `${job.company} • ${job.location}`;

  // Company logo, or the first letter if there is no logo or it fails to load.
  const letter = card.querySelector(".job-logo-letter");
  letter.textContent = job.company.charAt(0).toUpperCase();
  if (job.logo) {
    const img = card.querySelector(".job-logo-img");
    img.src = job.logo;
    img.alt = `${job.company} logo`;
    img.hidden = false;
    letter.hidden = true;
    img.addEventListener("error", () => {
      img.hidden = true;
      letter.hidden = false;
    });
  }

  // Tags: job type (green), your matching skills (purple), other skills (orange).
  const tags = card.querySelector(".job-tags");
  tags.append(createTag(JOB_TYPE_LABELS[job.type] || job.type, "tag-type"));
  matches.forEach((skill) => tags.append(createTag(skill, "tag-match")));
  const matchKeys = matches.map((skill) => skill.toLowerCase());
  const others = [...job.skills].filter((skill) => !matchKeys.includes(skill.toLowerCase()));
  others.slice(0, Math.max(0, 4 - matches.length)).forEach((skill) => tags.append(createTag(skill, "tag-other")));

  card.querySelector(".job-desc").textContent = job.summary || "No description provided.";
  card.querySelector(".job-salary").textContent = job.salary || "Salary not listed";
  card.querySelector(".job-date").textContent = `Posted ${timeAgo(job.date)}`;

  // Heart button to save the job.
  const saveBtn = card.querySelector(".save-btn");
  updateSaveButton(saveBtn, job);
  saveBtn.addEventListener("click", () => {
    toggleSaved(job.id);
    updateSaveButton(saveBtn, job);
    if (state.showSavedOnly) {
      renderResults();
    }
  });

  return card;
}

function createTag(text, className) {
  const tag = document.createElement("li");
  tag.className = `tag ${className}`;
  tag.textContent = text;
  return tag;
}

function createShowMoreButton(remaining) {
  const item = document.createElement("li");
  item.className = "show-more-item";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn btn-outline";
  button.textContent = `Show ${Math.min(remaining, PAGE_SIZE)} more jobs`;
  button.addEventListener("click", () => {
    state.visibleCount += PAGE_SIZE;
    renderResults();
  });
  item.append(button);
  return item;
}

// Count how many of the filtered jobs mention each skill, show the top 8.
function renderSkillChart(jobs) {
  if (jobs.length === 0) {
    skillsSection.hidden = true;
    return;
  }

  // Keys are lowercase, so "rust" and "Rust" are counted as one skill.
  const counts = new Map();     // "rust" -> 3
  const shownNames = new Map(); // "rust" -> "Rust" (the spelling we show)
  jobs.forEach((job) => {
    const jobSkills = new Set();
    // The student's own spelling comes last, so it wins in shownNames.
    [...job.skills, ...matchedSkills(job)].forEach((skill) => {
      const key = skill.toLowerCase();
      jobSkills.add(key);
      shownNames.set(key, skill);
    });
    jobSkills.forEach((key) => counts.set(key, (counts.get(key) || 0) + 1));
  });
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([key, count]) => [shownNames.get(key), count]);
  const hasSkill = (skill) => state.skills.some((s) => s.toLowerCase() === skill.toLowerCase());

  skillsSubtitle.textContent = jobs.length < 5
    ? `Only ${jobs.length} listings match right now, so treat these numbers as a rough guide.`
    : `How many of the ${jobs.length} listings mention each skill`;

  skillBars.replaceChildren();
  top.forEach(([skill, count]) => {
    const item = document.createElement("li");

    const label = document.createElement("div");
    label.className = "skill-bar-label";
    const name = document.createElement("span");
    name.className = "skill-bar-name";
    name.textContent = hasSkill(skill) ? `${skill} ✓` : skill;
    const number = document.createElement("span");
    number.className = "muted";
    number.textContent = `${count} of ${jobs.length}`;
    label.append(name, number);

    const track = document.createElement("div");
    track.className = "bar-track";
    const fill = document.createElement("div");
    fill.className = `bar-fill ${hasSkill(skill) ? "have" : "gap"}`;
    fill.style.width = `${Math.round((count / jobs.length) * 100)}%`;
    track.append(fill);

    item.append(label, track);
    skillBars.append(item);
  });

  const toLearn = top.filter(([skill]) => !hasSkill(skill)).slice(0, 2);
  if (top.length === 0) {
    skillsTip.textContent = "These listings don't name specific skills. Try another category.";
  } else if (toLearn.length === 0) {
    skillsTip.textContent = "You already have the most requested skills in these listings.";
  } else {
    const parts = toLearn.map(([skill, count]) => `${skill} (${count} of ${jobs.length})`);
    skillsTip.textContent = `Worth learning next: ${parts.join(" and ")}.`;
  }

  skillsSection.hidden = false;
}

/* =====================================================================
   11. SAVED JOBS (localStorage)
   ===================================================================== */

function loadSavedIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SAVED_KEY)) || []);
  } catch {
    return new Set(); // storage blocked or broken data
  }
}

function toggleSaved(id) {
  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
  } else {
    state.savedIds.add(id);
  }
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify([...state.savedIds]));
  } catch {
    // Saving is optional; the heart still works for this visit.
  }
  updateSavedCount();
}

function updateSaveButton(button, job) {
  const saved = state.savedIds.has(job.id);
  button.setAttribute("aria-pressed", String(saved));
  button.setAttribute("aria-label", saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`);
}

function updateSavedCount() {
  savedCount.textContent = state.savedIds.size;
}

/* =====================================================================
   12. CACHE (localStorage) AND SMALL HELPERS
   ===================================================================== */

function readCache() {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY));
    return cache && Array.isArray(cache.jobs) ? cache : null;
  } catch {
    return null;
  }
}

function writeCache(jobs) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), jobs }));
  } catch {
    // Storage full or blocked: the app still works, it just asks the API again next time.
  }
}

function timeAgo(date) {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (Number.isNaN(minutes)) return "on an unknown date";
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return `${months} ${months === 1 ? "month" : "months"} ago`;
}

/* =====================================================================
   13. OTHER EVENT LISTENERS AND START-UP
   ===================================================================== */

jobTypeBoxes.forEach((box) => box.addEventListener("change", onFiltersChanged));
worldwideOnly.addEventListener("change", onFiltersChanged);
sortSelect.addEventListener("change", renderResults);
clearFiltersBtn.addEventListener("click", clearFilters);
emptyClearBtn.addEventListener("click", clearFilters);

retryBtn.addEventListener("click", async () => {
  const loaded = await loadJobs(true);
  if (loaded) {
    buildCategoryOptions(guessCategory(state.major));
    renderResults();
  }
});

savedToggle.addEventListener("click", () => {
  state.showSavedOnly = !state.showSavedOnly;
  savedToggle.setAttribute("aria-pressed", String(state.showSavedOnly));
  state.visibleCount = PAGE_SIZE;
  renderResults();
});

renderSkillChips();
updateSavedCount();
showState("start");
