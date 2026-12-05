import { useAdmin } from './AdminApp.jsx';
import { send } from '../../lib/api.js';
import { toast } from '../../lib/toast.jsx';

/** The open / closed switch for one week. */
export default function EnableSwitch({ week }) {
  const { content, setContent } = useAdmin();
  const enabled = content.weeks[week].enabled;

  async function toggle(e) {
    const next = e.target.checked;
    try {
      await send('PATCH', `/api/admin/weeks/${week}/enabled`, { enabled: next });
      setContent((c) => ({ ...c, weeks: { ...c.weeks, [week]: { ...c.weeks[week], enabled: next } } }));
      toast(`Week ${week} is now ${next ? 'open' : 'closed'}.`);
    } catch (err) {
      toast(err.message, true);
    }
  }

  return (
    <label className="switch">
      <input type="checkbox" checked={enabled} onChange={toggle} />
      <span className="track" />
      <span className={enabled ? 'state-on' : 'state-off'}>{enabled ? 'Open for everyone' : 'Closed (grey)'}</span>
    </label>
  );
}
