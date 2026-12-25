import { createClient } from '@supabase/supabase-js';

// These two values are public by design. The database rules protect the data.
export const SUPABASE_URL = 'https://ybcdfevxejhldvpxoqpi.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_HV1cltdW5DvbzI253A59Rg_ixZRLdiN';

// "Keep me logged in": unticked means the login ends when the browser closes.
const store = () => (localStorage.getItem('sm-temp') ? sessionStorage : localStorage);
export const db = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    flowType: 'pkce',
    storage: {
      getItem: (k) => store().getItem(k) ?? localStorage.getItem(k),
      setItem: (k, v) => store().setItem(k, v),
      removeItem: (k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); },
    },
  },
});

export const state = { user: null, name: '', materials: [], courses: [], saved: new Set() };

/* ---------- Safe HTML: every value is escaped unless it is already html`` ---------- */
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const part = (v) => Array.isArray(v) ? v.map(part).join('') : v instanceof Safe ? v.s : v === false || v == null ? '' : esc(v);
export const html = (s, ...v) => new Safe(s.reduce((out, str, i) => out + str + (i < v.length ? part(v[i]) : ''), ''));

const paths = {
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
};
export const icon = (n, size = 24, cls = 'text-brand') => new Safe(`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${n === 'bookmark-on' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 ${cls}" aria-hidden="true">${paths[n.replace('-on', '')]}</svg>`);

export const size = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
export const num = (n) => n.toLocaleString('en-GB');
export const plural = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
export function ago(date) {
  const d = Math.floor((Date.now() - new Date(date)) / 86400000);
  if (d < 1) return 'today';
  if (d < 7) return `${plural(d, 'day')} ago`;
  if (d < 30) return `${plural(Math.floor(d / 7), 'week')} ago`;
  if (d < 365) return `${plural(Math.floor(d / 30), 'month')} ago`;
  return `${plural(Math.floor(d / 365), 'year')} ago`;
}

export function toast(msg) {
  const t = document.getElementById('toast');
  t.innerHTML = html`<div class="rounded-lg bg-ink px-4 py-3 text-xs text-white shadow-xl motion-safe:animate-pop">${msg}</div>`;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.innerHTML = ''), 5000);
}

/* ---------- Data ---------- */
export async function loadData() {
  const [m, c] = await Promise.all([
    db.from('materials').select('*, profiles!materials_owner_fkey(full_name)').order('created_at', { ascending: false }).limit(1000),
    db.from('courses').select('*').order('code'),
  ]);
  if (m.error || c.error) throw m.error || c.error;
  state.materials = m.data;
  state.courses = c.data;
}

export async function setSession(session) {
  state.user = session?.user ?? null;
  state.saved = new Set();
  state.name = '';
  if (!state.user) return;
  const [p, s] = await Promise.all([
    db.from('profiles').select('full_name').eq('id', state.user.id).maybeSingle(),
    db.from('saves').select('material_id'),
  ]);
  state.name = p.data?.full_name ?? state.user.email;
  state.saved = new Set((s.data ?? []).map((r) => r.material_id));
}
