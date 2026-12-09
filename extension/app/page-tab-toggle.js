import { createElement } from './dom.js';

// content/page-launcher.js reads the same key; it can't import modules, so the name is repeated there.
const SHOW_PAGE_TAB_KEY = 'showPageTab';

export async function renderPageTabToggle() {
  const { [SHOW_PAGE_TAB_KEY]: showPageTab = true } = await chrome.storage.local.get(SHOW_PAGE_TAB_KEY);
  const checkbox = createElement('input', { attributes: { type: 'checkbox' } });
  checkbox.checked = showPageTab;
  checkbox.addEventListener('change', () => chrome.storage.local.set({ [SHOW_PAGE_TAB_KEY]: checkbox.checked }));
  return createElement('label', { className: 'page-tab-toggle' }, [
    checkbox,
    createElement('span', { text: 'Show the BetterLearn tab on problem pages' }),
  ]);
}
