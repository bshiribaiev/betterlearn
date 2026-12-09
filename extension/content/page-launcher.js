// Adds the BetterLearn launcher to LeetCode and NeetCode: a blue tab on the right edge
// (bottom right) that opens the extension's app in a drawer on the right. On LeetCode the drawer
// also opens by itself when a Submit is Accepted.
(() => {
  const EXTENSION_ORIGIN = new URL(chrome.runtime.getURL('')).origin;
  const SUBMISSION_PATH = /^\/problems\/([^/]+)\/submissions\/(\d+)/;
  const SUBMIT_BUTTON = '[data-e2e-locator="console-submit-button"]';
  const SUBMISSION_RESULT = '[data-e2e-locator="submission-result"]';
  const RESET_CODE_BUTTON = 'button:has(svg.fa-arrow-rotate-left)';
  const SUBMIT_WATCH_INTERVAL_MS = 500;
  const SUBMIT_WATCH_LIMIT_MS = 120000;

  const isLeetcode = location.hostname === 'leetcode.com';
  let drawer = null;
  let submitWatch = null;

  // Current problem
  // NeetCode's own slugs differ from LeetCode's ("two-integer-sum"), but its page
  // title is the LeetCode title ("Two Sum - NeetCode"), so build the slug from that
  // the way LeetCode does: drop punctuation, then join words with dashes.
  function slugFromTitle(title) {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/[\s-]+/g, '-');
  }

  function currentProblemSlug() {
    if (!location.pathname.startsWith('/problems/')) return null;
    if (isLeetcode) return location.pathname.split('/')[2] || null;
    const title = document.title.replace(/\s*-\s*NeetCode\s*$/, '');
    return title ? slugFromTitle(title) : null;
  }

  // Drawer
  function appUrl(slug) {
    const params = new URLSearchParams({ mode: 'drawer', host: location.origin });
    if (slug) params.set('slug', slug);
    return `${chrome.runtime.getURL('app/app.html')}?${params}`;
  }

  function openDrawer() {
    drawer.iframe.src = appUrl(currentProblemSlug());
    drawer.panel.classList.add('open');
  }

  function closeDrawer() {
    drawer.panel.classList.remove('open');
  }

  function toggleDrawer() {
    if (drawer.panel.classList.contains('open')) {
      closeDrawer();
      return;
    }
    openDrawer();
  }

  function createDrawer() {
    const host = document.createElement('div');
    const shadowRoot = host.attachShadow({ mode: 'closed' });
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = chrome.runtime.getURL('content/page-launcher.css');

    const launcher = document.createElement('button');
    launcher.className = 'launcher hidden';
    launcher.title = 'BetterLearn';
    launcher.textContent = 'B';
    launcher.addEventListener('click', toggleDrawer);

    const iframe = document.createElement('iframe');
    iframe.title = 'BetterLearn';
    const panel = document.createElement('div');
    panel.className = 'drawer';
    panel.append(iframe);

    shadowRoot.append(stylesheet, launcher, panel);
    document.documentElement.append(host);
    return { launcher, panel, iframe };
  }

  // Tab visibility
  // The toggle in the panel's footer saves this setting. Hiding the tab doesn't stop the
  // drawer opening by itself on an Accepted submit. The tab starts hidden until the setting is read.
  const SHOW_PAGE_TAB_KEY = 'showPageTab';

  function showLauncher(visible) {
    drawer.launcher.classList.toggle('hidden', !visible);
  }

  async function applyPageTabSetting() {
    const { [SHOW_PAGE_TAB_KEY]: showPageTab = true } = await chrome.storage.local.get(SHOW_PAGE_TAB_KEY);
    showLauncher(showPageTab);
  }

  function listenForPageTabSetting() {
    chrome.storage.onChanged.addListener(changes => {
      if (changes[SHOW_PAGE_TAB_KEY]) showLauncher(changes[SHOW_PAGE_TAB_KEY].newValue !== false);
    });
  }

  // Submit detection (LeetCode)
  // After Submit, LeetCode moves to /problems/<slug>/submissions/<id>/ and shows the
  // verdict in [data-e2e-locator="submission-result"].
  function finishedSubmissionVerdict(previousSubmissionId) {
    const match = location.pathname.match(SUBMISSION_PATH);
    if (!match || match[2] === previousSubmissionId) return null;
    const verdict = document.querySelector(SUBMISSION_RESULT)?.textContent.trim();
    if (!verdict || /pending|judging/i.test(verdict)) return null;
    return verdict;
  }

  function watchForSubmitResult() {
    clearInterval(submitWatch);
    const previousSubmissionId = location.pathname.match(SUBMISSION_PATH)?.[2] ?? null;
    const startedAt = Date.now();
    submitWatch = setInterval(() => {
      const verdict = finishedSubmissionVerdict(previousSubmissionId);
      const timedOut = Date.now() - startedAt > SUBMIT_WATCH_LIMIT_MS;
      if (!verdict && !timedOut) return;
      clearInterval(submitWatch);
      if (verdict === 'Accepted') openDrawer();
    }, SUBMIT_WATCH_INTERVAL_MS);
  }

  function listenForSubmit() {
    document.addEventListener('click', event => {
      if (event.target.closest?.(SUBMIT_BUTTON)) watchForSubmitResult();
    }, true);
    // LeetCode's keyboard shortcut for Submit.
    document.addEventListener('keydown', event => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') watchForSubmitResult();
    }, true);
  }

  // Code reset (LeetCode)
  // Uses LeetCode's own "reset to default code" button so its saved copy is cleared too.
  // The button opens an "Are you sure?" dialog that needs a Confirm click.
  function waitForElement(find, timeoutMs) {
    return new Promise(resolve => {
      const startedAt = Date.now();
      const timer = setInterval(() => {
        const element = find();
        if (!element && Date.now() - startedAt < timeoutMs) return;
        clearInterval(timer);
        resolve(element ?? null);
      }, 100);
    });
  }

  function findResetConfirmButton() {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog?.textContent.includes('reset to the default code')) return null;
    return [...dialog.querySelectorAll('button')].find(button => button.textContent.trim() === 'Confirm');
  }

  async function resetEditorCode() {
    const resetButton = document.querySelector(RESET_CODE_BUTTON);
    if (!resetButton) return;
    resetButton.click();
    const confirmButton = await waitForElement(findResetConfirmButton, 3000);
    confirmButton?.click();
  }

  // The app inside the drawer sends requests through postMessage.
  window.addEventListener('message', event => {
    if (event.origin !== EXTENSION_ORIGIN || event.data?.source !== 'betterlearn-app') return;
    if (event.data.type === 'close') closeDrawer();
    if (event.data.type === 'resetCode' && isLeetcode) resetEditorCode();
  });

  drawer = createDrawer();
  applyPageTabSetting();
  listenForPageTabSetting();
  if (isLeetcode) listenForSubmit();
})();
