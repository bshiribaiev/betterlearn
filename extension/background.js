import { APP_ORIGIN } from './config.js';
import { NotLoggedInError, loginWithGoogle, loginWithPassword, readToken, saveToken } from './api.js';
import {
  addProblemWithRating,
  deleteProblem,
  fetchAllProblems,
  fetchDueProblems,
  findProblemBySlug,
  rescheduleProblem,
  reviewProblem,
  slugFromUrl,
  updateProblem,
} from './problems.js';

const DUE_BADGE_ALARM = 'refresh-due-badge';

const actions = {
  getStatus: async () => ({ loggedIn: (await readToken()) !== null }),
  login: async (credentials) => withBadgeRefresh(loginWithPassword(credentials)),
  loginWithGoogle: async () => withBadgeRefresh(loginWithGoogle()),
  logout: async () => withBadgeRefresh(saveToken(null)),
  openApp: ({ path = '' }) => chrome.tabs.create({ url: APP_ORIGIN + path }),
  openProblem: ({ url }) => chrome.tabs.create({ url: problemUrl(url) }),
  findProblem: ({ slug }) => findProblemBySlug(slug),
  getAllProblems: fetchAllProblems,
  addProblem: async (payload) => withBadgeRefresh(addProblemWithRating(payload)),
  reviewProblem: async (payload) => withBadgeRefresh(reviewProblem(payload)),
  rescheduleProblem: async (payload) => withBadgeRefresh(rescheduleProblem(payload)),
  updateProblem: ({ id, changes }) => updateProblem({ id, changes: checkLinkChange(changes) }),
  deleteProblem: async (payload) => withBadgeRefresh(deleteProblem(payload)),
};

// Problems are saved from LeetCode or NeetCode; refuse links to any other site.
const PROBLEM_SITES = ['https://leetcode.com', 'https://neetcode.io'];

function problemUrl(url) {
  const parsed = URL.canParse(url) ? new URL(url) : null;
  if (!parsed || !PROBLEM_SITES.includes(parsed.origin)) throw new Error(`Not a LeetCode or NeetCode URL: ${url}`);
  return parsed.href;
}

// The panel finds a problem by the slug in its link, so a new link must be a problem page.
function checkLinkChange(changes) {
  if (changes.url === undefined) return changes;
  const url = problemUrl(changes.url);
  if (!slugFromUrl(url)) throw new Error(`Not a problem page: ${changes.url}`);
  return { ...changes, url };
}

async function withBadgeRefresh(pendingResult) {
  const result = await pendingResult;
  await refreshDueBadge();
  return result;
}

async function refreshDueBadge() {
  if ((await readToken()) === null) {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }
  const dueProblems = await fetchDueProblems();
  const text = dueProblems.length > 0 ? String(dueProblems.length) : '';
  await chrome.action.setBadgeBackgroundColor({ color: '#0ea5e9' });
  await chrome.action.setBadgeText({ text });
}

function toErrorResponse(error) {
  if (error instanceof NotLoggedInError) return { ok: false, error: 'not_logged_in' };
  return { ok: false, error: error.message };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const action = actions[message.type];
  if (!action) return false;

  Promise.resolve(action(message.payload ?? {}))
    .then(data => sendResponse({ ok: true, data }))
    .catch(error => sendResponse(toErrorResponse(error)));
  return true;
});

// Chrome may drop alarms on restart, so schedule on startup as well as install.
function scheduleDueBadge() {
  chrome.alarms.create(DUE_BADGE_ALARM, { periodInMinutes: 60 });
  refreshDueBadge();
}

chrome.runtime.onInstalled.addListener(scheduleDueBadge);
chrome.runtime.onStartup.addListener(scheduleDueBadge);
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === DUE_BADGE_ALARM) refreshDueBadge();
});
