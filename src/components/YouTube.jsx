/* A light YouTube player: shows the thumbnail with a big play button, and only loads
   YouTube's player (privacy-enhanced, no-cookie) when a kid taps it. */
import { useState } from 'react';

export default function YouTube({ id, start = 0, title = 'Video' }) {
  const [playing, setPlaying] = useState(false);
  const params = new URLSearchParams({ autoplay: '1', rel: '0', modestbranding: '1', playsinline: '1' });
  if (start) params.set('start', String(start));

  return (
    <div className="yt">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" className="yt-cover" onClick={() => setPlaying(true)} aria-label={'Play video: ' + title}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="yt-play" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
          </span>
          <span className="yt-label">▶ Watch · شاهد</span>
        </button>
      )}
    </div>
  );
}
