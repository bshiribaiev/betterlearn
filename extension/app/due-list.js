import { createElement, sendToBackground } from './dom.js';
import { loadData } from './actions.js';
import { daysUntil, dueLabel, todayIso } from './format.js';
import { renderProblemDetails, renderReviewedSummary } from './problem-details.js';

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const EXTERNAL_LINK_PATHS = ['M15 3h6v6', 'M10 14 21 3', 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6'];

function renderExternalLinkIcon() {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.classList.add('external-link-icon');
  for (const path of EXTERNAL_LINK_PATHS) {
    const pathElement = document.createElementNS(SVG_NAMESPACE, 'path');
    pathElement.setAttribute('d', path);
    svg.append(pathElement);
  }
  return svg;
}

function renderOpenOnLeetcode(problem) {
  const link = createElement('button', { className: 'open-link', attributes: { title: 'Open problem' } }, [renderExternalLinkIcon()]);
  link.addEventListener('click', event => {
    event.stopPropagation();
    sendToBackground('openProblem', { url: problem.url });
  });
  return link;
}

// Clicking the row shows the problem's controls; the icon next to the title opens the problem page.
function renderSummary(problem, onToggle) {
  const overdue = daysUntil(problem.nextReview) <= 0;
  return createElement('div', { className: 'due-summary', onClick: onToggle }, [
    createElement('span', { className: 'problem-title', text: problem.title }),
    renderOpenOnLeetcode(problem),
    createElement('span', { className: overdue ? 'due-label overdue' : 'due-label', text: dueLabel(problem.nextReview) }),
  ]);
}

// Right after a rating the row stays put to ask for the time and space complexity; saving both moves the
// problem to the bottom of the queue.
function renderReviewedRow(problem, onQueueChanged) {
  const row = createElement('li', { className: 'due-row expanded' });
  row.append(
    renderSummary(problem, onQueueChanged),
    createElement('div', { className: 'problem-details' }, [
      renderReviewedSummary(problem, { onComplexitySaved: onQueueChanged }),
    ]),
  );
  return row;
}

// One problem in the queue: a summary row that expands into its controls.
// onQueueChanged reloads the whole queue, so a reviewed problem moves to the bottom.
function renderDueRow(problem, { onQueueChanged, expanded = false, message }) {
  const row = createElement('li', { className: expanded ? 'due-row expanded' : 'due-row' });
  const onToggle = () => row.replaceWith(renderDueRow(problem, { onQueueChanged, expanded: !expanded }));
  row.append(renderSummary(problem, onToggle));
  if (!expanded) return row;
  row.append(renderProblemDetails(problem, {
    message,
    detailsOpen: true,
    showDetailsLink: false,
    onReviewed: reviewed => row.replaceWith(renderReviewedRow(reviewed, onQueueChanged)),
    onDeleted: onQueueChanged,
    onUpdated: (updated, updateMessage) => row.replaceWith(
      renderDueRow(updated, { onQueueChanged, expanded: true, message: updateMessage })),
  }));
  return row;
}

function byNextReview(first, second) {
  return first.nextReview.localeCompare(second.nextReview);
}

// Due problems first, then the ones already reviewed today with their next date.
function buildQueue(problems) {
  const due = problems.filter(problem => daysUntil(problem.nextReview) <= 0).sort(byNextReview);
  const reviewedToday = problems
    .filter(problem => daysUntil(problem.nextReview) > 0 && problem.lastReviewed === todayIso())
    .sort(byNextReview);
  return { due, reviewedToday };
}

function renderList({ due, reviewedToday }, onQueueChanged) {
  const queue = [...due, ...reviewedToday];
  const title = createElement('h2', { className: 'section-title' }, [
    'Needs review',
    createElement('span', { className: 'count', text: String(due.length) }),
  ]);
  const children = [title];
  if (due.length === 0) children.push(createElement('p', { className: 'empty', text: 'Nothing due today. Nice work!' }));
  if (queue.length > 0) {
    children.push(createElement('ul', { className: 'due-list' }, queue.map(problem => renderDueRow(problem, { onQueueChanged }))));
  }
  return children;
}

export async function renderDueList({ onQueueChanged }) {
  const section = createElement('section', { className: 'due-section' });
  const response = await loadData('getAllProblems');
  if (!response.ok) {
    section.append(createElement('p', { className: 'status error', text: `Couldn't load reviews: ${response.error}` }));
    return section;
  }
  section.append(...renderList(buildQueue(response.data), onQueueChanged));
  return section;
}
