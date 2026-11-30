/* Nettle Room — visit plan behaviour */
(function () {
'use strict';

var form = document.getElementById('visit-form');
var clearButton = document.getElementById('clear-plan');
var status = document.getElementById('form-status');
var confirmBox = document.getElementById('form-confirm');
var navLinks = document.querySelectorAll('.top-bar a');
var sections = ['hero', 'menu', 'hours', 'visit'];
var sectionMap = {
'#menu': 'menu',
'#hours': 'hours',
'#visit': 'visit'
};

function showStatus(message, busy) {
if (!status) return;
status.textContent = message;
if (message) {
status.setAttribute('aria-live', 'polite');
if (busy) {
status.setAttribute('aria-busy', 'true');
} else {
status.removeAttribute('aria-busy');
}
} else {
status.removeAttribute('aria-live');
status.removeAttribute('aria-busy');
}
}

function showConfirm(message) {
if (!confirmBox) return;
confirmBox.textContent = message;
}

function clearMessages() {
showStatus('');
showConfirm('');
}

function loadSavedPlan() {
try {
var raw = localStorage.getItem('nettle.plan');
if (raw) {
var plan = JSON.parse(raw);
if (plan && plan.name) {
var nameInput = document.getElementById('visitor-name');
var partyInput = document.getElementById('party-size');
var dayInput = document.getElementById('preferred-day');
var noteInput = document.getElementById('visit-note');
if (nameInput) nameInput.value = plan.name || '';
if (partyInput) partyInput.value = plan.partySize || '';
if (dayInput) dayInput.value = plan.preferredDay || '';
if (noteInput) noteInput.value = plan.note || '';
showConfirm('We have saved your plan on this device only — this is not a reservation.');
}
}
} catch (err) {
// localStorage blocked or unreadable; form still works without saved data.
}
}

function savePlan(plan) {
try {
localStorage.setItem('nettle.plan', JSON.stringify(plan));
return true;
} catch (err) {
return false;
}
}

function clearPlan() {
try {
localStorage.removeItem('nettle.plan');
return true;
} catch (err) {
return false;
}
}

function validateForm() {
var nameInput = document.getElementById('visitor-name');
var partyInput = document.getElementById('party-size');
var dayInput = document.getElementById('preferred-day');

if (!nameInput || !nameInput.value.trim()) {
showStatus('Please enter your name.');
if (nameInput) nameInput.focus();
return false;
}

if (!partyInput || !partyInput.value) {
showStatus('Please enter a party size from 1 to 6.');
partyInput.focus();
return false;
}

var party = Number(partyInput.value);
if (!Number.isInteger(party) || party < 1 || party > 6) {
showStatus('Party size must be a whole number from 1 to 6.');
partyInput.focus();
return false;
}

if (!dayInput || !dayInput.value.trim()) {
showStatus('Please enter your preferred day.');
dayInput.focus();
return false;
}

showStatus('');
return true;
}

function handleSubmit(event) {
event.preventDefault();
clearMessages();

if (!validateForm()) return;

var plan = {
name: document.getElementById('visitor-name').value.trim(),
partySize: Number(document.getElementById('party-size').value),
preferredDay: document.getElementById('preferred-day').value.trim(),
note: document.getElementById('visit-note').value.trim()
};

var saved = savePlan(plan);
if (saved) {
showConfirm('We have saved your plan on this device only — this is not a reservation.');
form.reset();
} else {
showStatus('This browser blocked local storage, so the plan could not be saved.');
}
}

function handleClear() {
var confirmed = window.confirm('Clear your saved visit plan?');
if (!confirmed) return;
var removed = clearPlan();
if (removed) {
clearMessages();
form.reset();
showConfirm('Saved plan cleared.');
setTimeout(function () { showConfirm(''); }, 3000);
} else {
showStatus('This browser blocked local storage, so the plan could not be cleared.');
}
}

function highlightToday() {
var rows = document.querySelectorAll('.hours tbody tr');
if (!rows.length) return;
var today = new Date().getDay();
var dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var todayName = dayNames[today];
rows.forEach(function (row) {
var cells = row.querySelectorAll('td');
if (!cells.length) return;
if (cells[0].textContent.trim() === todayName) {
row.classList.add('today');
} else {
row.classList.remove('today');
}
});
}

function updateNav() {
var hash = location.hash || '#hero';
var target = sectionMap[hash];
navLinks.forEach(function (link) {
var href = link.getAttribute('href');
if (href === hash && target) {
link.setAttribute('aria-current', 'page');
} else {
link.removeAttribute('aria-current');
}
});
}

if (form) {
form.addEventListener('submit', handleSubmit);
}
if (clearButton) {
clearButton.addEventListener('click', handleClear);
}

loadSavedPlan();
highlightToday();
updateNav();

window.addEventListener('hashchange', updateNav);
window.addEventListener('scroll', updateNav);

})();
