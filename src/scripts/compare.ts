// Up to three plans to look at side by side, kept in the shopper's browser.
const KEY = 'aspax-compare'; export const MAX = 3; let memory: number[] = [];
export function picked(): number[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter(Number.isInteger).slice(0, MAX) : []; } catch { return memory; }
}
export function set(ids: number[]) { memory = ids.slice(0, MAX); try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* private browsing */ } window.dispatchEvent(new Event('compare')); }
/** Adds or removes a plan. Returns false when three are already picked. */
export function toggle(id: number) { const now = picked(); if (now.includes(id)) { set(now.filter((i) => i !== id)); return true; } if (now.length >= MAX) return false; set([...now, id]); return true; }
export const onCompare = (f: () => void) => { for (const e of ['compare', 'storage', 'pageshow']) window.addEventListener(e, f); };
