import { db, state, SUPABASE_URL, SUPABASE_KEY } from './core.js';

const TYPES = {
  pdf: 'application/pdf',
  png: 'image/png',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

function details(form) {
  const code = form.code.value.trim().toUpperCase().replace(/^([A-Z]+)\s*(\d+)$/, '$1 $2');
  if (!/^[A-Z]{3,5} [0-9]{3}$/.test(code)) throw new Error('Write the course code like DCIT 204.');
  const title = form.elements.title.value.trim();
  if (title.length < 3) throw new Error('Give your file a longer title.');
  return {
    course_code: code,
    title,
    type: form.querySelector('.chip[aria-pressed="true"]').dataset.value,
    level: Number(form.level.value) || null,
    description: form.description.value.trim(),
  };
}

const LIMIT = 'You have added a lot in a short time. Please try again later.';

async function addCourse(code, level) {
  if (state.courses.some((c) => c.code === code)) return;
  const { error } = await db.from('courses').insert({ code, name: code, level: level && level <= 400 ? level : null });
  if (error && error.code !== '23505') throw new Error(error.message === 'rate_limit' ? LIMIT : 'Only verified UG students can upload.');
}

export async function saveEdit(form) {
  const data = details(form);
  await addCourse(data.course_code, data.level);
  const { error } = await db.from('materials').update(data).eq('id', form.dataset.id);
  if (error) throw new Error('Your changes were not saved. Try again.');
  return form.dataset.id;
}

// fetch() cannot report upload progress, so this uses XMLHttpRequest.
function send(path, file, type, token, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${SUPABASE_URL}/storage/v1/object/materials/${path}`);
    x.setRequestHeader('authorization', `Bearer ${token}`);
    x.setRequestHeader('apikey', SUPABASE_KEY);
    x.setRequestHeader('content-type', type);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status < 300 ? resolve() : reject(new Error('The upload was refused. Check the file and try again.')));
    x.onerror = () => reject(new Error('The upload stopped. Check your connection and try again.'));
    x.send(file);
  });
}

const toJpeg = (canvas) => new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.75));

// Small pictures of the first pages, made in the browser.
async function makePreviews(file, ext) {
  try {
    if (ext === 'png') {
      const img = await createImageBitmap(file);
      const k = Math.min(1, 900 / img.width);
      const c = Object.assign(document.createElement('canvas'), { width: img.width * k, height: img.height * k });
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      return { pages: 1, images: [await toJpeg(c)] };
    }
    if (ext !== 'pdf') return { pages: null, images: [] };
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    const task = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
    const pdf = await task.promise;
    const images = [];
    for (let i = 1; i <= Math.min(4, pdf.numPages); i++) {
      const page = await pdf.getPage(i);
      const view = page.getViewport({ scale: 900 / page.getViewport({ scale: 1 }).width });
      const canvas = Object.assign(document.createElement('canvas'), { width: view.width, height: Math.min(view.height, 2000) });
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: view }).promise;
      images.push(await toJpeg(canvas));
    }
    const pages = pdf.numPages;
    await task.destroy();
    return { pages, images };
  } catch {
    return { pages: null, images: [] }; // a preview is a bonus; the upload still goes ahead
  }
}

export async function uploadFile(form) {
  const file = document.getElementById('file').files[0];
  if (!file) throw new Error('Choose a file first.');
  const ext = file.name.split('.').pop().toLowerCase();
  if (!TYPES[ext]) throw new Error('Use a PDF, DOCX, PPTX, PNG or XLSX file.');
  if (!file.size || file.size > 52428800) throw new Error('The file must be 50 MB or smaller.');
  const data = details(form);
  await addCourse(data.course_code, data.level);

  const title = document.querySelector('[data-drop-title]');
  const track = document.querySelector('[data-track]');
  const bar = document.querySelector('[data-bar]');
  document.querySelector('[data-drop-button]').classList.add('hidden');
  track.classList.remove('hidden');
  title.textContent = 'Uploading… 0%';

  const base = `${state.user.id}/${crypto.randomUUID()}`;
  const path = `${base}.${ext}`;
  const done = [];
  try {
    const { data: auth } = await db.auth.getSession();
    await send(path, file, TYPES[ext], auth.session.access_token, (p) => { title.textContent = `Uploading… ${p}%`; bar.style.width = `${p}%`; });
    done.push(['materials', path]);
    title.textContent = 'Finishing…';

    const { pages, images } = await makePreviews(file, ext);
    let count = 0;
    for (const image of images) {
      const name = `${base}-${count + 1}.jpg`;
      const { error } = await db.storage.from('previews').upload(name, image, { contentType: 'image/jpeg' });
      if (error) break;
      done.push(['previews', name]);
      count++;
    }
    const { data: row, error } = await db.from('materials')
      .insert({ ...data, file_path: path, file_ext: ext.toUpperCase(), file_size: file.size, page_count: pages, preview_count: count })
      .select('id').single();
    if (error) throw new Error(error.message === 'rate_limit' ? LIMIT : 'The file was not published. Try again.');
    return row.id;
  } catch (e) {
    for (const [bucket, name] of done) await db.storage.from(bucket).remove([name]);
    title.textContent = file.name;
    track.classList.add('hidden');
    document.querySelector('[data-drop-button]').classList.remove('hidden');
    throw e;
  }
}
