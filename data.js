export const localDay = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

export function makeSeed(today = localDay()) {
  const day = (offset) => {
    const value = new Date(today + 'T12:00:00');
    value.setDate(value.getDate() + offset);
    return localDay(value);
  };
  const courses = ['Data Structures', 'Software Engineering', 'Research Methods', 'Database Systems'];
  return {
    assignments: [
      { id: 'a1', title: 'Data Structures Lab Report', course: courses[0], due: day(2), points: 100, description: 'Submit a lab report explaining your implementation and time complexity for two sorting algorithms. Include your test cases and a short discussion of the results.' },
      { id: 'a2', title: 'Research Proposal', course: courses[2], due: day(4), points: 100, description: 'Describe your research question, relevant literature and proposed evaluation. Submit your proposal as a PDF or Word document.' },
      { id: 'a3', title: 'Software Design Presentation', course: courses[1], due: day(7), points: 50, description: 'Create a short presentation explaining the design decisions behind your team project. Include an architecture slide and a testing plan.' },
      { id: 'a4', title: 'Database Normalization Exercise', course: courses[3], due: day(-4), points: 100, description: 'Show your ER diagram and explain how you normalized the final schema.' },
      { id: 'a5', title: 'Algorithm Analysis Worksheet', course: courses[0], due: day(-8), points: 100, description: 'Submit the completed complexity analysis worksheet.' }
    ],
    submissions: [
      { id: 's1', assignmentId: 'a4', attachment: null, note: 'Sample submission for the mentor review queue.', submittedAt: day(-5), status: 'submitted', score: null, feedback: '', report: '' },
      { id: 's2', assignmentId: 'a5', attachment: null, note: '', submittedAt: day(-9), status: 'reviewed', score: 92, feedback: 'Clear complexity reasoning. Include a worked example for the average case next time.', report: '' }
    ],
    attendance: Array.from({ length: 17 }, (_, index) => ({
      id: 'at' + (index + 1), date: day(-1 - index), course: courses[index % courses.length],
      status: index === 5 ? 'Absent' : 'Present'
    })),
    grades: [
      { id: 'g1', course: courses[1], title: 'Sprint Planning Exercise', score: 88, max: 100 },
      { id: 'g2', course: courses[2], title: 'Literature Review', score: 91, max: 100 },
      { id: 'g3', course: courses[3], title: 'SQL Practical', score: 89, max: 100 },
      { id: 'g4', assignmentId: 'a5', course: courses[0], title: 'Algorithm Analysis Worksheet', score: 92, max: 100 }
    ],
    events: [
      { id: 'e1', title: 'Data Structures Midterm', course: courses[0], type: 'Exam', date: day(3), time: '10:00', description: 'Room B204. Covers arrays, linked lists, stacks, queues and sorting.' },
      { id: 'e2', title: 'Campus Innovation Fair', course: '', type: 'Campus', date: day(5), time: '14:00', description: 'Main auditorium. Explore student projects and meet the teams.' },
      { id: 'e3', title: 'Database Systems Quiz', course: courses[3], type: 'Exam', date: day(8), time: '09:30', description: 'Room C102. Covers joins, indexes and normalization.' },
      { id: 'e4', title: 'Project Mentoring Session', course: courses[1], type: 'Class', date: day(10), time: '13:00', description: 'Bring a draft of your architecture diagram and questions for the mentor.' }
    ],
    tickets: [
      { id: 't1', role: 'student', subject: 'Research proposal feedback', body: 'Could we go over the scope of my research question before I submit the proposal?', createdAt: day(-2), status: 'Open', replies: [{ body: 'Yes. Please bring your draft to the upcoming mentoring session.', createdAt: day(-1) }] },
      { id: 't2', role: 'parent', subject: 'How can we support Alex this term?', body: 'Could you share which study habits Alex should focus on at home?', createdAt: day(-3), status: 'Open', replies: [{ body: 'A weekly review of assignment milestones would help. Ask Alex to explain the next step for each project and set aside time for it.', createdAt: day(-1) }] }
    ]
  };
}
