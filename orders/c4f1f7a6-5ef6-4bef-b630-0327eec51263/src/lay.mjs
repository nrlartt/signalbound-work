const LAYS = new Map([
  ['hawser', { span: 14, interval: 2 }],
  ['shroud', { span: 21, interval: 3 }],
  ['cable', { span: 28, interval: 4 }],
  ['yarn', { span: 7, interval: 1 }],
]);

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDate(value) {
  if (typeof value !== 'string') {
    throw new Error('bad diary');
  }
  const match = DATE_RE.exec(value);
  if (!match) {
    throw new Error('bad diary');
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
    throw new Error('bad diary');
  }
  return date;
}

function formatDate(date) {
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

function getLay(name) {
  if (!LAYS.has(name)) {
    throw new Error('unknown lay');
  }
  return LAYS.get(name);
}

function readyOn(layName, startDate) {
  const lay = getLay(layName);
  const start = parseDate(startDate);
  return formatDate(addDays(start, lay.span));
}

function turnsDue(layName, startDate, todayDate) {
  const lay = getLay(layName);
  const start = parseDate(startDate);
  const today = parseDate(todayDate);
  if (today < start) {
    throw new Error('before start');
  }
  const diffMs = today - start;
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return Math.floor(diffDays / lay.interval);
}

function nextTurn(layName, dateString) {
  const lay = getLay(layName);
  const date = parseDate(dateString);
  return formatDate(addDays(date, lay.interval));
}

function layLabel(days) {
  if (
    typeof days !== 'number' ||
    !Number.isFinite(days) ||
    !Number.isInteger(days) ||
    days < 0
  ) {
    throw new Error('bad age');
  }
  if (days <= 4) {
    return 'green';
  }
  if (days <= 11) {
    return 'setting';
  }
  if (days <= 20) {
    return 'tarred';
  }
  return 'shipped';
}

export { readyOn, turnsDue, nextTurn, layLabel };

export { LAYS };
