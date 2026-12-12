/* Google-Forms-like quiz builder for one week. Everything saves automatically. */
import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAdmin } from './AdminApp.jsx';
import EnableSwitch from './EnableSwitch.jsx';
import { ClassEditor } from './ClassesTab.jsx';
import { missingAnswer } from './WeeksTab.jsx';
import { send, uploadImage, chooseImageFile } from '../../lib/api.js';
import { toast } from '../../lib/toast.jsx';
import { parseYouTube } from '../../lib/youtube.js';
import YouTube from '../../components/YouTube.jsx';
import { RichTextEditor, BOX_STYLES, isEmptyRich } from '../../components/RichText.jsx';

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
const newQuestion = (type) =>
  type === 'tf'
    ? { id: newId(), type: 'tf', text: '', image: '', correct: null, points: 1, required: true }
    : type === 'audio'
      ? { id: newId(), type: 'audio', text: '', image: '', maxSeconds: 60, points: 1, required: true }
      : { id: newId(), type: 'mcq', text: '', image: '', options: ['', ''], correct: null, points: 1, required: true };

async function pickAndUpload() {
  const file = await chooseImageFile();
  if (!file) return null;
  toast('Uploading picture…');
  try {
    const name = await uploadImage(file);
    toast('Picture added ✓');
    return name;
  } catch (err) {
    toast(err.message, true);
    return null;
  }
}

/** A textarea that grows with its text. */
function AutoTextarea({ className = 'b-input', ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }, [props.value]);
  return <textarea ref={ref} rows={1} dir="auto" className={className} {...props} />;
}

function ImageBox({ name, onRemove }) {
  return (
    <div className="img-box">
      <img src={'/uploads/' + name} alt="" />
      <button type="button" className="icon-btn del" title="Remove picture" aria-label="Remove picture" onClick={onRemove}>✕</button>
    </div>
  );
}

export default function Builder() {
  const n = Number(useParams().week);
  const { content, setContent } = useAdmin();
  const [week, setWeek] = useState(() => structuredClone(content.weeks[n]));
  const [current, setCurrent] = useState(() => content.weeks[n].sections.length - 1);
  const [saveState, setSaveState] = useState({ text: 'All changes saved ✓', err: false });
  const [focusId, setFocusId] = useState(null);

  const weekRef = useRef(week);
  const lastSaved = useRef(JSON.stringify(content.weeks[n]));
  const saving = useRef(false);
  const timer = useRef(null);

  useEffect(() => {
    document.body.className = 'week-' + n;
  }, [n]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (saving.current) {
      timer.current = setTimeout(flush, 300);
      return;
    }
    const snapshot = JSON.stringify(weekRef.current);
    if (snapshot === lastSaved.current) return setSaveState({ text: 'All changes saved ✓', err: false });
    saving.current = true;
    try {
      const saved = await send('PUT', `/api/admin/weeks/${n}`, weekRef.current);
      lastSaved.current = snapshot;
      // Low priority, so a save finishing while someone types never holds the typing up.
      startTransition(() => {
        setContent((c) => ({ ...c, weeks: { ...c.weeks, [n]: { ...saved, enabled: c.weeks[n].enabled } } }));
        if (JSON.stringify(weekRef.current) === snapshot) setSaveState({ text: 'All changes saved ✓', err: false });
      });
    } catch (err) {
      setSaveState({ text: 'Not saved: ' + err.message + ' — retrying…', err: true });
      timer.current = setTimeout(flush, 4000);
    } finally {
      saving.current = false;
    }
  }, [n, setContent]);

  // Warn before closing the tab with unsaved changes; save right away when leaving the builder.
  useEffect(() => {
    const warn = (e) => {
      if (JSON.stringify(weekRef.current) !== lastSaved.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      flush();
    };
  }, [flush]);

  // Scroll to (and focus) a newly added item.
  useEffect(() => {
    if (!focusId) return;
    const el = document.getElementById('b-' + focusId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.querySelector('[contenteditable], textarea, input')?.focus({ preventScroll: true });
    }
    setFocusId(null);
  }, [focusId]);

  /** Change the quiz: fn receives a copy it may modify. */
  // Autosave 0.7 s after the last change. The "Saving…" status is set here, together with the change,
  // not in an effect afterwards: a follow-up update after every keystroke made very fast typing trip
  // React's endless-update check (error #185).
  const edit = useCallback((fn) => {
    setWeek((w) => {
      const copy = structuredClone(w);
      fn(copy);
      weekRef.current = copy;
      return copy;
    });
    setSaveState((s) => (s.text === 'Saving…' && !s.err ? s : { text: 'Saving…', err: false }));
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 700);
  }, [flush]);

  const sec = Math.min(current, week.sections.length - 1);

  function addItem(item) {
    edit((w) => w.sections[sec].items.push(item));
    setFocusId(item.id);
  }

  function moveItem(si, ii, dir) {
    edit((w) => {
      const items = w.sections[si].items;
      const [it] = items.splice(ii, 1);
      if (dir < 0 && ii === 0) w.sections[si - 1].items.push(it);
      else if (dir > 0 && ii === items.length) w.sections[si + 1].items.unshift(it);
      else items.splice(ii + dir, 0, it);
    });
  }

  return (
    <div className="admin-page">
      <div className="builder-bar">
        <Link className="back-link" to="/admin" onClick={() => flush()}>‹ Weeks</Link>
        <b>Week {n}</b>
        <span className={'save-state' + (saveState.err ? ' err' : '')}>{saveState.text}</span>
        <span className="spacer" />
        <EnableSwitch week={n} />
        <a className="back-link" href={`/week/${n}`} target="_blank" rel="noreferrer">👁 Preview</a>
      </div>

      <div className="card head b-card">
        <input className="b-title" placeholder="Quiz title" dir="auto" value={week.title}
          onChange={(e) => { const v = e.target.value; edit((w) => { w.title = v; }); }} />
        <AutoTextarea placeholder="Description (optional) — instructions, a verse…" value={week.description}
          onChange={(e) => { const v = e.target.value; edit((w) => { w.description = v; }); }} />
      </div>

      <div className="card b-card">
        <span className="section-tag">Info section · shown first</span>
        <p className="desc">Every student must fill these two fields before starting. Class names are shared by all four weeks.</p>
        <label className="field">Name <span className="req">*</span></label>
        <input className="input preview-field" placeholder="Student writes their name here" tabIndex={-1} aria-hidden="true" readOnly />
        <label className="field">Class <span className="req">*</span> <span className="desc">— the choices:</span></label>
        <ClassEditor />
      </div>

      {week.sections.map((section, si) => (
        <SectionEditor
          key={section.id}
          section={section}
          si={si}
          total={week.sections.length}
          edit={edit}
          moveItem={moveItem}
          onActivate={() => setCurrent(si)}
          onDelete={() => setCurrent((c) => Math.max(0, Math.min(c, week.sections.length - 2)))}
        />
      ))}

      <div className="fab" role="toolbar" aria-label="Add to quiz">
        <button type="button" title="Add multiple choice question" onClick={() => addItem(newQuestion('mcq'))}><span>◉</span>MCQ</button>
        <button type="button" title="Add true / false question" onClick={() => addItem(newQuestion('tf'))}><span>✓✗</span>T / F</button>
        <button type="button" title="Add record audio question" onClick={() => addItem(newQuestion('audio'))}><span>🎤</span>Audio</button>
        <button type="button" title="Add text (bold, colours, lists…)" onClick={() => addItem({ id: newId(), type: 'text', html: '', style: 'plain' })}><span>¶</span>Text</button>
        <button type="button" title="Add picture" onClick={async () => {
          const name = await pickAndUpload();
          if (name) addItem({ id: newId(), type: 'image', image: name, caption: '' });
        }}><span>🖼</span>Picture</button>
        <button type="button" title="Add YouTube video" onClick={() => {
          const link = prompt('Paste the YouTube link:');
          if (link === null) return;
          const v = parseYouTube(link);
          if (!v) return toast('That is not a YouTube link.', true);
          addItem({ id: newId(), type: 'video', videoId: v.id, start: v.start, caption: '' });
        }}><span>▶</span>Video</button>
        <button type="button" title="Add section" onClick={() => {
          edit((w) => w.sections.splice(sec + 1, 0, { id: newId(), title: '', description: '', image: '', items: [] }));
          setCurrent(sec + 1);
        }}><span>▤</span>Section</button>
      </div>
    </div>
  );
}

function SectionEditor({ section, si, total, edit, moveItem, onActivate, onDelete }) {
  const lastSection = si === total - 1;
  const setField = (key) => (e) => { const v = e.target.value; edit((w) => { w.sections[si][key] = v; }); };
  return (
    <div onFocus={onActivate} onClick={onActivate}>
      <div className="b-section-head">Section {si + 1} of {total}</div>
      <div className="card b-card">
        <input className="b-input" placeholder="Section title (optional)" dir="auto" value={section.title} onChange={setField('title')} />
        <AutoTextarea placeholder="Section description (optional)" value={section.description} onChange={setField('description')} />
        {section.image ? (
          <ImageBox name={section.image} onRemove={() => edit((w) => { w.sections[si].image = ''; })} />
        ) : (
          <button type="button" className="btn small light" onClick={async () => {
            const name = await pickAndUpload();
            if (name) edit((w) => { w.sections[si].image = name; });
          }}>🖼 Add section picture</button>
        )}
        <div className="q-footer">
          <span className="desc">{total > 1 ? 'Each section is a separate page for students.' : ''}</span>
          <span className="spacer" />
          <button type="button" className="icon-btn" title="Move section up" aria-label="Move section up" disabled={si === 0}
            onClick={() => edit((w) => w.sections.splice(si - 1, 0, w.sections.splice(si, 1)[0]))}>↑</button>
          <button type="button" className="icon-btn" title="Move section down" aria-label="Move section down" disabled={lastSection}
            onClick={() => edit((w) => w.sections.splice(si + 1, 0, w.sections.splice(si, 1)[0]))}>↓</button>
          <button type="button" className="icon-btn del" title="Delete section" aria-label="Delete section" disabled={total <= 1}
            onClick={() => {
              const msg = section.items.length ? `Delete section ${si + 1} and its ${section.items.length} item(s)?` : `Delete section ${si + 1}?`;
              if (confirm(msg)) {
                edit((w) => w.sections.splice(si, 1));
                onDelete();
              }
            }}>🗑</button>
        </div>
      </div>

      {section.items.map((item, ii) => {
        const props = {
          item,
          si,
          ii,
          isFirst: si === 0 && ii === 0,
          isLast: lastSection && ii === section.items.length - 1,
          edit,
          moveItem,
        };
        if (item.type === 'image') return <ImageItemEditor key={item.id} {...props} />;
        if (item.type === 'video') return <VideoItemEditor key={item.id} {...props} />;
        if (item.type === 'text') return <TextItemEditor key={item.id} {...props} />;
        return <QuestionEditor key={item.id} {...props} />;
      })}
      {section.items.length === 0 && <p className="desc empty-section">Empty section — use the toolbar to add questions here.</p>}
    </div>
  );
}

function ItemButtons({ item, si, ii, isFirst, isLast, edit, moveItem }) {
  return (
    <>
      <button type="button" className="icon-btn" title="Move up" aria-label="Move up" disabled={isFirst} onClick={() => moveItem(si, ii, -1)}>↑</button>
      <button type="button" className="icon-btn" title="Move down" aria-label="Move down" disabled={isLast} onClick={() => moveItem(si, ii, 1)}>↓</button>
      <button type="button" className="icon-btn" title="Duplicate" aria-label="Duplicate"
        onClick={() => {
          const copyId = newId();
          edit((w) => w.sections[si].items.splice(ii + 1, 0, { ...structuredClone(item), id: copyId }));
        }}>⧉</button>
      <button type="button" className="icon-btn del" title="Delete" aria-label="Delete"
        onClick={() => {
          if (confirm('Delete this? (A copy stays in today’s backup.)')) edit((w) => w.sections[si].items.splice(ii, 1));
        }}>🗑</button>
    </>
  );
}

function ImageItemEditor(props) {
  const { item, si, ii, edit } = props;
  return (
    <div className="card b-card" id={'b-' + item.id}>
      <span className="section-tag">Picture</span>
      <div>
        <ImageBox name={item.image} onRemove={() => {
          if (confirm('Remove this picture block?')) edit((w) => w.sections[si].items.splice(ii, 1));
        }} />
      </div>
      <input className="b-input" placeholder="Caption (optional)" dir="auto" value={item.caption || ''}
        onChange={(e) => { const v = e.target.value; edit((w) => { w.sections[si].items[ii].caption = v; }); }} />
      <div className="q-footer">
        <span className="spacer" />
        <ItemButtons {...props} />
      </div>
    </div>
  );
}

function TextItemEditor(props) {
  const { item, si, ii, edit } = props;
  const change = (fn) => edit((w) => fn(w.sections[si].items[ii]));
  const style = item.style || 'plain';
  return (
    <div className="card b-card" id={'b-' + item.id}>
      <span className="section-tag">Text</span>
      <RichTextEditor html={item.html} boxStyle={style} onChange={(html) => change((x) => { x.html = html; })} />
      <div className="box-styles" role="radiogroup" aria-label="Box style">
        <span className="desc">Box:</span>
        {BOX_STYLES.map((b) => (
          <button key={b.key} type="button" role="radio" aria-checked={style === b.key}
            className={'box-style tb-' + b.key + (style === b.key ? ' on' : '')}
            onClick={() => change((x) => { x.style = b.key; })}>{b.label}</button>
        ))}
      </div>
      {isEmptyRich(item.html) && <p className="missing">⚠ Write some text (empty text is not shown to students).</p>}
      <div className="q-footer">
        <span className="spacer" />
        <ItemButtons {...props} />
      </div>
    </div>
  );
}

function VideoItemEditor(props) {
  const { item, si, ii, edit } = props;
  const [link, setLink] = useState('');
  const bad = link.trim() !== '' && !parseYouTube(link);
  const change = (fn) => edit((w) => fn(w.sections[si].items[ii]));
  return (
    <div className="card b-card" id={'b-' + item.id}>
      <span className="section-tag">YouTube video</span>
      <YouTube key={item.videoId + ':' + item.start} id={item.videoId} start={item.start} title={item.caption || 'Video'} />
      <input className={'b-input' + (bad ? ' bad' : '')} placeholder="Paste another YouTube link to change the video" value={link}
        onChange={(e) => {
          const text = e.target.value;
          setLink(text);
          const v = parseYouTube(text);
          if (v) {
            change((x) => { x.videoId = v.id; x.start = v.start; });
            setLink('');
            toast('Video changed ✓');
          }
        }} />
      {bad && <p className="desc warn">That is not a YouTube link.</p>}
      <input className="b-input" placeholder="Caption (optional)" dir="auto" value={item.caption || ''}
        onChange={(e) => { const v = e.target.value; change((x) => { x.caption = v; }); }} />
      <div className="q-footer">
        <span className="spacer" />
        <ItemButtons {...props} />
      </div>
    </div>
  );
}

function QuestionEditor(props) {
  const { item, si, ii, edit } = props;
  const change = (fn) => edit((w) => fn(w.sections[si].items[ii]));
  const options = item.options || ['', ''];

  const problems = [];
  if (!item.text.trim()) problems.push('Write the question');
  if (missingAnswer(item)) problems.push('mark the correct answer');
  if (item.type === 'mcq' && options.some((o) => !o.trim())) problems.push('fill in every option');

  return (
    <div className="card b-card" id={'b-' + item.id}>
      <div className="q-top">
        <AutoTextarea placeholder="Question" value={item.text} onChange={(e) => { const v = e.target.value; change((q) => { q.text = v; }); }} />
        <select className="select q-type" value={item.type} onChange={(e) => {
          const type = e.target.value;
          change((q) => {
            q.type = type;
            q.correct = null;
            if (type === 'mcq' && !Array.isArray(q.options)) q.options = ['', ''];
            if (type === 'audio' && !q.maxSeconds) q.maxSeconds = 60;
          });
        }}>
          <option value="mcq">◉ Multiple choice</option>
          <option value="tf">✓✗ True / False</option>
          <option value="audio">🎤 Record audio</option>
        </select>
      </div>

      {item.image ? (
        <ImageBox name={item.image} onRemove={() => change((q) => { q.image = ''; })} />
      ) : (
        <button type="button" className="btn small light" onClick={async () => {
          const name = await pickAndUpload();
          if (name) change((q) => { q.image = name; });
        }}>🖼 Add picture</button>
      )}

      {item.type === 'mcq' ? (
        <div>
          {options.map((opt, oi) => (
            <div className="opt-row" key={oi}>
              <label className={'mark-correct' + (item.correct === oi ? ' on' : '')} title="Mark as the correct answer">
                <input type="radio" name={'correct-' + item.id} checked={item.correct === oi} onChange={() => change((q) => { q.correct = oi; })} />
                {item.correct === oi ? 'Correct' : ''}
              </label>
              <input className="b-input" value={opt} placeholder={'Option ' + (oi + 1)} dir="auto"
                onChange={(e) => { const v = e.target.value; change((q) => { q.options[oi] = v; }); }} />
              <button type="button" className="icon-btn del" title="Remove option" aria-label="Remove option" disabled={options.length <= 2}
                onClick={() => change((q) => {
                  q.options.splice(oi, 1);
                  if (q.correct === oi) q.correct = null;
                  else if (q.correct > oi) q.correct--;
                })}>✕</button>
            </div>
          ))}
          {options.length < 12 && (
            <button type="button" className="btn small light" onClick={() => change((q) => { q.options.push(''); })}>+ Add option</button>
          )}
        </div>
      ) : item.type === 'tf' ? (
        <div>
          <p className="desc">Choose the correct answer:</p>
          <div className="tf-pick">
            <button type="button" className={item.correct === true ? 'on' : ''} onClick={() => change((q) => { q.correct = true; })}>✓ True · صح</button>
            <button type="button" className={item.correct === false ? 'on' : ''} onClick={() => change((q) => { q.correct = false; })}>✗ False · خطأ</button>
          </div>
        </div>
      ) : (
        <div className="audio-builder-box">
          <div className="audio-builder-row">
            <span>🎤 Student records a short voice answer</span>
            <label className="max-sec">
              Max length
              <select className="select" value={item.maxSeconds || 60}
                onChange={(e) => { const v = Number(e.target.value) || 60; change((q) => { q.maxSeconds = v; }); }}>
                {[15, 30, 45, 60, 90, 120].map((s) => <option key={s} value={s}>{s} sec</option>)}
              </select>
            </label>
          </div>
          <p className="desc">Compressed voice format (~1.5 KB/s) to save storage.</p>
        </div>
      )}

      {problems.length > 0 && <p className="missing">⚠ {problems.join(', ')}.</p>}

      <div className="q-footer">
        {item.type === 'audio' ? (
          <span className="points">🎤 Not auto-graded</span>
        ) : (
          <label className="points">
            Points
            <input type="number" min={0} max={100} step={0.5} value={item.points}
              onChange={(e) => { const v = Number(e.target.value) || 0; change((q) => { q.points = v; }); }} />
          </label>
        )}
        <label className="switch" title="Required">
          <input type="checkbox" checked={item.required} onChange={(e) => { const v = e.target.checked; change((q) => { q.required = v; }); }} />
          <span className="track" />
          Required
        </label>
        <ItemButtons {...props} />
      </div>
    </div>
  );
}
