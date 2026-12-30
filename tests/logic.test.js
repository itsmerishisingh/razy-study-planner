const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../src/logic.js');

test('daysBetween counts whole days and rejects bad dates', () => {
  assert.equal(S.daysBetween('2027-01-01', '2027-01-31'), 30);
  assert.equal(S.daysBetween('2027-02-30', '2027-03-01'), null);
  assert.equal(S.daysBetween('nope', '2027-03-01'), null);
});

test('cleanSubjects trims, dedupes and clamps priority', () => {
  assert.deepEqual(
    S.cleanSubjects([{ name: ' History ', priority: 9 }, { name: 'history', priority: 1 }, { name: '', priority: 2 }, { name: 'English' }]),
    [{ name: 'History', priority: 3 }, { name: 'English', priority: 2 }]
  );
});

test('allocateSessions splits by priority and sums exactly', () => {
  const rows = S.allocateSessions(
    [{ name: 'History', priority: 3 }, { name: 'English', priority: 1 }],
    40
  );
  assert.deepEqual(rows.map((r) => r.sessions), [30, 10]);
  const odd = S.allocateSessions(
    [{ name: 'A', priority: 3 }, { name: 'B', priority: 2 }, { name: 'C', priority: 1 }],
    17
  );
  assert.equal(odd.reduce((sum, r) => sum + r.sessions, 0), 17);
});

test('formatClock renders 12-hour time', () => {
  assert.equal(S.formatClock(0), '12:00 AM');
  assert.equal(S.formatClock(16 * 60 + 5), '4:05 PM');
  assert.equal(S.formatClock(12 * 60), '12:00 PM');
});

test('buildDailyTimetable rotates higher-priority subjects more often', () => {
  const slots = S.buildDailyTimetable(
    [{ name: 'History', priority: 3 }, { name: 'English', priority: 1 }],
    { hoursPerDay: 3, sessionMinutes: 45, breakMinutes: 10, startTime: '16:00' }
  );
  assert.equal(slots.length, 4);
  assert.equal(slots[0].start, '4:00 PM');
  assert.equal(slots[0].end, '4:45 PM');
  assert.equal(slots.filter((s) => s.subject === 'History').length, 3);
});

test('planSummary reserves revision days and totals sessions', () => {
  const plan = S.planSummary({
    subjects: [{ name: 'History', priority: 3 }, { name: 'English', priority: 2 }],
    startDate: '2027-01-01',
    examDate: '2027-01-31',
    hoursPerDay: 3,
    sessionMinutes: 45,
    breakMinutes: 10,
    startTime: '16:00'
  });
  assert.equal(plan.ok, true);
  assert.equal(plan.days, 30);
  assert.equal(plan.revisionDays, 2);
  assert.equal(plan.studyDays, 28);
  assert.equal(plan.totalSessions, 28 * 4);
  assert.equal(plan.allocation.reduce((sum, r) => sum + r.sessions, 0), plan.totalSessions);
});

test('planSummary validates input', () => {
  assert.equal(S.planSummary({ subjects: [], startDate: '2027-01-01', examDate: '2027-02-01' }).ok, false);
  assert.equal(S.planSummary({ subjects: [{ name: 'History' }], startDate: '2027-02-01', examDate: '2027-01-01' }).ok, false);
});

test('planToText includes subjects and timetable', () => {
  const plan = S.planSummary({
    subjects: [{ name: 'History', priority: 2 }],
    startDate: '2027-01-01',
    examDate: '2027-01-11',
    hoursPerDay: 1.5,
    sessionMinutes: 45,
    startTime: '17:00'
  });
  const text = S.planToText(plan, '2027-01-11');
  assert.match(text, /History: \d+ sessions/);
  assert.match(text, /5:00 PM/);
});
