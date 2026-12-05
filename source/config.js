export const roles = {
  student: { label:'Student', name:'Alex Morgan', initials:'AM', dashboard:'Student dashboard', intro:'Here’s what’s happening with your academics today.' },
  mentor: { label:'Teacher / Mentor', name:'Dr. Taylor Reed', initials:'TR', dashboard:'Teacher and mentor dashboard', intro:'Manage coursework, reviews and academic records from one place.' },
  parent: { label:'Parent', name:'Jordan Morgan', initials:'JM', dashboard:'Parent dashboard', intro:'Stay in touch with your learner’s mentor and follow up on your questions.' },
  admin: { label:'Administrator', name:'Portal Administrator', initials:'PA', dashboard:'Admin dashboard' }
};

export const pages = {
  dashboard:{ label:'Overview', icon:'layout-dashboard' },
  assignments:{ label:'Assignments', icon:'book-open' },
  attendance:{ label:'Attendance', icon:'calendar-check' },
  grades:{ label:'Grades', icon:'chart-column' },
  exams:{ label:'Examinations', icon:'graduation-cap' },
  calendar:{ label:'Calendar', icon:'calendar-days' },
  meetings:{ label:'Meetings', icon:'presentation' },
  'teacher-lab':{ label:'Teacher Lab', icon:'clipboard-check' },
  'official-records':{ label:'Official records', icon:'shield-check' },
  messages:{ label:'Messages', icon:'message-square' },
  copilot:{ label:'Nexus Copilot', icon:'sparkles' },
  'text-review':{ label:'Text review', icon:'scan-text' },
  checks:{ label:'File checks', icon:'file-text' },
  admin:{ label:'Admin dashboard', icon:'shield-check' }
};

export const navigation = {
  student:[['Workspace', ['dashboard', 'calendar', 'meetings']], ['Academics', ['assignments', 'attendance', 'grades', 'exams', 'official-records']], ['Support', ['messages', 'copilot', 'text-review']]],
  mentor:[['Workspace', ['dashboard', 'calendar', 'meetings']], ['Academics', ['assignments', 'attendance', 'grades', 'exams', 'teacher-lab']], ['Support', ['messages', 'copilot', 'text-review', 'checks']]],
  parent:[['Workspace', ['dashboard', 'calendar', 'meetings', 'official-records']], ['Support', ['messages', 'copilot']]],
  admin:[['Administration', ['admin', 'teacher-lab', 'calendar', 'meetings']]]
};
