function isBlank(value) {
  return value === undefined || value === null || String(value).trim() === '';
}

function requiredFields(body, fields) {
  return fields.filter((field) => isBlank(body[field]));
}

function isPositiveInteger(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}

function toMysqlDate(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + days);
  return nextDate;
}

module.exports = {
  isBlank,
  requiredFields,
  isPositiveInteger,
  toMysqlDate,
  addDays,
};
