import { html, icon, state, size, ago, plural } from './core.js';

export const logo = (cls) => html`<a href="/" aria-label="SlideMan home"><img src="/logo.png" alt="SlideMan" width="436" height="268" class="w-auto ${cls}"></a>`;

export const nav = () => html`
<header class="md:wrap md:pt-6">
  <nav class="flex items-center justify-between border-b border-line bg-white px-5 py-2 md:rounded-xl md:border md:px-8 md:shadow-[0_4px_16px_rgba(18,32,26,.08)]">
    ${logo('h-11 md:h-13')}
    <div class="hidden gap-8 text-xs font-bold md:flex">
      <a href="/explore" class="hover:text-brand">Explore</a><a href="/courses" class="hover:text-brand">Courses</a><a href="/#how" class="hover:text-brand">How it works</a>
    </div>
    <div class="hidden items-center gap-3 md:flex">
      ${!state.user && html`<a href="/login" class="btn btn-ghost">Log in</a>`}
      <a href="/upload" class="btn btn-primary">Upload</a>
      ${state.user && html`<a href="/profile" aria-label="My profile" class="rounded-full bg-tint p-2">${icon('user', 20)}</a>`}
    </div>
    <button class="md:hidden" data-action="menu" aria-label="Open menu">${icon('menu', 24, 'text-ink')}</button>
  </nav>
</header>`;

export const menu = () => html`
<div class="fixed inset-0 z-40 flex flex-col gap-4 overflow-auto bg-white p-5" role="dialog" aria-modal="true" aria-label="Menu">
  <div class="flex items-center justify-between">${logo('h-11')}<button data-action="close" aria-label="Close menu">${icon('close', 24, 'text-ink')}</button></div>
  <a href="/explore" class="font-head text-[22px] font-bold">Explore</a>
  <a href="/courses" class="font-head text-[22px] font-bold">Courses</a>
  <a href="/#how" class="font-head text-[22px] font-bold">How it works</a>
  <a href="/upload" class="btn btn-primary">Upload a file</a>
  ${state.user
    ? html`<a href="/profile" class="btn btn-secondary">My profile</a><button data-action="logout" class="btn btn-ghost">Log out</button>`
    : html`<a href="/login" class="btn btn-secondary">Log in</a><a href="/signup" class="btn btn-ghost">Sign up</a>`}
</div>`;

const col = (title, links) => html`<div class="flex flex-col gap-3"><p class="over text-faint">${title}</p>
  ${links.map(([label, href]) => href ? html`<a href="${href}" class="text-xs hover:underline">${label}</a>` : html`<span class="text-xs">${label}</span>`)}</div>`;

export const footer = () => html`
<footer class="md:wrap md:py-6">
  <div class="flex flex-col gap-8 bg-ink px-5 py-8 text-white md:flex-row md:gap-20 md:rounded-2xl md:p-12">
    <div class="flex-1"><p class="font-head text-[22px] font-bold">SlideMan</p>
      <p class="mt-3 max-w-[300px] text-xs text-line">Course materials, shared by students, for students.</p>
      <p class="mt-3 text-[11px] text-faint">© 2026 SlideMan</p></div>
    ${col('EXPLORE', [['Browse courses', '/courses'], ['Recent uploads', '/explore'], ['Upload a slide', '/upload']])}
    ${col('SUPPORT', [['How it works', '/#how'], ['Upload guidelines', '/guidelines'], ['Report a file', '/explore']])}
    ${col('ABOUT', [['About SlideMan', '/about'], ['Contact', '/contact'], ['Privacy', '/privacy']])}
  </div>
</footer>`;

export const matCard = (m) => html`
<article class="card lift group relative flex h-full flex-col overflow-hidden">
  <div class="flex h-36 items-center justify-center gap-2 bg-tint">
    <span class="transition-transform duration-300 motion-safe:group-hover:scale-125">${icon('file', 28)}</span>
    <span class="meta">${m.file_ext} · ${size(m.file_size)}</span>
  </div>
  <div class="flex flex-1 flex-col gap-2 p-4">
    <p class="over text-brand">${m.course_code}</p>
    <h3 class="text-[17px] group-hover:text-brand"><a href="/m/${m.id}" class="after:absolute after:inset-0">${m.title}</a></h3>
    <p class="meta">${m.profiles?.full_name} · ${ago(m.created_at)}</p>
    <div class="mt-auto flex items-center justify-between">
      <span class="meta">${plural(m.downloads, 'download')}</span>
      <button class="relative z-10 p-1" data-action="save" data-id="${m.id}" aria-pressed="${state.saved.has(m.id)}" aria-label="Save to library">${icon(state.saved.has(m.id) ? 'bookmark-on' : 'bookmark', 16, 'text-muted')}</button>
    </div>
  </div>
</article>`;

export const grid = (list) => html`<div class="grid gap-4 md:grid-cols-3">${list.map(matCard)}</div>`;

export const courseCount = (code) => state.materials.filter((m) => m.course_code === code).length;
export const courseCards = (list) => html`<div class="grid gap-2 md:grid-cols-3 md:gap-4">${list.map((c) => html`
  <a href="/courses/${encodeURIComponent(c.code)}" class="card lift block p-4">
    <p class="over text-brand">${c.code}</p><h3 class="mt-2 text-[17px]">${c.name}</h3><p class="meta mt-2">${plural(courseCount(c.code), 'file')}</p></a>`)}</div>`;

export const message = (ic, title, text, cta, href, pop = false) => html`
<div class="flex flex-col items-center gap-4 rounded-xl bg-subtle px-6 py-12 text-center ${pop ? 'motion-safe:animate-pop' : ''}">
  ${icon(ic, 40)}<h2 class="text-[22px]">${title}</h2><p class="sub">${text}</p>
  <a href="${href}" class="btn btn-primary">${cta}</a></div>`;

export const searchBar = (placeholder, value = '', action = '/explore') => html`
<form class="flex items-center gap-2 rounded-xl border border-line bg-subtle p-2" data-form="search" data-to="${action}" role="search">
  <span class="pl-1">${icon('search', 20, 'text-muted')}</span>
  <input name="q" class="field min-w-0 flex-1" placeholder="${placeholder}" value="${value}" aria-label="Search">
  <button class="btn btn-primary">Search</button></form>`;

export const popup = (body, label) => html`
<div class="fixed inset-0 z-50 grid place-items-center overflow-auto bg-ink/55 p-5" data-action="backdrop" role="dialog" aria-modal="true" aria-label="${label}">
  <div class="flex w-full max-w-[400px] flex-col gap-4 rounded-2xl border border-line bg-white p-6 text-center shadow-2xl motion-safe:animate-pop">${body}</div></div>`;

export const gate = () => popup(html`
  <span class="mx-auto">${icon('lock', 32)}</span>
  <h2 class="text-[22px]">Create an account to download</h2>
  <p class="sub">It is free. Use your st.ug.edu.gh email.</p>
  <a href="/signup" class="btn btn-primary">Sign up</a><a href="/login" class="btn btn-secondary">Log in</a>
  <button class="btn btn-ghost" data-action="close">Not now</button>`, 'Log in to continue');
