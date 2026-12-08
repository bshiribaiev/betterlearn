export function createElement(tag, { className, text, onClick, attributes = {} } = {}, children = []) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  if (onClick) element.addEventListener('click', onClick);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  element.append(...children);
  return element;
}

export async function sendToBackground(type, payload) {
  return chrome.runtime.sendMessage({ type, payload });
}
