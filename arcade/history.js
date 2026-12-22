'use strict';
(() => {
  const key = 'arcade.history.v1';
  const scores = new Map([['emberfall','emberfall.best'], ['skyguard', 'sky:score'], ['tidebreak', 'tidebreak.1']]);
  const valid = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(id);
  const positive = n => Number.isSafeInteger(n) && n > 0;
  let memory = [], volatile = false;

  // Read on demand so changes from other tabs and restored pages are visible.
  function read() {
    if (volatile) return memory;
    let raw;
    try { raw = localStorage.getItem(key); }
    catch { volatile = true; return memory; }
    try {
      const rows = JSON.parse(raw);
      if (!Array.isArray(rows)) return memory = [];
      const seen = new Set();
      memory = [];
      for (const row of rows) {
        if (!valid(row?.id) || seen.has(row.id)) continue;
        seen.add(row.id);
        const played = positive(row.count) && positive(row.last);
        if (played || row.favorite === true) memory.push({
          id: row.id, favorite: row.favorite === true,
          count: played ? row.count : 0, last: played ? row.last : 0
        });
      }
    } catch { memory = []; }
    return memory;
  }

  function find(id) {
    return read().find(row => row.id === id) || { id, favorite: false, count: 0, last: 0 };
  }
  function save() {
    if (!volatile) {
      try { localStorage.setItem(key, JSON.stringify(memory)); }
      catch { volatile = true; }
    }
  }
  window.LobbyHistory = Object.freeze({
    favorite: id => find(id).favorite,
    toggle(id) {
      if (!valid(id)) return false;
      const row = find(id);
      row.favorite = !row.favorite;
      if (!row.count) {
        if (row.favorite) memory.push(row);
        else memory = memory.filter(item => item !== row);
      }
      save();
      return row.favorite;
    },
    launched(id) {
      if (!valid(id)) return;
      const row = find(id);
      row.last = Date.now();
      row.count = Math.min(Number.MAX_SAFE_INTEGER, row.count + 1);
      memory = memory.filter(item => item !== row);
      memory.unshift(row);
      save();
    },
    recent: () => read().filter(row => row.count).map(row => row.id),
    count: id => find(id).count,
    last: id => find(id).last,
    score(id) {
      const scoreKey = scores.get(id);
      if (!scoreKey) return null;
      try {
        const raw = localStorage.getItem(scoreKey);
        const n = Number(raw);
        return raw?.trim() && Number.isSafeInteger(n) && n >= 0 ? n : null;
      } catch { return null; }
    }
  });
})();

