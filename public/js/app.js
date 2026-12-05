/* Student side: home screen with the four weeks, the quiz form, and the result. */
(function () {
  const { h, starSvg, smallStarSvg, buildSky, buildGarland, toast, confetti } = window.Decor;
  const app = document.getElementById('app');
  const AR_WEEK = ['الأسبوع الأول', 'الأسبوع الثاني', 'الأسبوع الثالث', 'الأسبوع الرابع'];

  buildSky();
  buildGarland(document.getElementById('garland'));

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

  /* ---------------- home ---------------- */
  async function renderHome() {
    document.body.className = '';
    app.replaceChildren(
      h('section.hero', null,
        h('div.star-wrap', null, h('div.star-rays'), h('div.star-halo'), h('div', { html: starSvg('star-svg') })),
        h('h1.title', null, h('span.rainbow', null, 'Kiahk Quizzes')),
        h('p.subtitle-ar', { lang: 'ar' }, 'مسابقات شهر كيهك'),
        h('p.verse', { lang: 'ar', dir: 'rtl' }, '«رَأَيْنَا نَجْمَهُ فِي الْمَشْرِقِ وَأَتَيْنَا لِنَسْجُدَ لَهُ» (مت ٢: ٢)')
      ),
      h('div.weeks', { id: 'weeks' }, h('div.spinner'))
    );
    let weeks;
    try {
      weeks = await api('/api/weeks');
    } catch (e) {
      document.getElementById('weeks').replaceChildren(h('p.footer-note', null, 'Could not load the weeks. Check your internet and refresh.'));
      return;
    }
    const list = document.getElementById('weeks');
    list.replaceChildren(
      ...weeks.map((w) => {
        const open = w.enabled;
        const inner = [
          h('span.string'),
          h('span.cap'),
          h('span.ball', null,
            h('span.wk', null, 'Week'),
            h('span.num', null, String(w.week)),
            h('span.ar', { lang: 'ar' }, AR_WEEK[w.week - 1])
          ),
          open
            ? h('span.state', null, 'Start ▸')
            : h('span.state', null, h('span', { html: '<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' }), ' Soon'),
        ];
        return open
          ? h('a.ornament.week-' + w.week, { href: '#/week/' + w.week, 'aria-label': `Week ${w.week} — open` }, inner)
          : h('div.ornament.locked.week-' + w.week, { 'aria-label': `Week ${w.week} — not open yet`, role: 'img' }, inner);
      })
    );
    app.appendChild(h('p.footer-note', null, '✦ Choose this week’s ornament to start the quiz ✦'));
  }

  /* ---------------- quiz ---------------- */
  function topbar(week) {
    return h('div.topbar', null,
      h('a.back-link', { href: '#/' }, '‹ Home'),
      h('span.spacer'),
      h('span', { html: smallStarSvg('mini-star') }),
      h('span.brand', null, 'Kiahk Quizzes')
    );
  }

  async function renderQuiz(n) {
    document.body.className = 'week-' + n;
    app.replaceChildren(h('div.form-page', null, topbar(n), h('div.spinner')));
    let data;
    try {
      data = await api('/api/weeks/' + n);
    } catch (e) {
      app.replaceChildren(
        h('div.form-page', null, topbar(n),
          h('div.card.head', null,
            h('h1', null, e.status === 403 ? 'This week is not open yet ⭐' : 'Oops!'),
            h('p.desc', null, e.message),
            h('p', null, h('a.btn', { href: '#/' }, 'Back home'))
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

    // Only sections that have something in them become pages.
    const sections = quiz.sections.filter((s) => s.title || s.description || s.image || s.items.length);
    const pages = 1 + sections.length;
    const questionCount = sections.reduce((t, s) => t + s.items.filter((i) => i.type !== 'image').length, 0);

    function headCard() {
      return h('div.card.head', null,
        data.preview ? h('p.warn-banner', null, 'Admin preview — this week is closed, so Submit will not work.') : null,
        h('h1', { dir: 'auto' }, quiz.title),
        quiz.description ? h('p.desc', { dir: 'auto' }, quiz.description) : null,
        h('p.desc', null, h('span.req', null, '*'), ' Required')
      );
    }

    function infoPage() {
      const nameInput = h('input.input', {
        id: 'student-name', type: 'text', maxLength: 80, autocomplete: 'name', dir: 'auto',
        placeholder: 'Your full name · اسمك بالكامل', value: state.name,
        oninput: (e) => { state.name = e.target.value; persist(); },
      });
      const classSelect = h('select.select', {
        id: 'student-class',
        onchange: (e) => { state.className = e.target.value; persist(); },
      },
        h('option', { value: '' }, 'Choose your class · اختار فصلك'),
        data.classes.map((c) => h('option', { value: c, selected: c === state.className }, c))
      );
      return [
        h('div.card.accent', { id: 'info-card' },
          h('h2', null, 'Who are you? ', h('span', { lang: 'ar' }, '· مين انت؟')),
          h('label.field', { for: 'student-name' }, 'Name · الاسم ', h('span.req', null, '*')),
          nameInput,
          h('label.field', { for: 'student-class' }, 'Class · الفصل ', h('span.req', null, '*')),
          classSelect,
          data.classes.length ? null : h('p.field-error', null, 'No classes have been added yet — please tell the servant.'),
          h('div.field-error', { id: 'info-error', hidden: true })
        ),
      ];
    }

    function questionCard(item, idx) {
      if (item.type === 'image') {
        return h('div.card', null,
          h('img.media', { src: '/uploads/' + item.image, alt: item.caption || 'Picture', loading: 'lazy' }),
          item.caption ? h('p.caption', { dir: 'auto' }, item.caption) : null
        );
      }
      const name = 'q-' + item.id;
      const choices = item.type === 'tf'
        ? [{ value: true, label: 'True · صح' }, { value: false, label: 'False · خطأ' }]
        : item.options.map((o, i) => ({ value: i, label: o }));
      const optsBox = h('div.options' + (item.type === 'tf' ? '.tf-options' : ''), { role: 'radiogroup' });
      const refresh = () => {
        [...optsBox.children].forEach((el, i) => el.classList.toggle('selected', state.answers[item.id] === choices[i].value));
      };
      choices.forEach((c) => {
        optsBox.appendChild(
          h('label.option', null,
            h('input', {
              type: 'radio', name, checked: state.answers[item.id] === c.value,
              onchange: () => {
                state.answers[item.id] = c.value;
                persist();
                refresh();
                card.classList.remove('invalid');
                card.querySelector('.field-error').hidden = true;
              },
            }),
            h('span.dot'),
            h('span', { dir: 'auto' }, c.label)
          )
        );
      });
      refresh();
      const card = h('div.card', { id: 'card-' + item.id },
        h('div.q-head', null,
          h('p.q-text', { dir: 'auto' }, `${idx}. ${item.text}`, item.required ? h('span.req', null, ' *') : null),
          h('span.q-points', null, `${item.points} ${item.points === 1 ? 'pt' : 'pts'}`)
        ),
        item.image ? h('img.media', { src: '/uploads/' + item.image, alt: '', loading: 'lazy' }) : null,
        optsBox,
        h('div.field-error', { hidden: true }, 'This question is required · السؤال ده مطلوب')
      );
      return card;
    }

    function numberOffset(sectionIndex) {
      let count = 0;
      for (let i = 0; i < sectionIndex; i++) count += sections[i].items.filter((x) => x.type !== 'image').length;
      return count;
    }

    function sectionPage(si) {
      const s = sections[si];
      const cards = [];
      if (s.title || s.description || s.image) {
        cards.push(
          h('div.card.accent', null,
            h('span.section-tag', null, `Section ${si + 1} of ${sections.length}`),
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
        return !msgs.length;
      }
      let firstBad = null;
      for (const it of sections[state.page - 1].items) {
        if (it.type === 'image' || !it.required) continue;
        if (state.answers[it.id] === undefined) {
          const card = document.getElementById('card-' + it.id);
          card.classList.add('invalid');
          card.querySelector('.field-error').hidden = false;
          firstBad = firstBad || card;
        }
      }
      if (firstBad) firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return !firstBad;
    }

    function draw() {
      const last = state.page === pages - 1;
      const submitBtn = h('button.btn.gold', { type: 'button', onclick: submit }, 'Submit ★');
      const body = state.page === 0 ? infoPage() : sectionPage(state.page - 1);
      app.replaceChildren(
        h('div.form-page', null,
          topbar(n),
          h('div.progress', { 'aria-hidden': 'true' }, h('div')),
          headCard(),
          body,
          state.page === 0 && questionCount === 0 ? h('div.card', null, h('p.desc', null, 'No questions have been added to this week yet.')) : null,
          h('div.nav-row', null,
            state.page > 0 ? h('button.btn.ghost', { type: 'button', onclick: () => go(-1) }, '‹ Back') : h('span'),
            last ? submitBtn : h('button.btn', { type: 'button', onclick: () => go(1) }, 'Next ›')
          )
        )
      );
      app.querySelector('.progress > div').style.width = ((state.page + 1) / pages) * 100 + '%';
    }

    function go(step) {
      if (step > 0 && !validatePage()) return;
      state.page = Math.max(0, Math.min(pages - 1, state.page + step));
      draw();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function submit(e) {
      if (!validatePage()) return;
      if (state.page === 0 && pages > 1) return go(1);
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
    const cheer = pct === 100 ? 'Perfect! Like the shining star! 🌟' : pct >= 80 ? 'Excellent! ممتاز 🎉' : pct >= 50 ? 'Well done! برافو 👏' : 'Good try — keep learning! 💪';
    const fmt = (v) => (Number.isInteger(v) ? v : v.toFixed(1));

    const cards = [];
    let num = 0;
    for (const s of sections) {
      if (s.title) cards.push(h('div.card.accent', null, h('h2', { dir: 'auto' }, s.title)));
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
              h('p.q-text', { dir: 'auto' }, `${num}. ${it.text}`),
              r.correct === null
                ? h('span.badge.na', null, 'Not graded')
                : r.isCorrect
                ? h('span.badge.ok', null, `✓ ${fmt(r.points)}/${fmt(r.points)}`)
                : h('span.badge.no', null, `✗ 0/${fmt(r.points)}`)
            ),
            it.image ? h('img.media', { src: '/uploads/' + it.image, alt: '', loading: 'lazy' }) : null,
            h('div.options' + (it.type === 'tf' ? '.tf-options' : ''), null,
              choices.map((c) => {
                const isPicked = r.answer === c.value;
                const isRight = r.correct === c.value;
                const cls = isRight ? '.correct' : isPicked ? '.wrong' : '';
                return h('div.option.result-opt' + cls, null,
                  h('span', { dir: 'auto' }, c.label),
                  isRight ? h('span.mark', null, isPicked ? '✓ Your answer' : '✓ Correct answer')
                    : isPicked ? h('span.mark', null, '✗ Your answer') : null
                );
              })
            ),
            r.answer === null || r.answer === undefined ? h('p.desc', null, 'You did not answer this one.') : null
          )
        );
      }
    }

    app.replaceChildren(
      h('div.form-page', null,
        topbar(n),
        h('div.card.head.score-card', null,
          h('h1', { dir: 'auto' }, quiz.title),
          h('div.score-star', null,
            h('div', { html: smallStarSvg() }),
            h('div.score', null, h('b', null, `${fmt(result.score)}/${fmt(result.total)}`), h('span', null, `${pct}%`))
          ),
          h('p.cheer', null, cheer),
          h('p.who', { dir: 'auto' }, `${state.name.trim()} · ${state.className}`),
          h('p.desc', null, 'Your answers were saved. Scroll down to see the correct answers.')
        ),
        cards,
        h('div.nav-row', null, h('span'), h('a.btn.gold', { href: '#/' }, 'Back home ★'))
      )
    );
    window.scrollTo(0, 0);
    if (pct >= 50) confetti();
  }

  route();
})();
