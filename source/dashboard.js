import { roles } from './config.js';

function date(value, options, ctx) {
  return ctx.h(new Intl.DateTimeFormat('en', options).format(new Date(value.slice(0, 10) + 'T12:00:00')));
}
const medium = { month: 'short', day: 'numeric' };

function metric(ctx, { label, value, detail, symbol, tone, route }) {
  return `<a class="card metric" href="#${route}" data-route="${route}">
    <span class="metric-icon tone-${tone}">${ctx.icon(symbol)}</span>
    <span class="metric-label">${label}</span><strong>${value}</strong>
    <span class="metric-detail">${detail}</span>
  </a>`;
}

function section(ctx, title, subtitle, symbol, route, link, rows) {
  return `<section class="card dashboard-section">
    <div class="section-top"><div class="section-heading"><span class="section-icon">${ctx.icon(symbol)}</span><div><h2>${title}</h2><p>${subtitle}</p></div></div>
    <a class="text-link" href="#${route}" data-route="${route}">${link}</a></div>
    <div class="dashboard-rows">${rows}</div>
  </section>`;
}

function row(ctx, { title, sub, badge, tone, symbol, day, route }) {
  const marker = day
    ? `<span class="day-marker"><b>${date(day, {day:'numeric'}, ctx)}</b><small>${date(day, {month:'short'}, ctx)}</small></span>`
    : `<span class="row-icon tone-${tone}">${ctx.icon(symbol)}</span>`;
  return `<a class="dashboard-row" href="#${route}" data-route="${route}">${marker}<div class="row-text"><strong>${ctx.h(title)}</strong><span>${ctx.h(sub)}</span></div>${badge ? `<span class="badge tone-${tone}">${ctx.h(badge)}</span>` : ''}</a>`;
}

function empty(value) { return `<p class="dashboard-empty">${value}</p>`; }

export function renderDashboard(ctx) {
  const { state, role, today } = ctx;
  const student = role === 'student';
  const parent = role === 'parent';
  const consentMentor = role === 'mentor' && ctx.schoolLink === false;
  const profile = ctx.profile || roles[role];
  const learner = ctx.learnerName || 'the learner';
  const firstName = ctx.h(profile.name.replace(/^Dr\.\s+/i, '').split(/\s+/)[0]);
  const open = state.assignments.filter(item => !state.submissions.some(sub => sub.assignmentId === item.id))
    .sort((a, b) => a.due.localeCompare(b.due));
  const upcoming = state.events.filter(item => item.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const tickets = state.tickets.filter(item => item.status === 'Open');
  const queue = state.submissions.filter(item => item.status === 'submitted');
  const attendance = state.attendance.filter(item => item.status !== 'Excused');
  const attended = attendance.filter(item => item.status === 'Present' || item.status === 'Late').length;
  const points = state.grades.reduce((total, item) => total + item.score, 0);
  const maxPoints = state.grades.reduce((total, item) => total + item.max, 0);
  const term = 'Academic workspace';
  const heroTitle = student ? 'Your academic hub.' : parent ? 'Stay connected with the mentor.' : 'Your teaching workspace.';
  const intro = consentMentor ? 'Manage coursework, reviews, and questions for your selected learner.' : profile.intro;
  const heroCopy = student ? 'Stay on top of coursework, track your progress, and get help from Nexus Copilot.'
    : parent ? 'Read mentor replies, ask questions, and plan how to support your learner at home.'
    : consentMentor ? 'Publish assignments, review submissions, and plan your learner’s upcoming schedule.'
    : 'Set coursework, review submissions, and keep attendance and grades up to date.';
  const progressMetrics = consentMentor ? [
    { label:'Published assignments', value:state.assignments.length, detail:ctx.h(learner), symbol:'book-open', tone:'green', route:'assignments' },
    { label:'Open student queries', value:tickets.length, detail:'Questions from your learner', symbol:'message-square', tone:'purple', route:'messages' }
  ] : [
    { label:student ? 'Attendance' : 'Attendance records', value:student ? (attendance.length ? Math.round(attended / attendance.length * 100) + '%' : '—') : state.attendance.length, detail:student ? attended + ' of ' + attendance.length + ' classes attended' : ctx.h(learner), symbol:'calendar-check', tone:'green', route:'attendance' },
    { label:student ? 'Average grade' : 'Grade entries', value:student ? (maxPoints ? Math.round(points / maxPoints * 100) + '%' : '—') : state.grades.length, detail:student ? 'Across ' + state.grades.length + ' graded items' : ctx.h(learner), symbol:'chart-column', tone:'purple', route:'grades' }
  ];
  const metrics = parent ? [
    { label:'Open queries', value:tickets.length, detail:'Conversations with the mentor', symbol:'message-square', tone:'blue', route:'messages' },
    { label:'Mentor replies', value:state.tickets.reduce((sum, ticket) => sum + ticket.replies.length, 0), detail:'Across your conversations', symbol:'check', tone:'green', route:'messages' }
  ] : [
    ...progressMetrics,
    { label:student ? 'Open assignments' : 'Awaiting review', value:student ? open.length : queue.length, detail:student ? state.submissions.length + ' submitted' : 'Student submissions', symbol:'clipboard-check', tone:'blue', route:'assignments' },
    { label:'Upcoming exams', value:upcoming.filter(item => item.type === 'Exam').length, detail:'On your academic calendar', symbol:'graduation-cap', tone:'orange', route:'exams' }
  ];
  const eventRows = upcoming.slice(0, 3).map(item => row(ctx, { title:item.title, sub:[item.course || (item.type === 'Campus' ? 'Campus event' : item.type), item.time].filter(Boolean).join(' · '), badge:item.type, day:item.date, tone:item.type === 'Exam' ? 'purple' : 'blue', route:'calendar' })).join('');
  const assignmentRows = open.slice(0, 3).map(item => {
    const due = Math.round((new Date(item.due + 'T12:00:00') - new Date(today + 'T12:00:00')) / 86400000);
    return row(ctx, { title:item.title, sub:item.course + ' · Due ' + date(item.due, medium, ctx), badge:due < 0 ? 'Overdue' : due === 0 ? 'Due today' : due <= 4 ? 'Due soon' : 'Open', tone:due <= 4 ? 'orange' : 'blue', symbol:'file-text', route:'assignments' });
  }).join('');
  const reviewRows = queue.map(item => state.assignments.find(a => a.id === item.assignmentId)).filter(Boolean).slice(0, 3).map(item => row(ctx, {title:item.title, sub:item.course + ' · ' + learner, badge:'Submitted', tone:'blue', symbol:'file-up', route:'assignments'})).join('');
  const messageRows = state.tickets.slice(0, 3).map(item => row(ctx, {title:item.subject, sub:item.replies.length ? item.replies.length + ' mentor ' + (item.replies.length === 1 ? 'reply' : 'replies') : 'Awaiting mentor reply', badge:item.status, tone:'blue', symbol:'message-square', route:'messages'})).join('');
  return `<div class="overview-intro">
      <div><p class="eyebrow">${profile.dashboard}</p><h1>${parent ? 'Welcome, ' : 'Welcome back, '}${firstName}<span class="welcome-period">.</span></h1><p class="overview-subtitle">${intro}</p></div>
      <span class="today-chip">${ctx.icon('calendar-days')}${date(today, { weekday:'long', month:'short', day:'numeric' }, ctx)}</span>
    </div>
    <section class="hero">
      <div class="hero-art" aria-hidden="true"></div>
      <div class="hero-content">
        <span class="hero-kicker">${ctx.icon('layers')}${term}</span>
        <h2>${heroTitle}</h2><p>${heroCopy}</p>
        <a class="btn hero-btn" href="#${parent ? 'messages' : 'assignments'}" data-route="${parent ? 'messages' : 'assignments'}">${ctx.icon(parent ? 'message-square' : 'book-open')}${parent ? 'Open messages' : student ? 'View assignments' : 'Manage assignments'}</a>
      </div>
    </section>
    <div class="metrics-grid ${parent ? 'metrics-parent' : ''}" aria-label="Academic summary">${metrics.map(item => metric(ctx,item)).join('')}</div>
    <div class="dashboard-grid ${parent ? 'dashboard-parent' : ''}">
      ${parent ? section(ctx, 'Recent messages', 'Conversations with your learner’s mentor', 'message-square', 'messages', 'View all', messageRows || empty('Your mentor conversations will appear here.')) :
      student ? section(ctx, 'Assignments', 'Coursework to submit', 'book-open', 'assignments', 'View all', assignmentRows || empty('You’re caught up on assignments.')) :
      section(ctx, 'Review queue', 'Projects handed in by ' + ctx.h(learner), 'clipboard-check', 'assignments', 'View all', reviewRows || empty('No submissions are waiting for a review.'))}
      ${parent ? section(ctx, 'Nexus Copilot', 'Get help preparing for a conversation', 'sparkles', 'copilot', 'Open Copilot', row(ctx, {title:'What should I ask the mentor?',sub:'Draft a question about supporting your learner',tone:'purple',symbol:'sparkles',route:'copilot'})) :
      section(ctx, 'Upcoming schedule', 'Exams and campus events', 'calendar-days', 'calendar', 'View calendar', eventRows || empty('No events are scheduled.'))}
    </div>`;
}
