import { callApi } from './api.js';

export function slugFromUrl(url) {
  const match = url.match(/\/problems\/([^/?#]+)/);
  if (!match) return null;
  return match[1];
}

// Problems added from the web app may be stored with extra path parts (/description/),
// so match on the slug instead of the exact URL.
export async function findProblemBySlug(slug) {
  const problems = await callApi('/api/leetcode');
  return problems.find(problem => slugFromUrl(problem.url) === slug) ?? null;
}

export function fetchAllProblems() {
  return callApi('/api/leetcode');
}

export function fetchDueProblems() {
  return callApi('/api/leetcode/due');
}

export async function addProblemWithRating({ slug, notes, quality }) {
  const created = await callApi('/api/leetcode', {
    method: 'POST',
    body: { url: `https://leetcode.com/problems/${slug}/`, notes: notes || null },
  });
  return reviewProblem({ id: created.id, quality });
}

export function reviewProblem({ id, quality }) {
  return callApi(`/api/leetcode/${id}/review`, { method: 'POST', body: { quality } });
}

// Accepts any of: notes, difficulty, lastReviewed. Fields left out stay unchanged.
export function updateProblem({ id, changes }) {
  return callApi(`/api/leetcode/${id}`, { method: 'PUT', body: changes });
}

export function rescheduleProblem({ id, nextReview }) {
  return callApi(`/api/leetcode/${id}/reschedule`, { method: 'PATCH', body: { nextReview } });
}

export function deleteProblem({ id }) {
  return callApi(`/api/leetcode/${id}`, { method: 'DELETE' });
}
