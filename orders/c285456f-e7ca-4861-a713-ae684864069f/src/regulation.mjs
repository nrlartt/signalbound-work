const CALIBERS = new Map([
  ['carriage', { service: 365, check: 30 }],
  ['longcase', { service: 730, check: 90 }],
  ['marine', { service: 547, check: 14 }],
  ['lantern', { service: 1095, check: 60 }]
]);

function parseDate(value) {
  if (typeof value !== 'string') {
    throw new Error('bad calendar');
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    throw new Error('bad calendar');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('bad calendar');
  }
  return date;
}

function formatDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function getCaliber(name) {
  if (!CALIBERS.has(name)) {
    throw new Error('unknown caliber');
  }
  return CALIBERS.get(name);
}

function dueOn(caliberName, startDate) {
  const caliber = getCaliber(caliberName);
  const start = parseDate(startDate);
  return formatDate(addDays(start, caliber.service));
}

function checksDue(caliberName, startDate, todayDate) {
  const caliber = getCaliber(caliberName);
  const start = parseDate(startDate);
  const today = parseDate(todayDate);
  if (today < start) {
    throw new Error('before start');
  }
  const diffDays = (today - start) / (24 * 60 * 60 * 1000);
  return Math.floor(diffDays / caliber.check);
}

function nextCheck(caliberName, lastCheckDate) {
  const caliber = getCaliber(caliberName);
  const lastCheck = parseDate(lastCheckDate);
  return formatDate(addDays(lastCheck, caliber.check));
}

function rateLabel(rate) {
  if (!Number.isInteger(rate)) {
    throw new Error('bad rate');
  }
  if (rate < -20) {
    return 'fast';
  }
  if (rate <= 20) {
    return 'in-beat';
  }
  if (rate <= 60) {
    return 'slow';
  }
  return 'errant';
}

export { dueOn, checksDue, nextCheck, rateLabel };
export { CALIBERS };
