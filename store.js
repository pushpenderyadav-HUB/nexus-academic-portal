import { localDay, makeSeed } from './data.js';

const key = 'nexora-academic-demo-v1';
const writable = {
  student: ['submitAssignment', 'createTicket'],
  mentor: ['createAssignment', 'reviewSubmission', 'markAttendance', 'saveGrade', 'createEvent', 'replyTicket'],
  parent: ['createTicket']
};
const makeId = () => globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));

function error(message) { throw new Error(message); }

export function loadDemo() {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved);
  } catch {}
  const state = makeSeed();
  try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  return state;
}

export function visibleState(state, role) {
  return {
    assignments: role === 'parent' ? [] : state.assignments,
    submissions: role === 'parent' ? [] : state.submissions,
    attendance: role === 'parent' ? [] : state.attendance,
    grades: role === 'parent' ? [] : state.grades,
    events: role === 'parent' ? [] : state.events,
    tickets: state.tickets.filter(ticket => role === 'mentor' || ticket.role === role)
  };
}

export function applyDemo(state, role, type, payload) {
  if (!writable[role]?.includes(type)) error('This workspace cannot make that change.');
  const next = structuredClone(state);
  const { assignments, submissions, attendance, grades, events, tickets } = next;
  const id = makeId();
  const createdAt = localDay();
  switch (type) {
    case 'createAssignment':
      assignments.push({ ...payload, id, points: Number(payload.points) });
      break;
    case 'submitAssignment': {
      if (!assignments.some(item => item.id === payload.assignmentId)) error('Assignment was not found.');
      const old = submissions.find(item => item.assignmentId === payload.assignmentId);
      if (old?.status === 'reviewed') error('This submission has already been reviewed.');
      if (!payload.attachment?.id) error('Attach a file before submitting.');
      const values = { assignmentId: payload.assignmentId, attachment: payload.attachment, note: payload.note || '', submittedAt: createdAt, status: 'submitted', score: null, feedback: '', report: '' };
      if (old) Object.assign(old, values);
      else submissions.push({ id, ...values });
      break;
    }
    case 'reviewSubmission': {
      const submission = submissions.find(item => item.id === payload.id);
      const assignment = assignments.find(item => item.id === submission?.assignmentId);
      if (!assignment) error('Submission was not found.');
      const score = Number(payload.score);
      if (!Number.isFinite(score) || score < 0 || score > assignment.points) error('Enter a score within the assignment’s point range.');
      Object.assign(submission, { score, feedback: payload.feedback || '', report: payload.report || '', status: 'reviewed' });
      const grade = grades.find(item => item.assignmentId === assignment.id);
      const values = { assignmentId: assignment.id, course: assignment.course, title: assignment.title, score, max: assignment.points };
      if (grade) Object.assign(grade, values);
      else grades.push({ id, ...values });
      break;
    }
    case 'markAttendance': {
      const marked = attendance.find(item => item.date === payload.date && item.course === payload.course);
      if (marked) marked.status = payload.status;
      else attendance.push({ ...payload, id });
      break;
    }
    case 'saveGrade': {
      const grade = grades.find(item => item.id === payload.id);
      if (grade?.assignmentId) error('Open Review assignment to update this grade.');
      const values = { course: payload.course, title: payload.title, score: Number(payload.score), max: Number(payload.max) };
      if (!Number.isFinite(values.score) || !Number.isFinite(values.max) || values.max <= 0 || values.score > values.max || values.score < 0) error('Enter a score between zero and the maximum.');
      if (grade) Object.assign(grade, values);
      else grades.push({ id, ...values });
      break;
    }
    case 'createEvent':
      events.push({ ...payload, id });
      break;
    case 'createTicket':
      tickets.unshift({ id, role, subject: payload.subject, body: payload.body, createdAt, status: 'Open', replies: [] });
      break;
    case 'replyTicket': {
      const ticket = tickets.find(item => item.id === payload.id);
      if (!ticket) error('Conversation was not found.');
      if (payload.body) ticket.replies.push({ body: payload.body, createdAt });
      ticket.status = payload.status;
      break;
    }
  }
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}

function fileStore(mode, operation) {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('File storage is unavailable in this browser.'));
    const request = indexedDB.open('nexora-portal-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('attachments');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('attachments', mode);
      const result = operation(transaction.objectStore('attachments'));
      transaction.oncomplete = () => { database.close(); resolve(result.result); };
      transaction.onabort = () => { database.close(); reject(transaction.error || new Error('File storage failed.')); };
    };
  });
}

export async function saveLocalFile(file) {
  const attachment = { id: makeId(), name: file.name, size: file.size, type: file.type };
  await fileStore('readwrite', store => store.put(file, attachment.id));
  return attachment;
}

export async function readLocalFile(attachment) {
  return (await fileStore('readonly', store => store.get(attachment.id))) || error('The attachment is unavailable in this browser.');
}
