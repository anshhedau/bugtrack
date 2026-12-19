function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sanitizeObjectKeys(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeObjectKeys);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeObjectKeys(val);
    }
    return clean;
  }
  return value;
}

module.exports = { escapeRegex, sanitizeObjectKeys };
