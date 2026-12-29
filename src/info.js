// Footer pages: About, Contact, Upload guidelines and Privacy. Only fixed text here.
import { html } from './core.js';

const EMAIL = 'nelsonbenhin5890@gmail.com';
const mail = html`<a class="underline break-all" href="mailto:${EMAIL}">${EMAIL}</a>`;
const phone = html`<a class="underline whitespace-nowrap" href="tel:+233201780630">+233 20 178 0630</a>`;

const page = (title, lead, ...parts) => () => html`<article class="wrap flex flex-col py-6 md:py-10">
  <div class="flex w-full max-w-[760px] flex-col gap-4">
    <h1 class="h1">${title}</h1><p class="meta">Last updated 29 December 2026</p><p class="sub">${lead}</p>${parts}
  </div></article>`;
const h = (t) => html`<h2 class="mt-4 text-[22px]">${t}</h2>`;
const p = (t) => html`<p class="text-xs leading-relaxed">${t}</p>`;
const ul = (...items) => html`<ul class="flex list-disc flex-col gap-2 pl-5 text-xs leading-relaxed">${items.map((i) => html`<li>${i}</li>`)}</ul>`;
const ol = (...items) => html`<ol class="flex list-decimal flex-col gap-2 pl-5 text-xs leading-relaxed">${items.map((i) => html`<li>${i}</li>`)}</ol>`;
const table = (head, rows) => html`<div class="overflow-x-auto"><table class="w-full border-collapse text-left text-xs leading-relaxed">
  <thead><tr>${head.map((c) => html`<th class="border border-line bg-subtle p-2 align-top">${c}</th>`)}</tr></thead>
  <tbody>${rows.map((r) => html`<tr>${r.map((c) => html`<td class="border border-line p-2 align-top">${c}</td>`)}</tr>`)}</tbody></table></div>`;
const b = (t) => html`<strong>${t}</strong>`;

const about = page('About SlideMan',
  'SlideMan is a free library where University of Ghana students share lecture slides and study material, organised by course.',
  h('Why it exists'),
  p('Too often, the only material a student has is the lecturer’s slides, and even those can be hard to find when you need them. SlideMan keeps them in one place, so you spend less time asking around and more time studying.'),
  h('How it works'),
  ol('Sign in with your University of Ghana student email.', 'Search by course code or title.', 'Preview, download or save what you need.', 'Upload what you are allowed to share, so the next student finds it.'),
  p('Visitors can browse titles. You need an account to download.'),
  h('Looking after the library'),
  p(html`Every upload should follow the <a href="/guidelines" class="underline">Upload Guidelines</a>. If something is wrong or should not be there, report it.`),
  h('Independence'),
  p('SlideMan is an independent student-focused project. It is not owned, run or endorsed by the University of Ghana.'));

const contact = page('Contact SlideMan',
  'Questions, problems or a file that should come down? Get in touch.',
  ul(html`${b('Email:')} ${mail}`, html`${b('Phone:')} ${phone}`),
  h('What to include'),
  table(['If you want to', 'Tell us'], [
    ['Report a file', 'The file title, course code and what is wrong'],
    ['Claim copyright', 'The file title, your link to the work and what you want done'],
    ['Delete your account', html`Email from your account address with the subject ${b('Delete my account')}`],
    ['Ask about your data', 'Your account email and your question'],
    ['Report a fault', 'What you did, what happened and a screenshot if you can']]),
  p('Never send us your password.'));

const guidelines = page('Upload Guidelines',
  'Share only study material you are allowed to share, and keep other people’s personal details out of it. By uploading to SlideMan you agree to these rules.',
  h('What you can upload'),
  ul('Your own notes, summaries and study guides.', 'Lecture slides and handouts that your lecturer or department allows students to share.', 'Past questions that have been released and may be shared.', 'Files in PDF, PNG, DOCX, PPTX or XLSX format, up to 50 MB each.'),
  h('What you must not upload'),
  ul('Material your lecturer has asked students not to share.', 'Current, leaked or unreleased exams, quizzes or answer keys.', 'Another student’s assignment, project or thesis without their permission.', 'Scanned textbooks or paid material you have no right to copy.', 'Files showing personal details such as student ID numbers, phone numbers, grades or class lists.', 'Anything abusive, hateful, sexual, misleading or harmful, including files with viruses.'),
  h('Label your file properly'),
  p('Use the correct course code, title, type and level. Say in the description if the material is your own notes or from an older year.'),
  h('Ownership'),
  p('You keep any rights you have in your own work. When you upload, you allow SlideMan to store, preview and deliver the file to its members until it is removed. You confirm that you have the right to share it, and you are responsible for that. Copyright in lecture material may belong to the lecturer or the University, under Ghana’s Copyright Act, 2005 (Act 690).'),
  h('Downloading'),
  p('Use downloaded files for your own study. Do not sell them or post them elsewhere. Follow the University of Ghana’s rules on academic honesty.'),
  h('Reporting and removal'),
  ul(html`Members can press ${b('Report')} on any file and give a reason.`, html`Lecturers, authors and others without an account can email ${mail} with the file title, course code and reason.`, 'We aim to review each report within 3 days. We may hide or remove the file while we check.'),
  h('If rules are broken'),
  p('We may remove files, and suspend or delete the accounts of people who break these rules. Serious cases may be referred to the University or other authorities.'));

const privacy = page('Privacy Policy',
  'SlideMan collects only what it needs to let University of Ghana students share and download lecture material. We do not sell your data, show ads or use tracking cookies. This policy is made under Ghana’s Data Protection Act, 2012 (Act 843).',
  h('1. Who is responsible'),
  p('The data controller is Nelson Benhin, who runs SlideMan.'),
  ul('Address: R265 West End University Road, GS-0624-1540', html`Email: ${mail}`, html`Phone: ${phone}`),
  h('2. What we collect'),
  table(['Data', 'When we collect it', 'Required?'], [
    ['Name and email address', 'When you sign up or sign in', 'Yes'],
    ['Google account details shared at sign-in, which may include your profile picture link', 'When you use Google sign-in', 'Yes, for Google sign-in'],
    ['Password, stored only in scrambled (hashed) form', 'When you sign up with email', 'Yes, for email sign-up'],
    ['Files you upload, with course code, title, type, level and description', 'When you upload', 'Only if you upload'],
    ['Files you save and files you download', 'When you save or download', 'Recorded automatically'],
    ['Reports you make, with your reason', 'When you report a file', 'Only if you report'],
    ['Technical data such as IP address, browser type and time of visit', 'When you use the site', 'Recorded automatically']]),
  p('If you do not give the required details, you cannot have an account. Without an account you can browse file titles but cannot download or upload.'),
  h('3. Why we use it'),
  ul('To create your account and confirm you are a University of Ghana student.', 'To store, show and deliver the files students share.', 'To show your saved files and count each download once.', 'To handle reports, remove unsuitable files and stop misuse.', 'To keep the service secure and fix faults.', 'To answer your messages and meet legal duties.'),
  p('We rely on your consent, on the need to provide the service you asked for, and on our legal duties. We do not make decisions about you by automated means alone, apart from checking that your email address is allowed to join.'),
  h('4. Who can see it'),
  ul('Anyone visiting the site can see file titles, course details and the uploader’s name.', 'Signed-in members can preview and download files.', 'The person running SlideMan can see account records, uploads and reports.', 'Service providers process data for us: Supabase (database, sign-in and file storage), Cloudflare (website hosting) and Google (sign-in).', 'Authorities receive data only where the law requires it.'),
  p('We never sell or rent your data.'),
  h('5. Where your data is kept'),
  p('Our database and files are stored with Supabase in London, United Kingdom. Cloudflare and Google may process data in other countries through their worldwide networks. By using SlideMan you agree to this transfer.'),
  h('6. How long we keep it'),
  table(['Data', 'Kept for'], [
    ['Account details', 'Until you delete your account'],
    ['Uploaded files', 'Until you or we remove them, or your account is deleted'],
    ['Saves and download records', 'Until the file or your account is deleted'],
    ['Reports', 'Up to 12 months, or less if the file or your account is deleted'],
    ['Technical logs and provider backups', 'As long as each provider’s own schedule keeps them'],
    ['Account deletion requests', '12 months, as proof that we acted']]),
  p('If an account is not used for 24 months, we may email you and then delete it. We keep data longer only where the law requires it or a dispute is open.'),
  h('7. Deleting your account'),
  p('You can ask us to delete your account at any time, free of charge.'),
  ol(html`Email ${mail} from the address on your account, with the subject ${b('Delete my account')}. If you cannot use that email, call ${phone}.`, 'We may ask a question to confirm the account is yours.', 'We acknowledge your request within 5 days.', 'We complete the deletion within 30 days and tell you when it is done.'),
  p('Deletion removes your sign-in account, name, email, uploaded files and their previews, saved list, download records and reports. It cannot be undone. Copies that other students downloaded before the deletion are outside our control.'),
  p('You can also ask us to delete a single file and keep your account.'),
  h('8. How we dispose of data'),
  p('When data is no longer needed, we destroy it so that it cannot reasonably be rebuilt.'),
  ul(html`${b('Database records')} are permanently deleted. Records linked to a deleted account or file are deleted with it.`, html`${b('Stored files and previews')} are permanently deleted from file storage, as a separate step we check.`, html`${b('Sign-in accounts')} are removed from the authentication system.`, html`${b('Emails and notes')} about a request are deleted when their retention period ends.`, html`${b('Logs and backups')} held by providers expire and are overwritten on their schedules. We do not restore deleted data from them for use.`, html`${b('Devices')} holding any copy of user data are securely wiped before they are sold, given away or thrown out.`),
  h('9. How we protect it'),
  ul('Connections to the site are encrypted (HTTPS).', 'Files are kept in private storage, and download links expire after 60 seconds.', 'Database rules stop members from changing each other’s files or records.', 'Only students with a University of Ghana student email, and approved administrators, can join.'),
  p('No system is perfectly secure. If your data is accessed or taken without permission, we will tell you and the Data Protection Commission as soon as reasonably practicable.'),
  h('10. Your rights'),
  p('Under Act 843 you may:'),
  ul('ask what data we hold about you and get a copy;', 'ask us to correct data that is wrong, incomplete or out of date;', 'ask us to delete data we should no longer hold;', 'object to our use of your data, or withdraw your consent;', 'ask us in writing to stop use that causes you unwarranted damage or distress;', html`complain to the <a class="underline" href="https://dpc.gov.gh" target="_blank" rel="noopener">Data Protection Commission</a>.`),
  p('We answer requests within 40 days, and within 21 days for a written notice to stop damaging use. Withdrawing consent may mean we have to close your account.'),
  h('11. Children'),
  p('If you are under 18, use SlideMan only with the permission of a parent or guardian. A parent or guardian may ask us to delete the child’s account.'),
  h('12. Cookies and browser storage'),
  p('SlideMan uses your browser’s storage only to keep you signed in. We use no advertising or analytics cookies. Google may set its own cookies when you sign in with Google.'),
  h('13. Marketing'),
  p('We will not send you direct marketing unless you first agree in writing.'),
  h('14. Changes'),
  p('We will post any change on this page with a new date. If a change is significant, we will tell you by email or on the site.'));

export const routes = { '/about': about, '/contact': contact, '/guidelines': guidelines, '/privacy': privacy };
