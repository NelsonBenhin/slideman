import { html, icon, state, size, ago, num, plural } from './core.js';
import { grid, matCard, courseCards, courseCount, message, searchBar } from './ui.js';

const none = () => message('search', 'No files yet', 'Be the first to share one.', 'Upload a file', '/upload');
const section = (title, body, sub, id) => html`<section class="reveal flex scroll-mt-6 flex-col gap-4" data-reveal id="${id}">
  <h2 class="h2">${title}</h2>${sub && html`<p class="sub">${sub}</p>`}${body}</section>`;
const content = (body, gap = 'gap-5 md:gap-8') => html`<div class="wrap flex flex-col py-6 md:py-10 ${gap}">${body}</div>`;

export function landing() {
  const { materials: m, courses } = state;
  const downloads = m.reduce((n, x) => n + x.downloads, 0);
  const top = [...courses].sort((a, b) => courseCount(b.code) - courseCount(a.code)).slice(0, 6);
  return content(html`
    <div class="flex flex-col gap-6 md:flex-row md:items-center md:gap-12">
      <div class="flex flex-col gap-4 md:w-[680px] md:gap-6">
        <p class="over text-brand">PAST SLIDES · NOTES · PAST QUESTIONS</p>
        <h1 class="text-[34px] md:text-[52px]">Every slide, note and past question. Shared by students like you.</h1>
        <p class="text-muted">Missed a point in class? Find extra slides and notes from your coursemates, and share your own.</p>
        ${searchBar('Search course code or topic')}
        <div class="flex gap-6 md:gap-12">${[[m.length, 'files shared'], [courses.length, 'courses'], [downloads, 'downloads']].map(([n, l]) => html`
          <div><p class="font-stat text-[44px] leading-none">${num(n)}</p><p class="meta">${l}</p></div>`)}</div>
      </div>
      <div class="flex flex-1 justify-center rounded-2xl bg-tint p-5 md:p-12">
        <div class="w-full max-w-[340px] rounded-xl bg-white motion-safe:animate-float">${m[0] ? matCard(m[0]) : html`
          <div class="card flex flex-col items-center gap-3 p-8 text-center">${icon('upload', 40)}<h3 class="text-[17px]">The first upload goes here</h3><a href="/upload" class="btn btn-primary">Upload a file</a></div>`}</div>
      </div>
    </div>
    ${section('Browse by course', courseCards(top))}
    ${section('Recently shared', m.length ? grid(m.slice(0, 6)) : none(), 'Fresh uploads from students this week.')}
    ${section('Three calm steps.', html`<div class="grid gap-4 md:grid-cols-3 md:gap-6">${[
      ['1. Find your course', 'Search by course code or topic.'],
      ['2. Check before you download', 'Preview the file and see who shared it.'],
      ['3. Share what you have', 'Upload your slides and help the next student.']].map(([h, t]) => html`
      <div class="rounded-xl bg-subtle p-4"><h3 class="text-[17px]">${h}</h3><p class="sub mt-2">${t}</p></div>`)}</div>`, null, 'how')}
    <div class="reveal flex flex-col items-start gap-5 rounded-2xl bg-brand p-6 text-white md:flex-row md:items-center md:p-12" data-reveal>
      <div class="flex-1"><h2 class="h2">Have slides worth sharing?</h2><p class="mt-2 text-xs">Upload them in minutes and help your coursemates.</p></div>
      <a href="/upload" class="btn btn-secondary">Upload a file</a></div>`, 'gap-10 md:gap-[72px]');
}

const TYPES = ['All files', 'Slides', 'Past questions', 'Notes', 'Diagrams'];
export function explore(params, filtersOpen) {
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const type = params.get('type') ?? '';
  const [cs, fs, ls] = ['course', 'file', 'level'].map((k) => params.getAll(k));
  const sort = params.get('sort') ?? 'new';
  let list = state.materials.filter((m) =>
    (!q || `${m.course_code} ${m.title} ${m.description}`.toLowerCase().includes(q)) &&
    (!type || m.type === type) && (!cs.length || cs.includes(m.course_code)) &&
    (!fs.length || fs.includes(m.file_ext)) && (!ls.length || ls.includes(String(m.level))));
  if (sort === 'top') list = [...list].sort((a, b) => b.downloads - a.downloads);
  const pages = Math.max(1, Math.ceil(list.length / 6));
  const page = Math.min(pages, Math.max(1, Number(params.get('page')) || 1));
  const top = [...state.courses].sort((a, b) => courseCount(b.code) - courseCount(a.code)).map((c) => c.code);
  const courseOptions = [...new Set([...cs, ...top.slice(0, 5)])];
  const group = (title, name, options, on) => html`<fieldset class="flex flex-col gap-3"><legend class="over mb-3 text-muted">${title}</legend>
    ${options.map(([v, label]) => html`<label class="flex items-center gap-2 text-xs"><input type="checkbox" class="box" data-filter="${name}" value="${v}" ${on.includes(v) ? 'checked' : ''}>${label}</label>`)}</fieldset>`;
  return content(html`
    <h1 class="h1">Explore materials</h1>
    <p class="sub">Search ${plural(state.materials.length, 'file')}: slides, notes and past questions shared by students.</p>
    ${searchBar('Search by course code, topic or file name', params.get('q') ?? '')}
    <div class="flex flex-wrap gap-2">${TYPES.map((t, i) => html`<button class="chip" data-action="type" data-value="${i ? t : ''}" aria-pressed="${type === (i ? t : '')}">${t}</button>`)}</div>
    <div class="flex flex-col gap-6 md:flex-row md:items-start">
      <button class="btn btn-secondary md:hidden" data-action="filters" aria-expanded="${filtersOpen}">Filters</button>
      <aside class="card ${filtersOpen ? 'flex' : 'hidden'} w-full shrink-0 flex-col gap-6 p-6 md:flex md:w-[264px]">
        ${group('COURSE', 'course', courseOptions.map((c) => [c, c]), cs)}
        ${group('FILE TYPE', 'file', ['PDF', 'DOCX', 'PPTX', 'PNG', 'XLSX'].map((x) => [x, x]), fs)}
        ${group('LEVEL', 'level', ['100', '200', '300', '400'].map((x) => [x, `Level ${x}`]), ls)}
      </aside>
      <div class="flex min-w-0 flex-1 flex-col gap-4">${!list.length
        ? message('search', 'No files found', 'Try another course code, or be the first to share one.', 'Upload a file', '/upload')
        : html`<div class="flex justify-between gap-3"><p class="sub">Showing ${(page - 1) * 6 + 1}–${Math.min(page * 6, list.length)} of ${plural(list.length, 'file')}</p>
            <select class="bg-white text-xs font-bold" data-sort aria-label="Sort"><option value="new">Newest first</option><option value="top" ${sort === 'top' ? 'selected' : ''}>Most downloaded</option></select></div>
          ${grid(list.slice((page - 1) * 6, page * 6))}
          ${pages > 1 && html`<div class="flex flex-wrap justify-center gap-2">${Array.from({ length: pages }, (_, i) => html`<button class="chip" data-action="page" data-value="${i + 1}" aria-pressed="${page === i + 1}">${i + 1}</button>`)}
            ${page < pages && html`<button class="chip" data-action="page" data-value="${page + 1}">Next</button>`}</div>`}`}
      </div>
    </div>`);
}

export function courses(params) {
  const q = (params.get('q') ?? '').toLowerCase();
  const list = state.courses.filter((c) => `${c.code} ${c.name}`.toLowerCase().includes(q));
  return content(html`<h1 class="h1">Courses</h1><p class="sub">Pick a course to see everything shared for it.</p>
    ${searchBar('Search by course code or name', params.get('q') ?? '', '/courses')}
    ${list.length ? courseCards(list) : message('search', 'No course found', 'Upload a file with its code and the course will be added.', 'Upload a file', '/upload')}`);
}

export function course(code, params) {
  const c = state.courses.find((x) => x.code === code);
  if (!c) return notFound();
  const type = params.get('type') ?? '';
  const all = state.materials.filter((m) => m.course_code === code);
  const list = all.filter((m) => !type || m.type === type);
  return content(html`<p class="meta">COURSES / ${c.code}</p><h1 class="h1">${c.name}</h1>
    <p class="sub">${c.code} · ${plural(all.length, 'file')}${c.level && ` · Level ${c.level}`}</p>
    <div class="flex flex-wrap gap-2">${TYPES.slice(0, 4).map((t, i) => html`<button class="chip" data-action="type" data-value="${i ? t : ''}" aria-pressed="${type === (i ? t : '')}">${t}</button>`)}</div>
    ${list.length ? grid(list) : none()}`);
}

export function doc(id) {
  const m = state.materials.find((x) => x.id === id);
  if (!m) return notFound();
  const saved = state.saved.has(m.id);
  const unit = m.type === 'Slides' ? 'slide' : 'page';
  const pages = m.page_count ? plural(m.page_count, unit) : '';
  return content(html`
    <p class="meta"><a href="/explore">EXPLORE</a> / <a href="/courses/${encodeURIComponent(m.course_code)}">${m.course_code}</a></p>
    <h1 class="h1">${m.title}</h1>
    <div class="grid gap-6 md:grid-cols-[minmax(0,1fr)_400px] md:grid-rows-[auto_1fr]">
      <div class="flex min-w-0 flex-col gap-4">
        <div id="preview" class="flex min-h-48 flex-col items-center justify-center gap-3 overflow-hidden rounded-xl bg-tint p-4 text-center md:min-h-[320px]">
          ${icon('file', 40)}<p class="meta break-all">${m.title}.${m.file_ext.toLowerCase()}</p>
          <p class="meta">${!m.preview_count ? 'Preview not available for this file' : state.user ? 'Loading preview…' : 'Log in to see the preview'}</p></div>
        <div id="thumbs" class="flex flex-wrap items-center gap-2"></div>
      </div>
      <div class="flex flex-col gap-4 md:row-span-2">
        <div class="card flex flex-col gap-3 p-4 md:p-6">
          <p class="meta">${m.file_ext} · ${size(m.file_size)}${pages && ` · ${pages}`}</p>
          <button class="btn btn-primary group" data-action="download" data-id="${m.id}">${icon('download', 16, 'text-white transition-transform motion-safe:group-hover:translate-y-1')}Download file</button>
          <button class="btn btn-secondary" data-action="save" data-id="${m.id}" aria-pressed="${saved}">${icon(saved ? 'bookmark-on' : 'bookmark', 16, 'text-ink')}${saved ? 'Saved to library' : 'Save to library'}</button>
          <button class="btn btn-ghost" data-action="share">Share</button>
          <p class="over mt-2 border-t border-line pt-4 text-muted">SHARED BY</p>
          <p class="text-xs font-bold">${m.profiles?.full_name}</p>
          <p class="meta">University of Ghana<br>Uploaded ${ago(m.created_at)}</p>
          <p class="text-xs font-bold">${plural(m.downloads, 'download')} · ${plural(m.saves, 'save')}</p>
        </div>
        <div class="rounded-xl bg-tint p-4"><p class="text-xs font-bold">Shared for learning</p>
          <p class="meta mt-2">This upload follows the SlideMan guidelines. <button class="underline" data-action="report" data-id="${m.id}">Report a problem</button> if something looks wrong.</p></div>
      </div>
      <div class="flex flex-col gap-3">
        <h3 class="text-[17px]">About this material</h3>
        <p class="sub whitespace-pre-line break-words">${m.description || 'No description was added.'}</p>
        <h3 class="mt-2 text-[17px]">What is inside</h3>
        ${[pages ? `${pages} (${m.file_ext})` : `One ${m.file_ext} file`, `${m.type} for ${m.course_code}${m.level ? `, Level ${m.level}` : ''}`, `Added on ${new Date(m.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`]
          .map((t) => html`<p class="flex items-center gap-2 text-xs">${icon('check', 16)}${t}</p>`)}
      </div>
    </div>`);
}

const field = (label, name, attrs, value = '', help = '') => html`<div><label class="label" for="${name}">${label}</label>
  <input class="field" id="${name}" name="${name}" value="${value}" ${attrs}>${help && html`<p class="meta mt-2">${help}</p>`}</div>`;
const a = (s) => html(s); // fixed attribute strings only

export function auth(mode) {
  const up = mode === 'signup';
  return content(html`<div class="flex justify-center md:py-6">
    <form class="flex w-full max-w-[480px] flex-col gap-5 rounded-2xl border border-line p-5 md:p-10" data-form="${mode}">
      <h2 class="h2">${up ? 'Create your account' : 'Welcome back'}</h2>
      <p class="sub">${up ? 'Join to download, save and share materials.' : 'Log in to continue.'}</p>
      <button type="button" class="btn btn-secondary" data-action="google">Continue with Google</button>
      <p class="meta text-center">By continuing with Google you accept the <a href="/guidelines" target="_blank" class="underline">upload guidelines</a> and <a href="/privacy" target="_blank" class="underline">privacy policy</a>.</p>
      <p class="meta text-center">or use your email</p>
      ${up && field('Full name', 'name', a`placeholder="Your name" autocomplete="name" required maxlength="80"`)}
      ${field('Email address', 'email', a`type="email" placeholder="you@st.ug.edu.gh" autocomplete="email" required`, '', up && 'Use your University of Ghana student email.')}
      ${field('Password', 'password', up ? a`type="password" placeholder="At least 8 characters" autocomplete="new-password" required minlength="8"` : a`type="password" placeholder="••••••••" autocomplete="current-password" required`)}
      <p class="hidden text-[11px] text-danger" data-error role="alert"></p>
      <label class="flex items-center gap-2 text-xs"><input type="checkbox" class="box" name="tick" ${up ? 'required' : 'checked'}><span>${up ? html`I accept the <a href="/guidelines" target="_blank" class="underline">upload guidelines</a> and <a href="/privacy" target="_blank" class="underline">privacy policy</a>` : 'Keep me logged in'}</span></label>
      <button class="btn btn-primary">${up ? 'Create account' : 'Log in'}</button>
      <a href="${up ? '/login' : '/signup'}" class="btn btn-ghost">${up ? 'I already have an account' : 'Create an account'}</a>
      ${!up && html`<button type="button" class="btn btn-ghost" data-action="forgot">Forgot password?</button>`}
    </form></div>`);
}

export function upload(editing) {
  const m = editing;
  return content(html`<div class="flex justify-center"><form class="flex w-full max-w-[720px] flex-col gap-5" data-form="upload" data-id="${m?.id}">
    <h1 class="h1">${m ? 'Edit your file' : 'Upload a file'}</h1>
    <p class="sub">Share slides, notes or past questions with other students.</p>
    ${!m && html`<div id="drop" class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-brand bg-subtle px-6 py-10 text-center">
      ${icon('upload', 40)}<h3 class="text-[17px] break-all" data-drop-title>Drop your file here</h3>
      <p class="meta" data-drop-help>PDF, DOCX, PPTX, PNG or XLSX · up to 50 MB</p>
      <label for="file" class="btn btn-secondary" data-drop-button tabindex="0">Choose file</label>
      <input type="file" id="file" class="sr-only" accept=".pdf,.docx,.pptx,.png,.xlsx">
      <div class="hidden h-2 w-60 overflow-hidden rounded-full bg-line" data-track role="progressbar" aria-label="Upload progress"><div class="h-full w-0 rounded-full bg-brand transition-[width] duration-300 motion-safe:animate-shimmer" data-bar></div></div>
    </div>`}
    ${field('Title', 'title', a`placeholder="e.g. Week 4 — Trees and heaps" required minlength="3" maxlength="140"`, m?.title)}
    ${field('Course code', 'code', a`placeholder="e.g. DCIT 204" required maxlength="10" list="codes"`, m?.course_code)}
    <datalist id="codes">${state.courses.map((c) => html`<option value="${c.code}">${c.name}</option>`)}</datalist>
    <fieldset><legend class="label">Material type</legend><div class="flex flex-wrap gap-2">${TYPES.slice(1).map((t) => html`
      <button type="button" class="chip" data-action="pick" data-value="${t}" aria-pressed="${(m?.type ?? 'Slides') === t}">${t}</button>`)}</div></fieldset>
    <div><label class="label" for="level">Level</label><select class="field" id="level" name="level"><option value="">Select a level</option>
      ${[100, 200, 300, 400].map((l) => html`<option value="${l}" ${m?.level === l ? 'selected' : ''}>Level ${l}</option>`)}</select></div>
    ${field('Description', 'description', a`placeholder="What does this file cover?" maxlength="1000"`, m?.description)}
    <label class="flex items-center gap-2 text-xs"><input type="checkbox" class="box" required ${m ? 'checked' : ''}>I have the right to share this</label>
    <p class="hidden text-[11px] text-danger" data-error role="alert"></p>
    <div class="flex gap-3"><button class="btn btn-primary">${m ? 'Save changes' : 'Publish file'}</button><a href="${m ? '/profile' : '/'}" class="btn btn-secondary">Cancel</a></div>
  </form></div>`);
}

export const uploaded = (id) => content(html`<div class="mx-auto w-full max-w-[640px] md:py-10">
  ${message('check', 'Your file is live', 'Thank you. Other students can now find and download it.', 'View file', `/m/${id}`, true)}</div>`);

export function profile(saved) {
  const mine = state.materials.filter((m) => m.owner === state.user.id);
  const kept = state.materials.filter((m) => state.saved.has(m.id));
  return content(html`
    <div class="flex flex-wrap items-center gap-4 rounded-xl bg-subtle p-4 md:p-6">
      <span class="rounded-full bg-tint p-4">${icon('user', 32)}</span>
      <div class="min-w-[180px] flex-1"><h2 class="h2">${state.name}</h2><p class="meta">University of Ghana<br>${plural(mine.length, 'upload')} · ${num(kept.length)} saved</p></div>
      <button class="btn btn-ghost" data-action="logout">Log out</button>
    </div>
    <div class="flex gap-2"><a href="/profile" class="chip" aria-pressed="${!saved}">My uploads</a><a href="/profile/saved" class="chip" aria-pressed="${saved}">Saved</a></div>
    ${saved
      ? (kept.length ? grid(kept) : message('bookmark', 'Nothing saved yet', 'Save a file and it will appear here.', 'Explore materials', '/explore'))
      : (mine.length ? html`<div class="flex flex-col gap-2">${mine.map((m) => html`
          <div class="flex items-center gap-4 rounded-lg border border-line p-4">${icon('file')}
            <div class="min-w-0 flex-1"><a href="/m/${m.id}" class="block text-xs font-bold break-words">${m.title}</a><p class="meta">${m.course_code} · ${m.file_ext} · ${size(m.file_size)}</p></div>
            <a href="/upload?edit=${m.id}" class="text-xs font-bold text-brand">Edit</a></div>`)}</div>` : none())}`);
}

export const notFound = () => content(html`<div class="mx-auto w-full max-w-[640px] md:py-10">
  ${message('file', 'Page not found', 'This page or file may have been moved or removed.', 'Back to home', '/')}</div>`);
