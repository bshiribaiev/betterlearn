import { createElement, sendToBackground } from './dom.js';
import { runAction } from './actions.js';
import { DIFFICULTIES, RATINGS, asBigO, confidenceLabel, formatShortDate } from './format.js';

function renderField(label, control) {
  return createElement('div', { className: 'field' }, [
    createElement('span', { className: 'field-label', text: label }),
    control,
  ]);
}

function renderDateInput(value, onChange) {
  const input = createElement('input', { className: 'date-input', attributes: { type: 'date' } });
  input.value = value ?? '';
  input.addEventListener('change', () => {
    if (input.value) onChange(input.value);
  });
  return input;
}

// Saves when the user leaves the field or presses Enter.
function renderTextField(value, onChange) {
  const input = createElement('input', { className: 'date-input text-field', attributes: { type: 'text', placeholder: 'Not set' } });
  input.value = value ?? '';
  input.addEventListener('change', () => onChange(input.value.trim()));
  return input;
}

function renderDifficultyPicker(problem, onPick) {
  const buttons = DIFFICULTIES.map(option =>
    createElement('button', {
      className: `difficulty-option difficulty-${option.value}${problem.difficulty === option.value ? ' selected' : ''}`,
      text: option.letter,
      attributes: { title: option.value },
      onClick: () => onPick(option.value),
    }),
  );
  return createElement('div', { className: 'difficulty-picker' }, buttons);
}

export function renderRatingButtons(onRate) {
  const buttons = RATINGS.map(rating =>
    createElement('button', {
      className: `rating ${rating.className}`,
      text: rating.label,
      onClick: () => onRate(rating.quality),
    }),
  );
  return createElement('div', { className: 'ratings' }, buttons);
}

export function renderNotesEditor(initialNotes, onSave) {
  const textarea = createElement('textarea', { className: 'notes' });
  textarea.placeholder = 'Approach, edge cases, what tripped you up…';
  textarea.value = initialNotes ?? '';
  const saveButton = createElement('button', { className: 'secondary', text: 'Save notes', onClick: () => onSave(textarea.value) });
  const editor = createElement('div', { className: 'notes-editor hidden' }, [textarea]);
  if (onSave) editor.append(saveButton);
  const toggle = createElement('button', {
    className: 'link',
    text: 'Notes',
    onClick: () => editor.classList.toggle('hidden'),
  });
  return { toggle, editor, readNotes: () => textarea.value };
}

function renderSchedule(problem, statusLine, onUpdated) {
  const id = problem.id;
  const update = async (type, payload) => {
    const updated = await runAction(statusLine, type, payload);
    if (updated) onUpdated(updated);
  };
  const lastRating = createElement('span', {
    className: `confidence confidence-${problem.confidence}`,
    text: confidenceLabel(problem.confidence),
  });
  return createElement('div', { className: 'fields' }, [
    renderField('Difficulty', renderDifficultyPicker(problem, difficulty =>
      update('updateProblem', { id, changes: { difficulty } }))),
    renderField('Last rating', lastRating),
    renderField('Last reviewed', renderDateInput(problem.lastReviewed, lastReviewed =>
      update('updateProblem', { id, changes: { lastReviewed } }))),
    renderField('Next review', renderDateInput(problem.nextReview, nextReview =>
      update('rescheduleProblem', { id, nextReview }))),
    renderField('Link', renderTextField(problem.url, url =>
      update('updateProblem', { id, changes: { url } }))),
  ]);
}

export function reviewedMessage(problem) {
  return `Saved. Next review ${formatShortDate(problem.nextReview)}.`;
}

function renderToggleLink(text, target) {
  return createElement('button', { className: 'link', text, onClick: () => target.classList.toggle('hidden') });
}

const COMPLEXITY_QUESTIONS = [
  { field: 'timeComplexity', label: 'Time', question: "What's the time complexity?" },
  { field: 'spaceComplexity', label: 'Space', question: "What's the space complexity?" },
];

// One question, in the user's own words. Starts empty so the user works it out again instead of
// copying last time's answer; a bare answer like "n" is saved as "O(n)".
function renderComplexityPrompt(problem, { field, question }, onSaved) {
  const input = createElement('input', {
    className: 'text-input',
    attributes: { type: 'text', placeholder: 'e.g. O(n)' },
  });
  const statusLine = createElement('p', { className: 'status' });
  const save = async () => {
    const answer = input.value.trim();
    if (!answer) return;
    const updated = await runAction(statusLine, 'updateProblem', { id: problem.id, changes: { [field]: asBigO(answer) } });
    if (updated) onSaved(updated);
  };
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') save();
  });
  return createElement('div', { className: 'complexity-prompt' }, [
    createElement('p', { className: 'prompt', text: question }),
    createElement('div', { className: 'complexity-row' }, [input, createElement('button', { className: 'secondary', text: 'Save', onClick: save })]),
    statusLine,
  ]);
}

// Shown only after the user answers, so last time's answer can't give this one away.
function renderComplexityLine(label, answer, previousAnswer) {
  const line = createElement('p', { className: 'complexity-line', text: `${label}: ${answer}` });
  if (!previousAnswer || previousAnswer === answer) return line;
  return createElement('div', {}, [
    line,
    createElement('p', { className: 'complexity-line muted', text: `Last time: ${previousAnswer}` }),
  ]);
}

// Time first, then space once time is saved. onAllSaved runs after the last answer.
function renderComplexityQuestions(problem, onAllSaved) {
  const container = createElement('div', {});
  const ask = (index, current) => {
    const topic = COMPLEXITY_QUESTIONS[index];
    const prompt = renderComplexityPrompt(current, topic, updated => {
      prompt.replaceWith(renderComplexityLine(topic.label, updated[topic.field], problem[topic.field]));
      if (index + 1 < COMPLEXITY_QUESTIONS.length) {
        ask(index + 1, updated);
        return;
      }
      onAllSaved(updated);
    });
    container.append(prompt);
  };
  ask(0, problem);
  return container;
}

// After a rating: the next review date, then the complexity questions.
// onEdit (optional) adds a link back to the full controls. onComplexitySaved runs after both answers.
export function renderReviewedSummary(problem, { onEdit, onComplexitySaved }) {
  const resultLine = createElement('div', { className: 'reviewed-summary' }, [
    createElement('p', { className: 'status success', text: reviewedMessage(problem) }),
  ]);
  if (onEdit) resultLine.append(createElement('button', { className: 'link', text: 'Details', onClick: onEdit }));
  return createElement('div', {}, [resultLine, renderComplexityQuestions(problem, onComplexitySaved)]);
}

// Asks for a second click instead of a browser confirm dialog, which would block the page.
function renderDeleteButton(problem, statusLine, onDeleted) {
  let armed = false;
  const button = createElement('button', { className: 'link danger', text: 'Delete problem' });
  button.addEventListener('click', async () => {
    if (!armed) {
      armed = true;
      button.textContent = 'Click again to delete';
      return;
    }
    button.disabled = true;
    const response = await sendToBackground('deleteProblem', { id: problem.id });
    if (response.ok) {
      onDeleted();
      return;
    }
    button.disabled = false;
    statusLine.textContent = `Couldn't delete: ${response.error}`;
    statusLine.className = 'status error';
  });
  return button;
}

// Rating buttons and notes for a tracked problem; schedule fields stay hidden until asked for.
// onReviewed: called after a rating. onUpdated: after any other edit. onDeleted: after a delete.
// message: a confirmation to show, e.g. after the change that caused this re-render.
// showDetailsLink: false where the caller has its own way to show these controls.
export function renderProblemDetails(problem, { onReviewed, onUpdated, onDeleted, message, detailsOpen = false, showDetailsLink = true }) {
  const statusLine = createElement('p', { className: message ? 'status success' : 'status', text: message ?? '' });
  const notes = renderNotesEditor(problem.notes, async text => {
    const updated = await runAction(statusLine, 'updateProblem', { id: problem.id, changes: { notes: text } });
    if (updated) onUpdated(updated, 'Notes saved.');
  });
  const ratings = renderRatingButtons(async quality => {
    const updated = await runAction(statusLine, 'reviewProblem', { id: problem.id, quality });
    if (updated) onReviewed(updated);
  });
  const schedule = createElement('div', { className: 'schedule' }, [
    renderSchedule(problem, statusLine, updated => onUpdated(updated, 'Saved.')),
    renderDeleteButton(problem, statusLine, onDeleted),
  ]);
  if (!detailsOpen) schedule.classList.add('hidden');

  return createElement('div', { className: 'problem-details' }, [
    createElement('p', { className: 'prompt', text: 'Reviewed it? How did it go?' }),
    ratings,
    createElement('div', { className: 'row-actions' }, [
      notes.toggle,
      ...(showDetailsLink ? [renderToggleLink('Details', schedule)] : []),
    ]),
    notes.editor,
    schedule,
    statusLine,
  ]);
}
