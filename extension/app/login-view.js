import { createElement, sendToBackground } from './dom.js';

const GOOGLE_ICON_PATHS = [
  ['#4285F4', 'M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z'],
  ['#34A853', 'M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'],
  ['#FBBC05', 'M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'],
  ['#EA4335', 'M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'],
];

function renderGoogleIcon() {
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.classList.add('google-icon');
  for (const [color, path] of GOOGLE_ICON_PATHS) {
    const pathElement = document.createElementNS(svgNamespace, 'path');
    pathElement.setAttribute('d', path);
    pathElement.setAttribute('fill', color);
    svg.append(pathElement);
  }
  return svg;
}

function renderInput(label, type, autocomplete) {
  const input = createElement('input', { className: 'text-input', attributes: { type, autocomplete, required: '' } });
  const field = createElement('label', { className: 'form-field' }, [createElement('span', { text: label }), input]);
  return { field, input };
}

export function renderLoginView() {
  const email = renderInput('Email', 'email', 'email');
  const password = renderInput('Password', 'password', 'current-password');
  const errorLine = createElement('p', { className: 'status error' });
  const submitButton = createElement('button', { className: 'primary wide', text: 'Sign in', attributes: { type: 'submit' } });

  const form = createElement('form', { className: 'login-form' }, [email.field, password.field, submitButton, errorLine]);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submitButton.disabled = true;
    errorLine.textContent = '';
    const response = await sendToBackground('login', { email: email.input.value, password: password.input.value });
    submitButton.disabled = false;
    if (!response.ok) errorLine.textContent = response.error;
  });

  return createElement('section', { className: 'login' }, [
    createElement('h1', { className: 'login-title', text: 'Sign in' }),
    createElement('p', { className: 'muted', text: 'Track LeetCode reviews with your BetterLearn account.' }),
    form,
    createElement('div', { className: 'divider' }, [createElement('span', { text: 'or' })]),
    createElement('button', { className: 'google wide', onClick: async () => {
      errorLine.textContent = '';
      const response = await sendToBackground('loginWithGoogle');
      if (!response.ok) errorLine.textContent = response.error;
    } }, [
      renderGoogleIcon(),
      'Continue with Google',
    ]),
    createElement('p', { className: 'muted center' }, [
      'No account? ',
      createElement('button', { className: 'link inline', text: 'Register', onClick: () => sendToBackground('openApp', { path: '/register' }) }),
    ]),
  ]);
}
