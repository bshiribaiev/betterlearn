import { sendToBackground } from './dom.js';

// Loads data for a view. Returns the background's { ok, data, error } response.
// A "not_logged_in" error needs no handling here: the token is cleared and main.js re-renders.
export function loadData(type, payload) {
  return sendToBackground(type, payload);
}

// Sends an action to the background and shows a failure in statusLine.
// Returns the data, or null when the action failed.
export async function runAction(statusLine, type, payload) {
  statusLine.textContent = '';
  statusLine.className = 'status';
  const response = await sendToBackground(type, payload);
  if (response.ok) return response.data;
  statusLine.textContent = `Couldn't save: ${response.error}`;
  statusLine.className = 'status error';
  return null;
}
