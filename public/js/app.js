/* Student side: the road to the star (home), the quiz, and the result. */
(function () {
  const { h, clay, WEEK_ART, STOPS, roadMapSvg, buildSky, toast, confetti, ICONS } = window.Decor;
  const app = document.getElementById('app');
  const AR_WEEK = ['الأسبوع الأول', 'الأسبوع الثاني', 'الأسبوع الثالث', 'الأسبوع الرابع'];

  buildSky();

  async function api(url, opts) {
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { data, status: res.status });
    return data;
  }

  function route() {
    const m = location.hash.match(/^#\/week\/([1-4])$/);
    window.scrollTo(0, 0);
    if (m) renderQuiz(Number(m[1]));
    else renderHome();
  }
  window.addEventListener('hashchange', route);

  const gearLink = () => h('a.icon-square', { href: '/admin', title: 'Admin settings', 'aria-label': 'Admin settings', html: ICONS.gear });

  /* ---------------- home: the road to the star ---------------- */
  async function renderHome() {
    document.body.className = '';
    const map = h('div.journey', { html: roadMapSvg() });
    const goal = h('div.goal', null, h('div', { html: clay('star') }), h('div.tag', null, 'Bethlehem · ', h('span', { lang: 'ar' }, 'بيت لحم')));
    map.appendChild(goal);
    [[38, 6], [62, 4], [30, 16], [70, 15]].forEach(([x, y], i) => {
      const s = h('i.sparkle');
      s.style.left = x + '%';
      s.style.top = y + '%';
      s.style.animationDelay = i * 0.6 + 's';
      map.appendChild(s);
    });

    app.replaceChildren(
      h('div.screen', null,
        h('header.home-head', null,
          h('div', null,
            h('p.hello', null, 'Welcome! · ', h('span', { lang: 'ar' }, 'أهلاً بيك')),
            h('h1', null, 'Kiahk Quizzes'),
            h('p.ar', { lang: 'ar' }, 'مسابقات شهر كيهك')
          ),
          h('span.spacer'),
          gearLink()
        ),
        map,
        h('p.hint', { id: 'hint' }, 'Follow the road to the star ✨ Tap this week’s stop'),
        h('p.verse', { lang: 'ar', dir: 'rtl' }, '«رَأَيْنَا نَجْمَهُ فِي الْمَشْرِقِ وَأَتَيْنَا لِنَسْجُدَ لَهُ»')
      )
    );

    let weeks;
    try {
      weeks = await api('/api/weeks');
    } catch {
      document.getElementById('hint').textContent = 'Could not load the weeks. Check your internet and refresh.';
      return;
    }
    for (const w of weeks) {
      const p = STOPS[w.week - 1];
      const inner = [
        h('span.tile', null,
          h('span', { html: clay(WEEK_ART[w.week - 1]) }),
          h('span.label', null, 'WEEK ' + w.week),
          w.enabled ? null : h('span.lock', { html: ICONS.lock })
        ),
        h('span.badge-num', null, String(w.week)),
      ];
      const stop = w.enabled
        ? h('a.stop.open.week-' + w.week, { href: '#/week/' + w.week, 'aria-label': `Week ${w.week}: ${w.title} — start` }, inner)
        : h('div.stop.locked.week-' + w.week, { role: 'img', 'aria-label': `Week ${w.week} — not open yet` }, inner);
      stop.style.left = (p.x / 360) * 100 + '%';
      stop.style.top = (p.y / 660) * 100 + '%';
      map.appendChild(stop);
    }
  }

  /* ---------------- quiz ---------------- */
  function qBar({ onBack, title, step }) {
    return h('div.q-bar', null,
      onBack
        ? h('button.icon-square', { type: 'button', 'aria-label': 'Back', onclick: onBack, html: ICONS.back })
        : h('a.icon-square', { href: '#/', 'aria-label': 'Home', html: ICONS.back }),
      h('div.title', { dir: 'auto' }, title),
      h('div.step', null, step || '')
    );
  }

  async function renderQuiz(n) {
    document.body.className = 'week-' + n;
    app.replaceChildren(h('div.screen', null, qBar({ title: 'Week ' + n }), h('div.spinner')));
    let data;
    try {
      data = await api('/api/weeks/' + n);
    } catch (e) {
      app.replaceChildren(
        h('div.screen', null, qBar({ title: 'Week ' + n }),
          h('div.card.welcome', null,
            h('div.art', null, h('span', { html: clay(WEEK_ART[n - 1], 'main') })),
            h('h1', null, e.status === 403 ? 'Not open yet ⭐' : 'Oops!'),
            h('p.desc', null, e.status === 403 ? 'This week’s quiz opens soon. Come back later!' : e.message),
            h('p', null, h('a.btn.block', { href: '#/' }, 'Back home'))
          )
        )
      );
      return;
    }

    const quiz = data.quiz;
    const saveKey = 'kiahk-progress-' + n + '-' + quiz.title;
    const saved = JSON.parse(sessionStorage.getItem(saveKey) || '{}');
    const state = { name: saved.name || '', className: saved.className || '', answers: saved.answers || {}, page: 0 };
    const persist = () => sessionStorage.setItem(saveKey, JSON.stringify(state));

    const sections = quiz.sections.filter((s) => s.title || s.description || s.image || s.items.length);
    const pages = 1 + sections.length;
    const questionCount = sections.reduce((t, s) => t + s.items.filter((i) => i.type !== 'image').length, 0);

    function dots() {
      return h('div.dots', { 'aria-hidden': 'true' }, Array.from({ length: pages }, (_, i) => h('i', { class: i === state.page ? 'on' : '' })));
    }

    function welcomePage() {
      const nameInput = h('input.input', {
        id: 'student-name', type: 'text', maxLength: 80, autocomplete: 'name', dir: 'auto', enterKeyHint: 'next',
        placeholder: 'Your full name · اسمك بالكامل', value: state.name,
        oninput: (e) => { state.name = e.target.value; persist(); },
      });
      const classSelect = h('select.select', { id: 'student-class', onchange: (e) => { state.className = e.target.value; persist(); } },
        h('option', { value: '' }, 'Choose your class · اختار فصلك'),
        data.classes.map((c) => h('option', { value: c, selected: c === state.className }, c))
      );
      return h('div.card.welcome', { id: 'info-card' },
        h('div.art', null, h('span', { html: clay(WEEK_ART[n - 1], 'main') }), h('span', { html: clay('star', 'side') })),
        data.preview ? h('p.warn-banner', null, 'Admin preview — this week is closed, so Submit will not work.') : null,
        h('span.kicker', null, `Week ${n} · `, h('span', { lang: 'ar' }, AR_WEEK[n - 1])),
        h('h1', { dir: 'auto' }, quiz.title),
        quiz.description ? h('p.desc', { dir: 'auto' }, quiz.description) : null,
        h('div.form-fields', null,
          h('label.field', { for: 'student-name' }, 'Name · الاسم ', h('span.req', null, '*')),
          nameInput,
          h('label.field', { for: 'student-class' }, 'Class · الفصل ', h('span.req', null, '*')),
          classSelect,
          data.classes.length ? null : h('p.field-error', null, 'No classes have been added yet — please tell the servant.'),
          questionCount ? null : h('p.field-error', null, 'No questions have been added to this week yet.'),
          h('div.field-error', { id: 'info-error', hidden: true })
        )
      );
    }

    function questionCard(item, idx) {
      if (item.type === 'image') {
        return h('div.card', null,
          h('img.media', { src: '/uploads/' + item.image, alt: item.caption || 'Picture', loading: 'lazy' }),
          item.caption ? h('p.caption', { dir: 'auto' }, item.caption) : null
        );
      }
      const choices = item.type === 'tf'
        ? [{ value: true, label: 'True · صح', big: '👍' }, { value: false, label: 'False · خطأ', big: '👎' }]
        : item.options.map((o, i) => ({ value: i, label: o }));
      const optsBox = h('div.options' + (item.type === 'tf' ? '.tf-options' : ''), { role: 'radiogroup' });
      const refresh = () => [...optsBox.children].forEach((el, i) => el.classList.toggle('selected', state.answers[item.id] === choices[i].value));
      for (const c of choices) {
        optsBox.appendChild(
          h('label.option', null,
            h('input', {
              type: 'radio', name: 'q-' + item.id, checked: state.answers[item.id] === c.value,
              onchange: () => {
                state.answers[item.id] = c.value;
                persist();
                refresh();
                card.classList.remove('invalid');
                card.querySelector('.field-error').hidden = true;
              },
            }),
            c.big ? h('span.big', null, c.big) : h('span.dot'),
            h('span', { dir: 'auto' }, c.label)
          )
        );
      }
      refresh();
      const card = h('div.card', { id: 'card-' + item.id },
        h('div.q-head', null,
          h('span.q-num', null, String(idx)),
          h('p.q-text', { dir: 'auto' }, item.text, item.required ? h('span.req', null, ' *') : null),
          h('span.q-points', null, `${item.points} ${item.points === 1 ? 'pt' : 'pts'}`)
        ),
        item.image ? h('img.media', { src: '/uploads/' + item.image, alt: '', loading: 'lazy' }) : null,
        optsBox,
        h('div.field-error', { hidden: true }, 'Please answer this one · جاوب السؤال ده')
      );
      return card;
    }

    const numberOffset = (si) => sections.slice(0, si).reduce((t, s) => t + s.items.filter((x) => x.type !== 'image').length, 0);

    function sectionPage(si) {
      const s = sections[si];
      const cards = [];
      if (s.title || s.description || s.image) {
        cards.push(
          h('div.card', null,
            h('span.section-tag', null, `Part ${si + 1} of ${sections.length}`),
            s.title ? h('h2', { dir: 'auto' }, s.title) : null,
            s.description ? h('p.desc', { dir: 'auto' }, s.description) : null,
            s.image ? h('img.media', { src: '/uploads/' + s.image, alt: '', loading: 'lazy' }) : null
          )
        );
      }
      let num = numberOffset(si);
      for (const it of s.items) cards.push(questionCard(it, it.type === 'image' ? 0 : ++num));
      return cards;
    }

    function validatePage() {
      if (state.page === 0) {
        const err = document.getElementById('info-error');
        const msgs = [];
        if (state.name.trim().length < 2) msgs.push('Please write your name.');
        if (!state.className) msgs.push('Please choose your class.');
        err.hidden = !msgs.length;
        err.textContent = msgs.join(' ');
        document.getElementById('info-card').classList.toggle('invalid', !!msgs.length);
        if (msgs.length) err.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return !msgs.length;
      }
      let firstBad = null;
      for (const it of sections[state.page - 1].items) {
        if (it.type === 'image' || !it.required || state.answers[it.id] !== undefined) continue;
        const card = document.getElementById('card-' + it.id);
        card.classList.add('invalid');
        card.querySelector('.field-error').hidden = false;
        firstBad = firstBad || card;
      }
      if (firstBad) firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return !firstBad;
    }

    function draw() {
      const last = state.page === pages - 1;
      const first = state.page === 0;
      const mainBtn = last
        ? h('button.btn', { type: 'button', onclick: submit }, first ? 'Submit ★' : 'Submit ★')
        : h('button.btn', { type: 'button', onclick: () => go(1) }, first ? 'Let’s start ›' : 'Next ›');
      app.replaceChildren(
        h('div.screen', null,
          qBar({
            title: first ? 'Week ' + n : quiz.title,
            step: `${state.page + 1}/${pages}`,
            onBack: first ? null : () => go(-1),
          }),
          dots(),
          first ? welcomePage() : sectionPage(state.page - 1),
          h('div.sticky-actions', null,
            h('div.nav-row', null,
              first ? null : h('button.btn.white', { type: 'button', onclick: () => go(-1), 'aria-label': 'Back' }, '‹'),
              mainBtn
            )
          )
        )
      );
    }

    function go(step) {
      if (step > 0 && !validatePage()) return;
      state.page = Math.max(0, Math.min(pages - 1, state.page + step));
      draw();
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    }

    async function submit(e) {
      if (!validatePage()) return;
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      try {
        const result = await api(`/api/weeks/${n}/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: state.name, className: state.className, answers: state.answers }),
        });
        sessionStorage.removeItem(saveKey);
        renderResult(n, quiz, sections, state, result);
      } catch (err) {
        btn.disabled = false;
        btn.textContent = 'Submit ★';
        toast(err.message, true);
        if (err.data && err.data.qid) {
          const si = sections.findIndex((s) => s.items.some((i) => i.id === err.data.qid));
          if (si > -1) { state.page = si + 1; draw(); validatePage(); }
        }
      }
    }

    draw();
  }

  /* ---------------- result ---------------- */
  function renderResult(n, quiz, sections, state, result) {
    const pct = result.total ? Math.round((result.score / result.total) * 100) : 0;
    const cheer = pct === 100 ? 'Perfect! You reached the star! 🌟' : pct >= 80 ? 'Excellent! · ممتاز 🎉' : pct >= 50 ? 'Well done! · برافو 👏' : 'Good try — keep learning! 💪';
    const fmt = (v) => (Number.isInteger(v) ? v : v.toFixed(1));
    const all = Object.values(result.results);
    const right = all.filter((r) => r.isCorrect).length;

    const cards = [];
    let num = 0;
    for (const s of sections) {
      if (s.title) cards.push(h('div.card', null, h('h2', { dir: 'auto' }, s.title)));
      for (const it of s.items) {
        if (it.type === 'image') continue;
        num++;
        const r = result.results[it.id] || {};
        const choices = it.type === 'tf'
          ? [{ value: true, label: 'True · صح' }, { value: false, label: 'False · خطأ' }]
          : it.options.map((o, i) => ({ value: i, label: o }));
        cards.push(
          h('div.card', null,
            h('div.q-head', null,
              h('span.q-num', null, String(num)),
              h('p.q-text', { dir: 'auto' }, it.text),
              r.correct === null
                ? h('span.badge.na', null, 'Not graded')
                : r.isCorrect
                ? h('span.badge.ok', null, `✓ ${fmt(r.points)}`)
                : h('span.badge.no', null, `✗ 0/${fmt(r.points)}`)
            ),
            it.image ? h('img.media', { src: '/uploads/' + it.image, alt: '', loading: 'lazy' }) : null,
            h('div.options' + (it.type === 'tf' ? '.tf-options' : ''), null,
              choices.map((c) => {
                const picked = r.answer === c.value;
                const isRight = r.correct === c.value;
                return h('div.option.result-opt' + (isRight ? '.correct' : picked ? '.wrong' : ''), null,
                  h('span', { dir: 'auto' }, c.label),
                  isRight ? h('span.mark', null, picked ? '✓ Your answer' : '✓ Correct')
                    : picked ? h('span.mark', null, '✗ Your answer') : null
                );
              })
            ),
            r.answer === null || r.answer === undefined ? h('p.desc', null, 'You did not answer this one.') : null
          )
        );
      }
    }

    app.replaceChildren(
      h('div.screen', null,
        qBar({ title: quiz.title }),
        h('div.card.score-card', null,
          h('div.art', null,
            h('div.score-star', null,
              h('span', { html: clay('star') }),
              h('div.score', null, h('b', null, `${fmt(result.score)}/${fmt(result.total)}`), h('span', null, `${pct}%`))
            )
          ),
          h('p.cheer', null, cheer),
          h('p.who', { dir: 'auto' }, `${state.name.trim()} · ${state.className}`),
          h('div.stats-row', null,
            h('div', null, h('b', null, String(right)), h('span', null, 'Correct ✓')),
            h('div', null, h('b', null, String(all.length - right)), h('span', null, 'Wrong ✗')),
            h('div', null, h('b', null, pct + '%'), h('span', null, 'Score'))
          ),
          h('p.desc', null, 'Your answers were saved. Scroll down to see the right answers 👇')
        ),
        cards,
        h('a.btn.block', { href: '#/' }, 'Back to the road ★')
      )
    );
    window.scrollTo(0, 0);
    if (pct >= 50) confetti();
  }

  route();
})();
