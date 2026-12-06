/* Talking to the server. */

let onUnauthorized = null;
/** The admin area registers a callback so an expired sign-in shows the login screen again. */
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function api(url, opts = {}) {
  const res = await fetch(url, { credentials: 'same-origin', ...opts });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url.startsWith('/api/admin') && !url.endsWith('/login') && onUnauthorized) onUnauthorized();
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong. Is the server running?');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const send = (method, url, body) =>
  api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });

/** Shrinks big phone photos before upload (max 1600px), keeps GIFs as they are. */
async function prepareImage(file) {
  if (file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.86));
  } catch {
    return file;
  }
}

export async function uploadImage(file) {
  const blob = await prepareImage(file);
  const data = await api('/api/admin/upload', {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'image/jpeg' },
    body: blob,
  });
  return data.name;
}

export async function uploadAudio(week, blob) {
  const data = await api(`/api/weeks/${week}/audio`, {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'audio/webm' },
    body: blob,
  });
  return data.name;
}

/** Opens the phone/computer file picker and resolves with the chosen file (or null). */
export function chooseImageFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => resolve(input.files[0] || null);
    input.click();
  });
}
