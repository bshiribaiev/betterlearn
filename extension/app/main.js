import { createElement, sendToBackground } from './dom.js';
import { renderCurrentProblem } from './current-problem.js';
import { renderDueList } from './due-list.js';
import { renderLoginView } from './login-view.js';
import { renderPageTabToggle } from './page-tab-toggle.js';

// mode: "drawer" inside the page on LeetCode/NeetCode, "popup" from the toolbar icon.
// The drawer also gets the problem open in the page (slug) and the page's origin (host),
// to tell it when to close.
const params = new URLSearchParams(location.search);
const mode = params.get('mode') ?? 'popup';
const slug = params.get('slug');
const hostOrigin = params.get('host');

const content = document.getElementById('content');

function messagePage(type) {
  window.parent.postMessage({ source: 'betterlearn-app', type }, hostOrigin);
}

function closeDrawer() {
  messagePage('close');
}

// Once a review is logged, clear the editor so the next attempt starts from scratch.
// Submissions keep the code. Only the in-page drawer has an editor next to it.
function resetEditorCode() {
  if (mode === 'drawer') messagePage('resetCode');
}

const signOutButton = createElement('button', {
  className: 'sign-out hidden',
  text: 'Sign out',
  onClick: () => sendToBackground('logout'),
});

function setUpHeader() {
  document.getElementById('brand').addEventListener('click', event => {
    event.preventDefault();
    sendToBackground('openApp');
  });
  const actions = createElement('div', { className: 'header-actions' }, [signOutButton]);
  if (mode === 'drawer') {
    actions.append(createElement('button', { className: 'close', text: '×', attributes: { title: 'Close' }, onClick: closeDrawer }));
  }
  document.querySelector('header').append(actions);
}

async function renderSignedIn() {
  let dueSection = null;
  const refreshDueList = async () => {
    const fresh = await renderDueList({ onQueueChanged: refreshDueList });
    dueSection?.replaceWith(fresh);
    dueSection = fresh;
  };
  await refreshDueList();
  const sections = [];
  if (slug) sections.push(await renderCurrentProblem({ slug, onChanged: refreshDueList, onRated: resetEditorCode }));
  sections.push(dueSection);
  content.replaceChildren(...sections);
}

async function render() {
  const status = await sendToBackground('getStatus');
  signOutButton.classList.toggle('hidden', !status.data.loggedIn);
  if (!status.data.loggedIn) {
    content.replaceChildren(renderLoginView());
    return;
  }
  content.replaceChildren(createElement('p', { className: 'muted', text: 'Loading…' }));
  await renderSignedIn();
}

async function start() {
  document.body.classList.add(mode);
  setUpHeader();
  document.body.append(createElement('footer', {}, [await renderPageTabToggle()]));
  // Every login and logout changes the stored token, including an expired token cleared by api.js.
  chrome.storage.onChanged.addListener(changes => {
    if (changes.token) render();
  });
  await render();
}

start();
