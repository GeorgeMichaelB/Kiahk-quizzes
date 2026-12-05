import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RoadMap from '../components/RoadMap.jsx';
import { Countdown, SleighFlyover } from '../components/Festive.jsx';
import { Holly } from '../components/Art.jsx';
import { GearIcon } from '../components/Icons.jsx';
import { api } from '../lib/api.js';

export default function Home() {
  const [weeks, setWeeks] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    document.body.className = '';
    // Old links looked like /#/week/2 — send them to the new address.
    const old = window.location.hash.match(/^#\/week\/([1-4])$/);
    if (old) {
      navigate(`/week/${old[1]}`, { replace: true });
      return;
    }
    api('/api/weeks')
      .then(setWeeks)
      .catch(() => setError('Could not load the weeks. Check your internet and refresh.'));
  }, [navigate]);

  return (
    <div className="screen">
      <header className="home-head">
        <div>
          <p className="hello">
            Welcome! · <span lang="ar">أهلاً بيك</span>
          </p>
          <h1 className="xmas-title">
            {'Kiahk Quizzes'.split('').map((ch, i) => <span key={i} className={'c' + (i % 4)}>{ch}</span>)}
          </h1>
          <p className="ar" lang="ar">مسابقات شهر كيهك</p>
        </div>
        <span className="spacer" />
        <Link className="icon-square" to="/admin" title="Admin settings" aria-label="Admin settings">
          <GearIcon />
        </Link>
      </header>
      <Countdown />
      <SleighFlyover />

      <div className="candy-frame">
        <Holly className="holly left" />
        <Holly className="holly right" />
        <RoadMap weeks={weeks} />
      </div>

      <p className="hint">{error || 'Follow the road to the star ✨ Tap this week’s stop'}</p>
      <p className="verse" lang="ar" dir="rtl">
        «رَأَيْنَا نَجْمَهُ فِي الْمَشْرِقِ وَأَتَيْنَا لِنَسْجُدَ لَهُ»
      </p>
    </div>
  );
}
