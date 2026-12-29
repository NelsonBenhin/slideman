import '@fontsource/space-grotesk/700.css';
import '@fontsource/space-mono/400.css';
import '@fontsource/space-mono/700.css';
import '@fontsource/bebas-neue/400.css';
import './style.css';
import { db, state, html, toast, loadData, setSession, SUPABASE_URL, SUPABASE_KEY } from './core.js';
import { nav, footer, menu, gate, popup } from './ui.js';
import * as pages from './pages.js';
import * as info from './info.js';
import { uploadFile, saveEdit } from './upload.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
let filtersOpen = false;
let busy = false; // true while a file is uploading

/* ---------- Routing ---------- */
export function go(url, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
  overlay.innerHTML = '';
  filtersOpen = false;
  render(true);
}

// A badly typed address must show "Page not found", not stop the site.
const safeDecode = (s) => { try { return decodeURIComponent(s); } catch { return ''; } };

function view(path, params) {
  if (path === '/') return pages.landing();
  if (Object.hasOwn(info.routes, path)) return info.routes[path]();
  if (path === '/explore') return pages.explore(params, filtersOpen);
  if (path === '/courses') return pages.courses(params);
  if (path.startsWith('/courses/')) return pages.course(safeDecode(path.slice(9)), params);
  if (path.startsWith('/m/')) return pages.doc(path.slice(3));
  if (path === '/signup' || path === '/login') {
    if (state.user) { history.replaceState(null, '', '/profile'); return pages.profile(false); }
    return pages.auth(path.slice(1));
  }
  const members = ['/upload', '/profile', '/profile/saved'].includes(path) || path.startsWith('/uploaded/');
  if (members && !state.user) { history.replaceState(null, '', '/login'); return pages.auth('login'); }
  if (path === '/upload') {
    const id = params.get('edit');
    const item = state.materials.find((m) => m.id === id && m.owner === state.user.id);
    return id && !item ? pages.notFound() : pages.upload(item);
  }
  if (path === '/profile') return pages.profile(false);
  if (path === '/profile/saved') return pages.profile(true);
  if (path.startsWith('/uploaded/')) return pages.uploaded(path.slice(10));
  return pages.notFound();
}

function render(moved = false) {
  const params = new URLSearchParams(location.search);
  const body = view(location.pathname, params);
  app.innerHTML = html`${nav()}<main>${body}</main>${footer()}`;
  if (moved) {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  }
  reveal(moved);
  if (location.pathname.startsWith('/m/')) preview(location.pathname.slice(3));
}

// Scroll reveal. Skipped for people who turn motion off.
function reveal(animate) {
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const watcher = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.remove('reveal-off'); watcher.unobserve(e.target); }
  }), { threshold: 0.1 });
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('reveal-off'); watcher.observe(el); }
  });
}

/* ---------- Document preview (members only) ---------- */
async function preview(id) {
  const m = state.materials.find((x) => x.id === id);
  if (!m?.preview_count || !state.user) return;
  const base = m.file_path.replace(/\.[^.]+$/, '');
  const paths = Array.from({ length: m.preview_count }, (_, i) => `${base}-${i + 1}.jpg`);
  const { data } = await db.storage.from('previews').createSignedUrls(paths, 3600);
  const urls = (data ?? []).map((d) => d.signedUrl).filter(Boolean);
  const box = document.getElementById('preview');
  if (!box || location.pathname !== `/m/${id}`) return;
  if (!urls.length) { box.lastElementChild.textContent = 'Preview not available right now'; return; }
  const unit = m.type === 'Slides' ? 'Slide' : 'Page';
  const show = (i) => {
    box.innerHTML = html`<img src="${urls[i]}" alt="${unit} ${i + 1} of ${m.title}" class="max-h-[520px] w-auto max-w-full rounded-lg"><p class="meta">Preview · ${unit} ${i + 1} of ${m.page_count ?? 1}</p>`;
    document.getElementById('thumbs').innerHTML = html`${urls.map((u, n) => html`<button data-thumb="${n}" aria-label="${unit} ${n + 1}" class="h-12 w-16 overflow-hidden rounded-lg border ${n === i ? 'border-brand' : 'border-line'} bg-subtle"><img src="${u}" alt="" class="size-full object-cover"></button>`)}<span class="meta">${m.page_count ?? 1} ${unit.toLowerCase()}${(m.page_count ?? 1) > 1 ? 's' : ''}</span>`;
    document.querySelectorAll('[data-thumb]').forEach((b) => (b.onclick = () => show(Number(b.dataset.thumb))));
  };
  show(0);
}

/* ---------- Actions ---------- */
const needLogin = () => { if (state.user) return false; overlay.innerHTML = gate(); return true; };

function setParam(key, value) {
  const p = new URLSearchParams(location.search);
  p.delete(key);
  [value].flat().filter(Boolean).forEach((v) => p.append(key, v));
  if (key !== 'page') p.delete('page');
  history.replaceState(null, '', `${location.pathname}?${p}`);
  render();
}

const actions = {
  reload: () => location.reload(),
  menu: () => (overlay.innerHTML = menu()),
  close: () => (overlay.innerHTML = ''),
  backdrop: (el, e) => { if (e.target === el) overlay.innerHTML = ''; },
  filters: () => { filtersOpen = !filtersOpen; render(); },
  type: (el) => setParam('type', el.dataset.value),
  page: (el) => { setParam('page', el.dataset.value); window.scrollTo(0, 0); },
  pick: (el) => el.parentElement.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === el)),
  async logout() { await db.auth.signOut(); await setSession(null); go('/'); },
  async google() {
    const settings = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } }).then((r) => r.json()).catch(() => null);
    if (!settings?.external?.google) return toast('Google sign-in is not switched on yet.');
    const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin, queryParams: { prompt: 'select_account' } } });
    if (error) toast(error.message);
  },
  async forgot(el) {
    const email = el.form.email.value.trim();
    if (!email) return toast('Type your email address first.');
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin });
    toast(error ? emailProblem(error) : 'If that account exists, a reset link is on its way.');
  },
  async save(el) {
    if (needLogin()) return;
    const id = el.dataset.id;
    const on = state.saved.has(id);
    const { error } = on ? await db.from('saves').delete().eq('material_id', id) : await db.from('saves').insert({ material_id: id });
    if (error) return toast('That did not work. Try again.');
    const m = state.materials.find((x) => x.id === id);
    on ? state.saved.delete(id) : state.saved.add(id);
    m.saves += on ? -1 : 1;
    render();
  },
  async download(el) {
    if (needLogin()) return;
    const m = state.materials.find((x) => x.id === el.dataset.id);
    const name = `${m.title.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim() || 'slideman'}.${m.file_ext.toLowerCase()}`;
    const { data, error } = await db.storage.from('materials').createSignedUrl(m.file_path, 60, { download: name });
    if (error) return toast('The download did not start. Try again.');
    location.assign(data.signedUrl);
    await db.rpc('record_download', { mid: m.id });
  },
  async share() {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); toast('Link copied.'); }
    } catch { /* the person closed the share sheet */ }
  },
  report(el) {
    if (needLogin()) return;
    overlay.innerHTML = popup(html`<h2 class="text-[22px]">Report a problem</h2>
      <form class="flex flex-col gap-3" data-form="report" data-id="${el.dataset.id}">
        <textarea name="reason" class="field" rows="4" required minlength="3" maxlength="500" placeholder="What is wrong with this file?" aria-label="Reason"></textarea>
        <button class="btn btn-primary">Send report</button><button type="button" class="btn btn-ghost" data-action="close">Cancel</button></form>`, 'Report a problem');
  },
};

const emailProblem = (e) => /not authorized|sending/i.test(e.message)
  ? 'Email sign-up is not switched on yet. Please use Continue with Google.' : e.message;

const forms = {
  search(form) {
    const q = form.q.value.trim();
    const p = location.pathname === form.dataset.to ? new URLSearchParams(location.search) : new URLSearchParams();
    q ? p.set('q', q) : p.delete('q');
    p.delete('page');
    go(`${form.dataset.to}?${p}`);
  },
  async signup(form, fail) {
    const email = form.email.value.trim().toLowerCase();
    if (!email.endsWith('@st.ug.edu.gh')) return fail('Use your st.ug.edu.gh student email.');
    const { data, error } = await db.auth.signUp({ email, password: form.password.value, options: { data: { full_name: form.elements.name.value.trim() }, emailRedirectTo: location.origin } });
    if (error) return fail(emailProblem(error));
    if (!data.session) { toast('Check your student email to confirm your account.'); go('/login'); }
  },
  async login(form, fail) {
    if (form.tick.checked) localStorage.removeItem('sm-temp'); else localStorage.setItem('sm-temp', '1');
    const { data, error } = await db.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value });
    if (error) return fail(/confirm/i.test(error.message) ? 'Confirm your email first.' : 'That email or password is not correct.');
    await setSession(data.session);
    go('/explore');
  },
  async report(form) {
    const { error } = await db.from('reports').insert({ material_id: form.dataset.id, reason: form.reason.value.trim() });
    overlay.innerHTML = '';
    toast(!error ? 'Thank you. Your report was sent.' : error.message === 'rate_limit' ? 'You have sent many reports. Please try again later.' : error.code === '23505' ? 'You already reported this file.' : 'The report was not sent. Try again.');
  },
  async password(form) {
    const { error } = await db.auth.updateUser({ password: form.password.value });
    if (error) return toast(error.message);
    overlay.innerHTML = '';
    toast('Password changed.');
  },
  async upload(form, fail) {
    busy = true;
    try {
      const id = form.dataset.id ? await saveEdit(form) : await uploadFile(form);
      await loadData();
      go(form.dataset.id ? `/m/${id}` : `/uploaded/${id}`);
    } catch (e) { fail(e.message); } finally { busy = false; }
  },
};

document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href]');
  if (link && link.origin === location.origin && link.target !== '_blank' && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    if (!busy) go(link.pathname + link.search + link.hash);
    return;
  }
  const el = e.target.closest('[data-action]');
  if (el && !el.disabled) Promise.resolve(actions[el.dataset.action]?.(el, e)).catch(oops);
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const button = form.querySelector('button:not([type="button"])');
  const note = form.querySelector('[data-error]');
  const fail = (text) => { if (note) { note.textContent = text; note.classList.remove('hidden'); } };
  note?.classList.add('hidden');
  button.disabled = true;
  try { await forms[form.dataset.form](form, fail); } catch { fail('Something went wrong. Check your connection and try again.'); }
  button.disabled = false;
});

document.addEventListener('change', (e) => {
  const { filter } = e.target.dataset;
  if (filter) setParam(filter, [...document.querySelectorAll(`[data-filter="${filter}"]:checked`)].map((x) => x.value));
  if (e.target.matches('[data-sort]')) setParam('sort', e.target.value);
  if (e.target.id === 'file') showFile(e.target.files[0]);
});

function showFile(file) {
  if (!file) return;
  document.querySelector('[data-drop-title]').textContent = file.name;
  document.querySelector('[data-drop-help]').textContent = `${(file.size / 1048576).toFixed(1)} MB`;
}
for (const type of ['dragover', 'drop']) {
  document.addEventListener(type, (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    const input = document.getElementById('file');
    if (type === 'drop' && input && e.target.closest('#drop') && !busy) { input.files = e.dataTransfer.files; showFile(input.files[0]); }
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') overlay.innerHTML = '';
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-drop-button]')) { e.preventDefault(); e.target.click(); }
});
window.addEventListener('popstate', () => { overlay.innerHTML = ''; render(true); });
window.addEventListener('beforeunload', (e) => { if (busy) e.preventDefault(); });

// Last safety net: tell the person instead of failing silently.
function oops() { toast('Something went wrong. Check your connection and try again.'); }
window.addEventListener('unhandledrejection', oops);

/* ---------- Start ---------- */
const back = new URLSearchParams(location.search + '&' + location.hash.slice(1));
const authError = back.get('error_description');

app.innerHTML = html`<p class="p-10 text-center text-muted">Loading SlideMan…</p>`;
(async () => {
  try {
    const { data } = await db.auth.getSession();
    await Promise.all([setSession(data.session), loadData()]);
  } catch {
    app.innerHTML = html`<div class="p-10 text-center"><p>SlideMan could not connect.</p><button data-action="reload" class="btn btn-primary mt-4">Try again</button></div>`;
    return;
  }
  if (authError) history.replaceState(null, '', '/login');
  render(true);
  if (authError) toast(/database error/i.test(authError) ? 'Only st.ug.edu.gh student accounts can join.' : authError);

  db.auth.onAuthStateChange((event, session) => {
    // Run outside the callback so Supabase calls inside it cannot lock up.
    setTimeout(async () => {
      if (event === 'PASSWORD_RECOVERY') {
        overlay.innerHTML = popup(html`<h2 class="text-[22px]">Choose a new password</h2><form class="flex flex-col gap-3" data-form="password">
          <input type="password" name="password" class="field" required minlength="8" autocomplete="new-password" aria-label="New password"><button class="btn btn-primary">Save password</button></form>`, 'New password');
      }
      if ((session?.user?.id ?? null) === (state.user?.id ?? null)) return;
      await setSession(session);
      render();
    });
  });
})();
