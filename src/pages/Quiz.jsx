/* A week's quiz: welcome (name + class) → one page per section → result. */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star, WeekArt, AR_WEEK, Santa, Reindeer, Holly } from '../components/Art.jsx';
import { BackIcon } from '../components/Icons.jsx';
import { api, send } from '../lib/api.js';
import { toast, confetti } from '../lib/toast.jsx';

function QBar({ title, step, onBack }) {
  return (
    <div className="q-bar">
      {onBack ? (
        <button type="button" className="icon-square" aria-label="Back" onClick={onBack}>
          <BackIcon />
        </button>
      ) : (
        <Link className="icon-square" to="/" aria-label="Home">
          <BackIcon />
        </Link>
      )}
      <div className="title" dir="auto">{title}</div>
      <div className="step">{step || ''}</div>
    </div>
  );
}

const scrollToId = (id) =>
  requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));

export default function Quiz() {
  const n = Number(useParams().week);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [done, setDone] = useState(null);

  useEffect(() => {
    document.body.className = 'week-' + n;
    window.scrollTo(0, 0);
    setData(null);
    setLoadError(null);
    setDone(null);
    if (![1, 2, 3, 4].includes(n)) {
      setLoadError({ status: 404, message: 'No such week.' });
      return;
    }
    api('/api/weeks/' + n).then(setData).catch(setLoadError);
  }, [n]);

  if (loadError) {
    const closed = loadError.status === 403;
    return (
      <div className="screen">
        <QBar title={'Week ' + n} />
        <div className="card welcome">
          <div className="art"><WeekArt week={n} className="main" /></div>
          <h1>{closed ? 'Not open yet ⭐' : 'Oops!'}</h1>
          <p className="desc">{closed ? 'This week’s quiz opens soon. Come back later!' : loadError.message}</p>
          <p><Link className="btn block" to="/">Back home</Link></p>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="screen">
        <QBar title={'Week ' + n} />
        <div className="spinner" />
      </div>
    );
  }
  if (done) return <Result n={n} quiz={data.quiz} who={done.who} result={done.result} />;
  return <QuizForm n={n} data={data} onDone={setDone} />;
}

/* ---------------- the form ---------------- */
function QuizForm({ n, data, onDone }) {
  const quiz = data.quiz;
  const saveKey = `kiahk-progress-${n}-${quiz.title}`;
  const [form, setForm] = useState(() => {
    const saved = JSON.parse(sessionStorage.getItem(saveKey) || '{}');
    return { name: saved.name || '', className: saved.className || '', answers: saved.answers || {} };
  });
  const [page, setPage] = useState(0);
  const [infoError, setInfoError] = useState('');
  const [invalid, setInvalid] = useState(() => new Set());
  const [sending, setSending] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(saveKey, JSON.stringify(form));
  }, [form, saveKey]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  // Only sections that have something in them become pages.
  const sections = useMemo(() => quiz.sections.filter((s) => s.title || s.description || s.image || s.items.length), [quiz]);
  const pages = 1 + sections.length;
  const questionCount = sections.reduce((t, s) => t + s.items.filter((i) => i.type !== 'image').length, 0);
  const first = page === 0;
  const last = page === pages - 1;

  const setAnswer = (qid, value) => {
    setForm((f) => ({ ...f, answers: { ...f.answers, [qid]: value } }));
    setInvalid((s) => {
      const next = new Set(s);
      next.delete(qid);
      return next;
    });
  };

  function validatePage() {
    if (page === 0) {
      const msgs = [];
      if (form.name.trim().length < 2) msgs.push('Please write your name.');
      if (!form.className) msgs.push('Please choose your class.');
      setInfoError(msgs.join(' '));
      if (msgs.length) scrollToId('info-card');
      return !msgs.length;
    }
    const missing = sections[page - 1].items.filter(
      (it) => it.type !== 'image' && it.required && form.answers[it.id] === undefined
    );
    setInvalid(new Set(missing.map((q) => q.id)));
    if (missing.length) scrollToId('card-' + missing[0].id);
    return !missing.length;
  }

  function go(step) {
    if (step > 0 && !validatePage()) return;
    setPage((p) => Math.max(0, Math.min(pages - 1, p + step)));
  }

  async function submit() {
    if (!validatePage()) return;
    setSending(true);
    try {
      const result = await send('POST', `/api/weeks/${n}/submit`, form);
      sessionStorage.removeItem(saveKey);
      onDone({ result, who: { name: form.name.trim(), className: form.className } });
    } catch (err) {
      setSending(false);
      toast(err.message, true);
      const qid = err.data?.qid;
      if (qid) {
        const si = sections.findIndex((s) => s.items.some((i) => i.id === qid));
        if (si > -1) {
          setPage(si + 1);
          setInvalid(new Set([qid]));
          scrollToId('card-' + qid);
        }
      }
    }
  }

  let numberBefore = 0;
  for (let i = 0; i < page - 1; i++) numberBefore += sections[i].items.filter((x) => x.type !== 'image').length;

  return (
    <div className="screen">
      <QBar title={first ? 'Week ' + n : quiz.title} step={`${page + 1}/${pages}`} onBack={first ? null : () => go(-1)} />
      <div className="dots" aria-hidden="true">
        {Array.from({ length: pages }, (_, i) => <i key={i} className={i === page ? 'on' : ''} />)}
      </div>

      {first ? (
        <div className={'card welcome' + (infoError ? ' invalid' : '')} id="info-card">
          <div className="art">
            <Holly className="holly left" />
            <Holly className="holly right" />
            <Reindeer className="peek" />
            <WeekArt week={n} className="main" />
            <Star className="side" />
          </div>
          {data.preview && <p className="warn-banner">Admin preview — this week is closed, so Submit will not work.</p>}
          <span className="kicker">Week {n} · <span lang="ar">{AR_WEEK[n - 1]}</span></span>
          <h1 dir="auto">{quiz.title}</h1>
          {quiz.description && <p className="desc" dir="auto">{quiz.description}</p>}
          <div className="form-fields">
            <label className="field" htmlFor="student-name">Name · الاسم <span className="req">*</span></label>
            <input
              id="student-name" className="input" type="text" maxLength={80} autoComplete="name" dir="auto" enterKeyHint="next"
              placeholder="Your full name · اسمك بالكامل" value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <label className="field" htmlFor="student-class">Class · الفصل <span className="req">*</span></label>
            <select
              id="student-class" className="select" value={form.className}
              onChange={(e) => setForm((f) => ({ ...f, className: e.target.value }))}
            >
              <option value="">Choose your class · اختار فصلك</option>
              {data.classes.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {!data.classes.length && <p className="field-error">No classes have been added yet — please tell the servant.</p>}
            {!questionCount && <p className="field-error">No questions have been added to this week yet.</p>}
            {infoError && <div className="field-error">{infoError}</div>}
          </div>
        </div>
      ) : (
        <SectionPage
          section={sections[page - 1]}
          index={page - 1}
          total={sections.length}
          numberBefore={numberBefore}
          answers={form.answers}
          invalid={invalid}
          onAnswer={setAnswer}
        />
      )}

      <div className="sticky-actions">
        <div className="nav-row">
          {!first && <button type="button" className="btn white" onClick={() => go(-1)} aria-label="Back">‹</button>}
          {last ? (
            <button type="button" className="btn" onClick={submit} disabled={sending}>{sending ? 'Sending…' : 'Submit ★'}</button>
          ) : (
            <button type="button" className="btn" onClick={() => go(1)}>{first ? 'Let’s start ›' : 'Next ›'}</button>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionPage({ section, index, total, numberBefore, answers, invalid, onAnswer }) {
  let num = numberBefore;
  return (
    <>
      {(section.title || section.description || section.image) && (
        <div className="card">
          <span className="section-tag">Part {index + 1} of {total}</span>
          {section.title && <h2 dir="auto">{section.title}</h2>}
          {section.description && <p className="desc" dir="auto">{section.description}</p>}
          {section.image && <img className="media" src={'/uploads/' + section.image} alt="" loading="lazy" />}
        </div>
      )}
      {section.items.map((it) =>
        it.type === 'image' ? (
          <div className="card" key={it.id}>
            <img className="media" src={'/uploads/' + it.image} alt={it.caption || 'Picture'} loading="lazy" />
            {it.caption && <p className="caption" dir="auto">{it.caption}</p>}
          </div>
        ) : (
          <QuestionCard key={it.id} item={it} number={++num} value={answers[it.id]} invalid={invalid.has(it.id)} onAnswer={onAnswer} />
        )
      )}
    </>
  );
}

const TF_CHOICES = [
  { value: true, label: 'True · صح', big: '👍' },
  { value: false, label: 'False · خطأ', big: '👎' },
];

function QuestionCard({ item, number, value, invalid, onAnswer }) {
  const choices = item.type === 'tf' ? TF_CHOICES : item.options.map((o, i) => ({ value: i, label: o }));
  return (
    <div className={'card' + (invalid ? ' invalid' : '')} id={'card-' + item.id}>
      <div className="q-head">
        <span className="q-num">{number}</span>
        <p className="q-text" dir="auto">
          {item.text}
          {item.required && <span className="req"> *</span>}
        </p>
        <span className="q-points">{item.points} {item.points === 1 ? 'pt' : 'pts'}</span>
      </div>
      {item.image && <img className="media" src={'/uploads/' + item.image} alt="" loading="lazy" />}
      <div className={'options' + (item.type === 'tf' ? ' tf-options' : '')} role="radiogroup">
        {choices.map((c) => (
          <label key={String(c.value)} className={'option' + (value === c.value ? ' selected' : '')}>
            <input type="radio" name={'q-' + item.id} checked={value === c.value} onChange={() => onAnswer(item.id, c.value)} />
            {c.big ? <span className="big">{c.big}</span> : <span className="dot" />}
            <span dir="auto">{c.label}</span>
          </label>
        ))}
      </div>
      {invalid && <div className="field-error">Please answer this one · جاوب السؤال ده</div>}
    </div>
  );
}

/* ---------------- the result ---------------- */
function Result({ n, quiz, who, result }) {
  const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
  const cheer =
    pct === 100 ? 'Perfect! You reached the star! 🌟'
      : pct >= 80 ? 'Excellent! · ممتاز 🎉'
      : pct >= 50 ? 'Well done! · برافو 👏'
      : 'Good try — keep learning! 💪';
  const fmt = (v) => (Number.isInteger(v) ? v : v.toFixed(1));
  const all = Object.values(result.results);
  const right = all.filter((r) => r.isCorrect).length;

  useEffect(() => {
    window.scrollTo(0, 0);
    if (pct >= 50) confetti();
  }, [pct]);

  let num = 0;
  return (
    <div className="screen">
      <QBar title={quiz.title} />
      <div className="card score-card">
        <div className="art">
          <Santa className={'cheer-santa' + (pct >= 50 ? ' happy' : '')} />
          <div className="score-star">
            <Star />
            <div className="score">
              <b>{fmt(result.score)}/{fmt(result.total)}</b>
              <span>{pct}%</span>
            </div>
          </div>
        </div>
        <p className="cheer">{cheer}</p>
        <p className="who" dir="auto">{who.name} · {who.className}</p>
        <div className="stats-row">
          <div><b>{right}</b><span>Correct ✓</span></div>
          <div><b>{all.length - right}</b><span>Wrong ✗</span></div>
          <div><b>{pct}%</b><span>Score</span></div>
        </div>
        <p className="desc">Your answers were saved. Scroll down to see the right answers 👇</p>
      </div>

      {quiz.sections.map((s) => {
        const questions = s.items.filter((it) => it.type !== 'image');
        if (!questions.length && !s.title) return null;
        return (
          <div key={s.id}>
            {s.title && <div className="card"><h2 dir="auto">{s.title}</h2></div>}
            {questions.map((it) => {
              num++;
              const r = result.results[it.id] || {};
              const choices = it.type === 'tf' ? TF_CHOICES : it.options.map((o, i) => ({ value: i, label: o }));
              return (
                <div className="card" key={it.id}>
                  <div className="q-head">
                    <span className="q-num">{num}</span>
                    <p className="q-text" dir="auto">{it.text}</p>
                    {r.correct === null || r.correct === undefined ? (
                      <span className="badge na">Not graded</span>
                    ) : r.isCorrect ? (
                      <span className="badge ok">✓ {fmt(r.points)}</span>
                    ) : (
                      <span className="badge no">✗ 0/{fmt(r.points)}</span>
                    )}
                  </div>
                  {it.image && <img className="media" src={'/uploads/' + it.image} alt="" loading="lazy" />}
                  <div className={'options' + (it.type === 'tf' ? ' tf-options' : '')}>
                    {choices.map((c) => {
                      const picked = r.answer === c.value;
                      const isRight = r.correct === c.value;
                      return (
                        <div key={String(c.value)} className={'option result-opt' + (isRight ? ' correct' : picked ? ' wrong' : '')}>
                          <span dir="auto">{c.label}</span>
                          {isRight ? <span className="mark">{picked ? '✓ Your answer' : '✓ Correct'}</span>
                            : picked ? <span className="mark">✗ Your answer</span> : null}
                        </div>
                      );
                    })}
                  </div>
                  {(r.answer === null || r.answer === undefined) && <p className="desc">You did not answer this one.</p>}
                </div>
              );
            })}
          </div>
        );
      })}
      <Link className="btn block" to="/">Back to the road ★</Link>
    </div>
  );
}
