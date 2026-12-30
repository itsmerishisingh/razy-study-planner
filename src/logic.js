(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.StudyPlanner = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DAY_MS = 24 * 60 * 60 * 1000;

  function parseDate(value) {
    if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value == null ? '' : value).trim());
    if (!match) return null;
    var date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
    if (date.getUTCFullYear() !== +match[1] || date.getUTCMonth() !== +match[2] - 1 || date.getUTCDate() !== +match[3]) return null;
    return date;
  }

  function daysBetween(start, end) {
    var a = parseDate(start);
    var b = parseDate(end);
    if (!a || !b) return null;
    return Math.round((b.getTime() - a.getTime()) / DAY_MS);
  }

  function cleanSubjects(subjects) {
    var seen = {};
    var clean = [];
    (subjects || []).forEach(function (item) {
      var name = String(item && item.name != null ? item.name : '').trim();
      if (!name || seen[name.toLowerCase()]) return;
      seen[name.toLowerCase()] = true;
      var priority = Math.round(Number(item.priority));
      if (!isFinite(priority)) priority = 2;
      priority = Math.min(3, Math.max(1, priority));
      clean.push({ name: name, priority: priority });
    });
    return clean;
  }

  function allocateSessions(subjects, totalSessions) {
    var clean = cleanSubjects(subjects);
    var total = Math.max(0, Math.floor(Number(totalSessions) || 0));
    if (!clean.length || total === 0) {
      return clean.map(function (s) { return { name: s.name, priority: s.priority, sessions: 0 }; });
    }
    var weight = clean.reduce(function (sum, s) { return sum + s.priority; }, 0);
    var rows = clean.map(function (s, index) {
      var exact = (total * s.priority) / weight;
      return { name: s.name, priority: s.priority, sessions: Math.floor(exact), remainder: exact - Math.floor(exact), index: index };
    });
    var left = total - rows.reduce(function (sum, r) { return sum + r.sessions; }, 0);
    rows.slice().sort(function (a, b) {
      return b.remainder - a.remainder || b.priority - a.priority || a.index - b.index;
    }).forEach(function (row) {
      if (left > 0) { row.sessions += 1; left -= 1; }
    });
    return rows.map(function (r) { return { name: r.name, priority: r.priority, sessions: r.sessions }; });
  }

  function formatClock(totalMinutes) {
    var mins = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    var h24 = Math.floor(mins / 60);
    var suffix = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    var mm = String(mins % 60).padStart(2, '0');
    return h12 + ':' + mm + ' ' + suffix;
  }

  function buildDailyTimetable(subjects, options) {
    var opts = options || {};
    var clean = cleanSubjects(subjects);
    var sessionMinutes = Math.min(180, Math.max(15, Math.round(Number(opts.sessionMinutes) || 45)));
    var rawBreak = opts.breakMinutes == null || opts.breakMinutes === '' ? 10 : Number(opts.breakMinutes);
    var breakMinutes = Math.min(60, Math.max(0, Math.round(isFinite(rawBreak) ? rawBreak : 10)));
    var hoursPerDay = Math.min(16, Math.max(0.5, Number(opts.hoursPerDay) || 3));
    var sessionsPerDay = Math.max(1, Math.floor((hoursPerDay * 60) / sessionMinutes));
    var startParts = /^(\d{1,2}):(\d{2})$/.exec(String(opts.startTime || '16:00'));
    var start = startParts ? (+startParts[1]) * 60 + (+startParts[2]) : 16 * 60;

    var order = [];
    var weights = clean.map(function (s) { return s.priority; });
    var maxWeight = Math.max.apply(null, weights.concat([0]));
    for (var round = 0; round < maxWeight; round += 1) {
      clean.forEach(function (s, i) { if (weights[i] > round) order.push(s.name); });
    }
    if (!order.length) return [];

    var slots = [];
    for (var i = 0; i < sessionsPerDay; i += 1) {
      var slotStart = start + i * (sessionMinutes + breakMinutes);
      slots.push({
        subject: order[i % order.length],
        start: formatClock(slotStart),
        end: formatClock(slotStart + sessionMinutes),
        minutes: sessionMinutes
      });
    }
    return slots;
  }

  function planSummary(input) {
    var opts = input || {};
    var subjects = cleanSubjects(opts.subjects);
    var days = daysBetween(opts.startDate, opts.examDate);
    if (!subjects.length) return { ok: false, error: 'Add at least one subject.' };
    if (days === null) return { ok: false, error: 'Pick a valid start date and exam date.' };
    if (days <= 0) return { ok: false, error: 'Exam date must be after the start date.' };

    var revisionDays = days >= 14 ? 2 : days >= 7 ? 1 : 0;
    var studyDays = days - revisionDays;
    var timetable = buildDailyTimetable(subjects, opts);
    var sessionsPerDay = timetable.length;
    var totalSessions = studyDays * sessionsPerDay;
    var sessionMinutes = timetable.length ? timetable[0].minutes : 45;

    return {
      ok: true,
      error: '',
      days: days,
      studyDays: studyDays,
      revisionDays: revisionDays,
      sessionsPerDay: sessionsPerDay,
      totalSessions: totalSessions,
      totalHours: Math.round((totalSessions * sessionMinutes) / 60 * 10) / 10,
      allocation: allocateSessions(subjects, totalSessions),
      timetable: timetable
    };
  }

  function planToText(summary, examDate) {
    if (!summary || !summary.ok) return '';
    var lines = [
      'Study plan' + (examDate ? ' — exam on ' + examDate : ''),
      summary.days + ' days left · ' + summary.studyDays + ' study days · ' + summary.revisionDays + ' revision day(s)',
      summary.sessionsPerDay + ' sessions/day · ' + summary.totalSessions + ' sessions · about ' + summary.totalHours + ' hours',
      '',
      'Subject sessions:'
    ];
    summary.allocation.forEach(function (row) { lines.push('- ' + row.name + ': ' + row.sessions + ' sessions'); });
    lines.push('', 'Daily timetable:');
    summary.timetable.forEach(function (slot) { lines.push('- ' + slot.start + ' – ' + slot.end + '  ' + slot.subject); });
    if (summary.revisionDays) lines.push('', 'Keep the last ' + summary.revisionDays + ' day(s) only for revision and previous-year questions.');
    return lines.join('\n');
  }

  return {
    parseDate: parseDate,
    daysBetween: daysBetween,
    cleanSubjects: cleanSubjects,
    allocateSessions: allocateSessions,
    formatClock: formatClock,
    buildDailyTimetable: buildDailyTimetable,
    planSummary: planSummary,
    planToText: planToText
  };
});
