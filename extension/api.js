import { APP_ORIGIN } from './config.js';

export class NotLoggedInError extends Error {
  constructor() {
    super('not_logged_in');
  }
}

export async function readToken() {
  const { token } = await chrome.storage.local.get('token');
  return token ?? null;
}

export async function saveToken(token) {
  if (token) {
    await chrome.storage.local.set({ token });
    return;
  }
  await chrome.storage.local.remove('token');
}

// Runs BetterLearn's Google sign-in in a Chrome login window. The backend sends the
// token to <origin>/auth/callback?token=..., and Chrome hands that URL back here.
export async function loginWithGoogle() {
  const extensionOrigin = chrome.identity.getRedirectURL().replace(/\/$/, '');
  const url = `${APP_ORIGIN}/api/auth/google?origin=${encodeURIComponent(extensionOrigin)}`;
  const finalUrl = await chrome.identity.launchWebAuthFlow({ url, interactive: true });
  const token = new URL(finalUrl).searchParams.get('token');
  if (!token) throw new Error('Google sign-in did not return a token');
  await saveToken(token);
}

export async function loginWithPassword({ email, password }) {
  const response = await fetch(`${APP_ORIGIN}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (response.status === 400) {
    const problem = await response.json();
    throw new Error(problem.detail);
  }
  if (!response.ok) throw new Error(`BetterLearn returned ${response.status} for login`);
  const { token } = await response.json();
  await saveToken(token);
}

export async function callApi(path, { method = 'GET', body } = {}) {
  const token = await readToken();
  if (!token) throw new NotLoggedInError();

  const response = await fetch(APP_ORIGIN + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  // Spring Security answers 403 for a missing or expired token, so both mean "log in again".
  if (response.status === 401 || response.status === 403) {
    await saveToken(null);
    throw new NotLoggedInError();
  }
  if (!response.ok) {
    throw new Error(`BetterLearn returned ${response.status} for ${method} ${path}`);
  }
  if (response.status === 204) return null;
  return response.json();
}
