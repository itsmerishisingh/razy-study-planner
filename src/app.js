(function () {
  'use strict';
  var S = window.StudyPlanner;
  var STORAGE_KEY = 'razy-study-planner-v1';
  var subjectsBox = document.getElementById('subjects');
  var errorBox = document.getElementById('error');
  var summaryBox = document.getElementById('summary');
  var allocationBox = document.getElementById('allocation');
  var timetableBox = document.getElementById('timetable');
  var toast = document.getElementById('toast');
  var fields = ['startDate', 'examDate', 'hoursPerDay', 'sessionMinutes', 'breakMinutes', 'startTime'];
  var currentPlan = null;

  function isoDate(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function subjectRow(name, priority) {
    var row = document.createElement('div');
    row.className = 'subject-row';
    row.innerHTML =
      '<input type="text" class="subject-name" placeholder="Subject name" maxlength="40">' +
      '<select class="subject-priority" aria-label="Priority">' +
      '<option value="3">High</option><option value="2">Medium</option><option value="1">Low</option></select>' +
      '<button type="button" class="remove" aria-label="Remove subject">×</button>';
    row.querySelector('.subject-name').value = name || '';
    row.querySelector('.subject-priority').value = String(priority || 2);
    row.querySelector('.remove').addEventListener('click', function () {
      if (subjectsBox.children.length > 1) { row.remove(); render(); }
    });
    row.addEventListener('input', render);
    row.addEventListener('change', render);
    return row;
  }

  function readSubjects() {
    return Array.prototype.map.call(subjectsBox.children, function (row) {
      return {
        name: row.querySelector('.subject-name').value,
        priority: Number(row.querySelector('.subject-priority').value)
      };
    });
  }

  function readInput() {
    var input = { subjects: readSubjects() };
    fields.forEach(function (id) { input[id] = document.getElementById(id).value; });
    input.hoursPerDay = Number(input.hoursPerDay);
    input.sessionMinutes = Number(input.sessionMinutes);
    input.breakMinutes = Number(input.breakMinutes);
    return input;
  }

  function save(input) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(input)); } catch (e) { /* storage unavailable */ }
  }

  function stat(label, value) {
    return '<div class="stat"><strong>' + value + '</strong><span>' + label + '</span></div>';
  }

  function render() {
    var input = readInput();
    save(input);
    var plan = S.planSummary(input);
    currentPlan = plan.ok ? plan : null;
    if (!plan.ok) {
      errorBox.textContent = plan.error;
      summaryBox.innerHTML = '';
      allocationBox.innerHTML = '';
      timetableBox.innerHTML = '';
      return;
    }
    errorBox.textContent = '';
    summaryBox.innerHTML =
      stat('days left', plan.days) +
      stat('study days', plan.studyDays) +
      stat('revision days', plan.revisionDays) +
      stat('sessions / day', plan.sessionsPerDay) +
      stat('total sessions', plan.totalSessions) +
      stat('total hours', plan.totalHours);

    var maxSessions = Math.max.apply(null, plan.allocation.map(function (r) { return r.sessions; }).concat([1]));
    allocationBox.innerHTML = plan.allocation.map(function (row) {
      var width = Math.round((row.sessions / maxSessions) * 100);
      return '<div class="alloc"><span class="alloc-name"></span>' +
        '<span class="bar"><span class="fill" style="width:' + width + '%"></span></span>' +
        '<span class="alloc-count">' + row.sessions + '</span></div>';
    }).join('');
    Array.prototype.forEach.call(allocationBox.querySelectorAll('.alloc-name'), function (el, i) {
      el.textContent = plan.allocation[i].name;
    });

    timetableBox.innerHTML = plan.timetable.map(function (slot) {
      return '<li><span class="time">' + slot.start + ' – ' + slot.end + '</span><span class="slot-subject"></span></li>';
    }).join('');
    Array.prototype.forEach.call(timetableBox.querySelectorAll('.slot-subject'), function (el, i) {
      el.textContent = plan.timetable[i].subject;
    });
  }

  function showToast(text) {
    toast.textContent = text;
    setTimeout(function () { toast.textContent = ''; }, 2500);
  }

  function planText() {
    return currentPlan ? S.planToText(currentPlan, document.getElementById('examDate').value) : '';
  }

  document.getElementById('addSubject').addEventListener('click', function () {
    if (subjectsBox.children.length < 12) { subjectsBox.appendChild(subjectRow('', 2)); render(); }
  });
  fields.forEach(function (id) {
    document.getElementById(id).addEventListener('input', render);
    document.getElementById(id).addEventListener('change', render);
  });
  document.getElementById('copyPlan').addEventListener('click', function () {
    var text = planText();
    if (!text) { showToast('Fix the plan first.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast('Plan copied.'); }, function () { showToast('Copy failed.'); });
    } else { showToast('Copy not available in this browser.'); }
  });
  document.getElementById('downloadPlan').addEventListener('click', function () {
    var text = planText();
    if (!text) { showToast('Fix the plan first.'); return; }
    var blob = new Blob([text], { type: 'text/plain' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'study-plan.txt';
    link.click();
    URL.revokeObjectURL(link.href);
  });

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { saved = null; }
  var today = new Date();
  var defaultExam = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  if (saved && saved.subjects && saved.subjects.length) {
    saved.subjects.forEach(function (s) { subjectsBox.appendChild(subjectRow(s.name, s.priority)); });
    fields.forEach(function (id) { if (saved[id] != null && saved[id] !== '') document.getElementById(id).value = saved[id]; });
  } else {
    ['English', 'History', 'Geography', 'Economics'].forEach(function (name) {
      subjectsBox.appendChild(subjectRow(name, 2));
    });
    document.getElementById('startDate').value = isoDate(today);
    document.getElementById('examDate').value = isoDate(defaultExam);
  }
  render();
})();
