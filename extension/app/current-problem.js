import { createElement } from './dom.js';
import { loadData, runAction } from './actions.js';
import { titleFromSlug } from './format.js';
import { renderNotesEditor, renderProblemDetails, renderRatingButtons, renderReviewedSummary } from './problem-details.js';

function renderHeading({ slug, problem }) {
  return createElement('div', { className: 'heading-row' }, [
    createElement('span', { className: 'problem-heading', text: problem?.title ?? titleFromSlug(slug) }),
  ]);
}

function renderUntracked(section, context) {
  const statusLine = createElement('p', { className: 'status' });
  const notes = renderNotesEditor('', null);
  const ratings = renderRatingButtons(async quality => {
    const added = await runAction(statusLine, 'addProblem', { slug: context.slug, notes: notes.readNotes(), quality });
    if (!added) return;
    showReviewed(section, { ...context, problem: added });
    context.onChanged();
    context.onRated();
  });
  section.replaceChildren(
    renderHeading(context),
    createElement('p', { className: 'muted', text: 'Not tracked yet. Rate it to add it.' }),
    createElement('p', { className: 'prompt', text: 'How did it go?' }),
    ratings,
    notes.toggle,
    notes.editor,
    statusLine,
  );
}

function showReviewed(section, context) {
  const summary = renderReviewedSummary(context.problem, {
    onEdit: () => showTracked(section, context, { detailsOpen: true }),
    onComplexitySaved: context.onChanged,
  });
  section.replaceChildren(renderHeading(context), summary);
}

function showTracked(section, context, { message, detailsOpen } = {}) {
  const details = renderProblemDetails(context.problem, {
    message,
    detailsOpen,
    onReviewed: reviewed => {
      showReviewed(section, { ...context, problem: reviewed });
      context.onChanged();
      context.onRated();
    },
    onUpdated: (updated, updateMessage) => {
      showTracked(section, { ...context, problem: updated }, { message: updateMessage, detailsOpen: true });
      context.onChanged();
    },
    onDeleted: () => {
      renderUntracked(section, { ...context, problem: null });
      context.onChanged();
    },
  });
  section.replaceChildren(renderHeading(context), details);
}

// The problem open in the page: rate it, add it, or edit its schedule.
// onRated runs after each rating of this problem.
export async function renderCurrentProblem({ slug, onChanged, onRated }) {
  const section = createElement('section', { className: 'card' }, [
    createElement('p', { className: 'muted', text: 'Loading…' }),
  ]);
  const response = await loadData('findProblem', { slug });
  if (!response.ok) {
    section.replaceChildren(createElement('p', { className: 'status error', text: `Couldn't load this problem: ${response.error}` }));
    return section;
  }
  const context = { slug, problem: response.data, onChanged, onRated };
  if (context.problem) {
    showTracked(section, context);
  } else {
    renderUntracked(section, context);
  }
  return section;
}
