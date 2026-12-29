import { createDemoData } from './demoData.js';
import { today } from './model.js';

const key = 'arete-portfolio-demo-v1';
let fallback;

export function loadDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && saved.day === today() && saved.records) return saved.records;
  } catch { /* storage unavailable */ }
  if (!fallback || fallback.day !== today()) fallback = {day: today(), records: createDemoData()};
  return fallback.records;
}

export function storeDemo(records) {
  fallback = {day: today(), records};
  try { localStorage.setItem(key, JSON.stringify(fallback)); } catch { /* in-memory fallback */ }
  return records;
}

export function resetDemo() {
  return storeDemo(createDemoData());
}
