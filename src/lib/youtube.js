/* Turn a pasted YouTube link (watch, youtu.be, shorts, embed, live) into { id, start }. */
const ID = /^[A-Za-z0-9_-]{11}$/;

function seconds(t) {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m ? (Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0)) : 0;
}

export function parseYouTube(input) {
  const text = String(input || '').trim();
  if (ID.test(text)) return { id: text, start: 0 };
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let id = '';
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
    else {
      const m = /^\/(?:shorts|embed|live|v)\/([^/?#]+)/.exec(url.pathname);
      if (m) id = m[1];
    }
  }
  if (!ID.test(id)) return null;
  return { id, start: seconds(url.searchParams.get('t') || url.searchParams.get('start')) };
}

export const youTubeLink = (id, start) => `https://www.youtube.com/watch?v=${id}${start ? '&t=' + start + 's' : ''}`;
