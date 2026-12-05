/* Admin side: sign-in, week switches, classes, quiz builder, responses/export and backups. */
(function () {
  const { h, starSvg, smallStarSvg, buildSky, buildGarland, toast } = window.Decor;
  const app = document.getElementById('app');
  buildSky();
  buildGarland(document.getElementById('garland'));

  let content = null;
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const questionsOf = (week) => week.sections.flatMap((s) => s.items.filter((i) => i.type === 'mcq' || i.type === 'tf'));
  const missingAnswer = (q) => q.correct === null || q.correct === undefined;

  async function api(url, opts = {}) {
    const res = await fetch(url, { credentials: 'same-origin', ...opts });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !url.endsWith('/login')) {
      renderLogin();
      throw new Error('Please sign in again.');
    }
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
  }
  const send = (method, url, body) =>
    api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

  /* ---------------- sign in ---------------- */
  function renderLogin() {
    document.body.className = '';
    const err = h('p.field-error', { hidden: true });
    const user = h('input.input', { id: 'u', autocomplete: 'username', autocapitalize: 'none', spellcheck: false, required: true });
    const pass = h('input.input', { id: 'p', type: 'password', autocomplete: 'current-password', required: true });
    const btn = h('button.btn.gold', { type: 'submit' }, 'Sign in ★');
    const form = h('form', {
      onsubmit: async (e) => {
        e.preventDefault();
        btn.disabled = true;
        err.hidden = true;
        try {
          await send('POST', '/api/admin/login', { username: user.value, password: pass.value });
          route();
        } catch (ex) {
          err.textContent = ex.message;
          err.hidden = false;
          btn.disabled = false;
        }
      },
    },
      h('label.field', { for: 'u' }, 'Username'), user,
      h('label.field', { for: 'p' }, 'Password'), pass,
      err,
      h('div.nav-row', null, h('a.back-link.dark', { href: '/' }, '‹ Home'), btn)
    );
    app.replaceChildren(
      h('div.admin-page', null,
        h('div.login-box', null,
          h('div.star-wrap', null, h('div.star-halo'), h('div', { html: starSvg('star-svg') })),
          h('div.card.head', null, h('h1', null, 'Admin sign in'), form)
        )
      )
    );
    user.focus();
  }

  /* ---------------- routing ---------------- */
  async function route() {
    const edit = location.hash.match(/^#\/edit\/([1-4])$/);
    try {
      content = await api('/api/admin/content');
    } catch {
      return;
    }
    if (edit) return renderBuilder(Number(edit[1]));
    const tab = (location.hash.match(/^#\/(weeks|classes|responses|backups)$/) || [])[1] || 'weeks';
    renderDashboard(tab);
  }
  window.addEventListener('hashchange', route);

  function adminBar(extra) {
    return h('div.admin-bar', null,
      h('span', { html: smallStarSvg('mini-star') }),
      h('span.brand', null, 'Kiahk Quizzes · Admin'),
      h('span.spacer'),
      extra,
      h('a.back-link', { href: '/', target: '_blank' }, 'Open site ↗'),
      h('button.back-link', {
        type: 'button',
        onclick: async () => {
          await send('POST', '/api/admin/logout', {});
          renderLogin();
        },
      }, 'Sign out')
    );
  }

  function renderDashboard(tab) {
    document.body.className = '';
    const tabs = [
      ['weeks', '🎄 Weeks'],
      ['classes', '🎓 Classes'],
      ['responses', '📋 Responses'],
      ['backups', '🛡️ Backups'],
    ];
    const body = h('div');
    app.replaceChildren(
      h('div.admin-page', null,
        adminBar(),
        h('nav.tabs', null, tabs.map(([id, label]) => h('a.tab' + (id === tab ? '.active' : ''), { href: '#/' + id }, label))),
        body
      )
    );
    ({ weeks: weeksTab, classes: classesTab, responses: responsesTab, backups: backupsTab })[tab](body);
  }

  /* ---------------- weeks tab ---------------- */
  function enableSwitch(n, onChange) {
    const week = content.weeks[n];
    const label = h('span', { class: week.enabled ? 'state-on' : 'state-off' }, week.enabled ? 'Open for everyone' : 'Closed (grey)');
    const input = h('input', {
      type: 'checkbox',
      checked: week.enabled,
      onchange: async (e) => {
        const enabled = e.target.checked;
        try {
          await send('PATCH', `/api/admin/weeks/${n}/enabled`, { enabled });
          week.enabled = enabled;
          label.textContent = enabled ? 'Open for everyone' : 'Closed (grey)';
          label.className = enabled ? 'state-on' : 'state-off';
          toast(`Week ${n} is now ${enabled ? 'open' : 'closed'}.`);
          if (onChange) onChange(enabled);
        } catch (ex) {
          e.target.checked = !enabled;
          toast(ex.message, true);
        }
      },
    });
    return h('label.switch', null, input, h('span.track'), label);
  }

  function weeksTab(body) {
    body.replaceChildren(
      h('div.week-cards', null,
        [1, 2, 3, 4].map((n) => {
          const week = content.weeks[n];
          const qs = questionsOf(week);
          const missing = qs.filter(missingAnswer).length;
          return h('div.card.week-card.week-' + n, null,
            h('h2', null, h('span.chip', null, 'Week ' + n), h('span', { dir: 'auto' }, week.title)),
            h('div.stats', null,
              h('span', null, `❓ ${qs.length} question${qs.length === 1 ? '' : 's'}`),
              h('span', null, `📨 ${content.responseCounts[n] || 0} response${content.responseCounts[n] === 1 ? '' : 's'}`)
            ),
            missing ? h('p.warn', null, `⚠ ${missing} question${missing === 1 ? ' has' : 's have'} no correct answer marked`) : null,
            !content.classes.length ? h('p.warn', null, '⚠ Add class names before opening a week') : null,
            h('div.row', null,
              enableSwitch(n),
              h('span.spacer'),
              h('a.btn.small', { href: '#/edit/' + n }, '✎ Edit quiz')
            )
          );
        })
      )
    );
  }

  /* ---------------- classes ---------------- */
  function classEditor(onSaved) {
    const chips = h('div.chips');
    const input = h('input.input', { placeholder: 'New class name, e.g. Grade 5 · خامسة ابتدائي', maxLength: 100, dir: 'auto' });
    const save = async (next) => {
      try {
        content.classes = await send('PUT', '/api/admin/classes', { classes: next });
        draw();
        if (onSaved) onSaved();
      } catch (ex) {
        toast(ex.message, true);
      }
    };
    const draw = () => {
      chips.replaceChildren(
        ...content.classes.map((c) =>
          h('span.class-chip', null, h('span', { dir: 'auto' }, c),
            h('button', {
              type: 'button', title: 'Remove', 'aria-label': 'Remove ' + c,
              onclick: () => {
                if (confirm(`Remove the class "${c}"? Old responses keep their class name.`)) save(content.classes.filter((x) => x !== c));
              },
            }, '×')
          )
        )
      );
      if (!content.classes.length) chips.appendChild(h('span.desc', null, 'No classes yet.'));
    };
    draw();
    const form = h('form.inline-form', {
      onsubmit: (e) => {
        e.preventDefault();
        const v = input.value.trim();
        if (!v) return;
        if (content.classes.includes(v)) return toast('That class is already there.', true);
        input.value = '';
        save([...content.classes, v]);
      },
    }, input, h('button.btn.small', { type: 'submit' }, '+ Add'));
    return h('div', null, chips, form);
  }

  function classesTab(body) {
    body.replaceChildren(
      h('div.card.head', null,
        h('h2', null, 'Class names · الفصول'),
        h('p.desc', null, 'These appear in the first (info) section of every week. Each student must pick one before starting.'),
        classEditor()
      )
    );
  }

  /* ---------------- responses ---------------- */
  async function responsesTab(body) {
    const weekSel = h('select.select', null, h('option', { value: '' }, 'All weeks'), [1, 2, 3, 4].map((n) => h('option', { value: n }, 'Week ' + n)));
    const classSel = h('select.select', null, h('option', { value: '' }, 'All classes'));
    const search = h('input.input', { placeholder: 'Search name…', dir: 'auto' });
    search.classList.add('search');
    const xlsx = h('a.btn.small', { href: '/api/admin/export.xlsx', download: '' }, '⬇ Excel');
    const csv = h('a.btn.small.light', { href: '/api/admin/export.csv', download: '' }, '⬇ CSV');
    const tableBox = h('div.table-wrap', null, h('div.spinner'));
    body.replaceChildren(
      h('div.card.head', null,
        h('h2', null, 'Responses'),
        h('p.desc', null, 'Every submitted quiz is kept permanently — nothing here can be deleted. Click a row to see the answers.'),
        h('div.toolbar-row', null, weekSel, classSel, search, h('span.spacer'), xlsx, csv),
        tableBox
      )
    );
    let all = [];
    try {
      all = await api('/api/admin/responses');
    } catch (ex) {
      tableBox.replaceChildren(h('p.empty', null, ex.message));
      return;
    }
    const classes = [...new Set(all.map((r) => r.className))].sort();
    classes.forEach((c) => classSel.appendChild(h('option', { value: c }, c)));

    const draw = () => {
      const wk = Number(weekSel.value) || null;
      const q = search.value.trim().toLowerCase();
      const list = all.filter((r) => (!wk || r.week === wk) && (!classSel.value || r.className === classSel.value) && (!q || r.name.toLowerCase().includes(q)));
      xlsx.href = '/api/admin/export.xlsx' + (wk ? '?week=' + wk : '');
      csv.href = '/api/admin/export.csv' + (wk ? '?week=' + wk : '');
      if (!list.length) return tableBox.replaceChildren(h('p.empty', null, 'No responses yet.'));
      const tbody = h('tbody');
      for (const r of list) {
        const pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
        const detail = h('tr.detail', { hidden: true },
          h('td', { colSpan: 6 },
            r.answers.map((a, i) =>
              h('div.answer-line', null,
                h('span', { class: a.isCorrect ? 'ok' : 'no' }, a.isCorrect ? '✓' : '✗'),
                h('span', { dir: 'auto' }, `${i + 1}. ${a.text} — `, h('b', null, a.answer || '(no answer)'),
                  !a.isCorrect && a.correctAnswer ? ` (correct: ${a.correctAnswer})` : '')
              )
            )
          )
        );
        tbody.append(
          h('tr.r-row', { onclick: () => (detail.hidden = !detail.hidden) },
            h('td', null, new Date(r.submittedAt).toLocaleString()),
            h('td', null, 'Week ' + r.week),
            h('td', { dir: 'auto' }, r.name),
            h('td', { dir: 'auto' }, r.className),
            h('td', null, h('b', null, `${r.score}/${r.total}`)),
            h('td', null, pct + '%')
          ),
          detail
        );
      }
      tableBox.replaceChildren(
        h('p.desc', null, `${list.length} response${list.length === 1 ? '' : 's'}`),
        h('table.resp', null,
          h('thead', null, h('tr', null, ['Date', 'Week', 'Name', 'Class', 'Score', '%'].map((t) => h('th', null, t)))),
          tbody
        )
      );
    };
    weekSel.onchange = classSel.onchange = draw;
    search.oninput = draw;
    draw();
  }

  /* ---------------- backups ---------------- */
  async function backupsTab(body) {
    const list = h('div.table-wrap', null, h('div.spinner'));
    const load = async () => {
      const data = await api('/api/admin/backups');
      if (!data.backups.length) return list.replaceChildren(h('p.empty', null, 'No backups yet.'));
      list.replaceChildren(
        h('table.resp', null,
          h('thead', null, h('tr', null, ['Day', 'Last updated', 'Size', ''].map((t) => h('th', null, t)))),
          h('tbody', null,
            data.backups.map((b) =>
              h('tr', null,
                h('td', null, h('b', null, b.day)),
                h('td', null, new Date(b.updatedAt).toLocaleString()),
                h('td', null, (b.size / 1024).toFixed(1) + ' KB'),
                h('td', null,
                  h('div.toolbar-row', null,
                    h('a.btn.small', { href: `/api/admin/backups/${b.day}/xlsx`, download: '' }, '⬇ Responses (Excel)'),
                    h('a.btn.small.light', { href: `/api/admin/backups/${b.day}`, download: '' }, '⬇ Full backup'),
                    h('button.btn.small.light', {
                      type: 'button',
                      onclick: async () => {
                        const typed = prompt(
                          `This replaces ALL quizzes, week switches and class names with the ones saved on ${b.day}.\n` +
                          'Responses are NOT affected. A copy of the current quizzes is saved first.\n\nType RESTORE to continue:'
                        );
                        if (typed === null) return;
                        try {
                          await send('POST', `/api/admin/backups/${b.day}/restore-quizzes`, { confirm: typed.trim() });
                          toast('Quizzes restored from ' + b.day);
                        } catch (ex) {
                          toast(ex.message, true);
                        }
                      },
                    }, '↺ Restore quizzes')
                  )
                )
              )
            )
          )
        )
      );
    };
    body.replaceChildren(
      h('div.card.head', null,
        h('h2', null, 'Daily backups 🛡️'),
        h('p.desc', null,
          'A full copy of everything (quizzes, classes and every response) is saved automatically every hour into that day’s backup. ' +
          'The last 30 days are kept, one file per day. Responses are never deleted by the app.\n\n' +
          'Tip: once a week, download the latest “Full backup” and keep it on your phone or Google Drive too.'
        ),
        h('div.toolbar-row', null,
          h('button.btn.small', {
            type: 'button',
            onclick: async () => {
              try {
                await send('POST', '/api/admin/backups', {});
                toast('Backup saved ✓');
                load();
              } catch (ex) {
                toast(ex.message, true);
              }
            },
          }, '🛡️ Back up now')
        ),
        list
      )
    );
    load().catch((ex) => list.replaceChildren(h('p.empty', null, ex.message)));
  }

  /* =========================================================
   *  Quiz builder
   * ========================================================= */
  async function prepareImage(file) {
    if (file.type === 'image/gif') return file; // keep animations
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
      return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.86));
    } catch {
      return file;
    }
  }

  function pickImage(done) {
    const input = h('input', { type: 'file', accept: 'image/*' });
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      toast('Uploading picture…');
      try {
        const blob = await prepareImage(file);
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': blob.type || 'image/jpeg' },
          body: blob,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Upload failed.');
        toast('Picture added ✓');
        done(data.name);
      } catch (ex) {
        toast(ex.message, true);
      }
    };
    input.click();
  }

  function renderBuilder(n) {
    document.body.className = 'week-' + n;
    const week = clone(content.weeks[n]);
    let current = week.sections.length - 1; // section new items go into
    const saveState = h('span.save-state', null, 'All changes saved ✓');
    let timer = null;
    let saving = false;
    let dirty = false;

    const setSave = (text, err) => {
      saveState.textContent = text;
      saveState.classList.toggle('err', !!err);
    };
    async function flush() {
      if (saving) {
        timer = setTimeout(flush, 300);
        return;
      }
      if (!dirty) return;
      saving = true;
      dirty = false;
      try {
        const saved = await send('PUT', `/api/admin/weeks/${n}`, week);
        content.weeks[n] = { ...saved, enabled: content.weeks[n].enabled };
        if (!dirty) setSave('All changes saved ✓');
      } catch (ex) {
        dirty = true;
        setSave('Not saved: ' + ex.message + ' — retrying…', true);
        timer = setTimeout(flush, 4000);
      }
      saving = false;
    }
    function changed() {
      dirty = true;
      setSave('Saving…');
      clearTimeout(timer);
      timer = setTimeout(flush, 700);
    }
    window.onbeforeunload = () => (dirty || saving ? 'Changes are still saving.' : undefined);

    const autosize = (ta) => {
      const fit = () => {
        ta.style.height = 'auto';
        ta.style.height = ta.scrollHeight + 'px';
      };
      ta.addEventListener('input', fit);
      requestAnimationFrame(fit);
      return ta;
    };
    const textArea = (obj, key, placeholder, cls = 'b-input') =>
      autosize(h('textarea.' + cls, { rows: 1, placeholder, value: obj[key] || '', dir: 'auto', oninput: (e) => { obj[key] = e.target.value; changed(); } }));
    const textInput = (obj, key, placeholder, cls = 'b-input') =>
      h('input.' + cls, { placeholder, value: obj[key] || '', dir: 'auto', oninput: (e) => { obj[key] = e.target.value; changed(); } });

    function imageBox(src, onRemove) {
      return h('div.img-box', null,
        h('img', { src: '/uploads/' + src, alt: '' }),
        h('button.icon-btn.del', { type: 'button', title: 'Remove picture', 'aria-label': 'Remove picture', onclick: onRemove }, '✕')
      );
    }

    /* ---- structural edits (they re-render) ---- */
    function edit(fn) {
      fn();
      changed();
      draw();
    }
    const newQuestion = (type) =>
      type === 'tf'
        ? { id: newId(), type: 'tf', text: '', image: '', correct: null, points: 1, required: true }
        : { id: newId(), type: 'mcq', text: '', image: '', options: ['', ''], correct: null, points: 1, required: true };

    function addItem(item) {
      edit(() => week.sections[current].items.push(item));
      requestAnimationFrame(() => {
        const el = document.getElementById('b-' + item.id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const f = el.querySelector('textarea, input');
          if (f) f.focus({ preventScroll: true });
        }
      });
    }

    function moveItem(si, ii, dir) {
      edit(() => {
        const items = week.sections[si].items;
        const [it] = items.splice(ii, 1);
        if (dir < 0 && ii === 0) week.sections[si - 1].items.push(it);
        else if (dir > 0 && ii === items.length) week.sections[si + 1].items.unshift(it);
        else items.splice(ii + dir, 0, it);
      });
    }

    /* ---- cards ---- */
    function headerCard() {
      return h('div.card.head.b-card', null,
        textInput(week, 'title', 'Quiz title', 'b-title'),
        textArea(week, 'description', 'Description (optional) — instructions, a verse…')
      );
    }

    function infoCard() {
      return h('div.card.b-card', null,
        h('span.section-tag', null, 'Info section · shown first'),
        h('p.desc', null, 'Every student must fill these two fields before starting. Class names are shared by all four weeks.'),
        h('label.field', null, 'Name ', h('span.req', null, '*')),
        h('input.input.preview-field', { placeholder: 'Student writes their name here', tabIndex: -1, 'aria-hidden': 'true' }),
        h('label.field', null, 'Class ', h('span.req', null, '*'), h('span.desc', null, ' — the choices:')),
        classEditor()
      );
    }

    function questionCard(item, si, ii, isFirst, isLast) {
      const typeSel = h('select.select.q-type', {
        value: item.type,
        onchange: (e) =>
          edit(() => {
            item.type = e.target.value;
            item.correct = null;
            if (item.type === 'mcq' && !Array.isArray(item.options)) item.options = ['', ''];
          }),
      },
        h('option', { value: 'mcq', selected: item.type === 'mcq' }, '◉ Multiple choice'),
        h('option', { value: 'tf', selected: item.type === 'tf' }, '✓✗ True / False')
      );

      let answerArea;
      if (item.type === 'mcq') {
        const group = 'correct-' + item.id;
        answerArea = h('div', null,
          item.options.map((opt, oi) =>
            h('div.opt-row', null,
              h('label.mark-correct' + (item.correct === oi ? '.on' : ''), { title: 'Mark as the correct answer' },
                h('input', { type: 'radio', name: group, checked: item.correct === oi, onchange: () => edit(() => (item.correct = oi)) }),
                item.correct === oi ? 'Correct' : ''
              ),
              h('input.b-input', {
                value: opt, placeholder: 'Option ' + (oi + 1), dir: 'auto',
                oninput: (e) => { item.options[oi] = e.target.value; changed(); },
              }),
              h('button.icon-btn.del', {
                type: 'button', title: 'Remove option', 'aria-label': 'Remove option', disabled: item.options.length <= 2,
                onclick: () =>
                  edit(() => {
                    item.options.splice(oi, 1);
                    if (item.correct === oi) item.correct = null;
                    else if (item.correct > oi) item.correct--;
                  }),
              }, '✕')
            )
          ),
          item.options.length < 12
            ? h('button.btn.small.light', { type: 'button', onclick: () => edit(() => item.options.push('')) }, '+ Add option')
            : null
        );
      } else {
        answerArea = h('div', null,
          h('p.desc', null, 'Choose the correct answer:'),
          h('div.tf-pick', null,
            h('button', { type: 'button', class: item.correct === true ? 'on' : '', onclick: () => edit(() => (item.correct = true)) }, '✓ True · صح'),
            h('button', { type: 'button', class: item.correct === false ? 'on' : '', onclick: () => edit(() => (item.correct = false)) }, '✗ False · خطأ')
          )
        );
      }

      const problems = [];
      if (!item.text.trim()) problems.push('Write the question');
      if (missingAnswer(item)) problems.push('mark the correct answer');
      if (item.type === 'mcq' && item.options.some((o) => !o.trim())) problems.push('fill in every option');

      return h('div.card.b-card', { id: 'b-' + item.id },
        h('div.q-top', null, textArea(item, 'text', 'Question'), typeSel),
        item.image
          ? imageBox(item.image, () => edit(() => (item.image = '')))
          : h('button.btn.small.light', { type: 'button', onclick: () => pickImage((name) => edit(() => (item.image = name))) }, '🖼 Add picture'),
        answerArea,
        problems.length ? h('p.missing', null, '⚠ ' + problems.join(', ') + '.') : null,
        h('div.q-footer', null,
          h('label.points', null, 'Points',
            h('input', { type: 'number', min: 0, max: 100, step: 0.5, value: item.points, oninput: (e) => { item.points = Number(e.target.value) || 0; changed(); } })
          ),
          h('label.switch', { title: 'Required' },
            h('input', { type: 'checkbox', checked: item.required, onchange: (e) => { item.required = e.target.checked; changed(); } }),
            h('span.track'), 'Required'
          ),
          itemButtons(item, si, ii, isFirst, isLast)
        )
      );
    }

    function imageCard(item, si, ii, isFirst, isLast) {
      return h('div.card.b-card', { id: 'b-' + item.id },
        h('span.section-tag', null, 'Picture'),
        h('div', null, imageBox(item.image, () => {
          if (confirm('Remove this picture block?')) edit(() => week.sections[si].items.splice(ii, 1));
        })),
        textInput(item, 'caption', 'Caption (optional)'),
        h('div.q-footer', null, h('span.spacer'), itemButtons(item, si, ii, isFirst, isLast))
      );
    }

    function itemButtons(item, si, ii, isFirst, isLast) {
      return [
        h('button.icon-btn', { type: 'button', title: 'Move up', 'aria-label': 'Move up', disabled: isFirst, onclick: () => moveItem(si, ii, -1) }, '↑'),
        h('button.icon-btn', { type: 'button', title: 'Move down', 'aria-label': 'Move down', disabled: isLast, onclick: () => moveItem(si, ii, 1) }, '↓'),
        h('button.icon-btn', {
          type: 'button', title: 'Duplicate', 'aria-label': 'Duplicate',
          onclick: () => edit(() => week.sections[si].items.splice(ii + 1, 0, { ...clone(item), id: newId() })),
        }, '⧉'),
        h('button.icon-btn.del', {
          type: 'button', title: 'Delete', 'aria-label': 'Delete',
          onclick: () => {
            if (confirm('Delete this question? (A copy stays in today’s backup.)')) edit(() => week.sections[si].items.splice(ii, 1));
          },
        }, '🗑'),
      ];
    }

    function sectionBlock(section, si) {
      const total = week.sections.length;
      const lastSection = si === total - 1;
      const block = h('div', { onfocusin: () => (current = si), onclick: () => (current = si) },
        h('div.b-section-head', null, `Section ${si + 1} of ${total}`),
        h('div.card.b-card', null,
          textInput(section, 'title', 'Section title (optional)', 'b-input'),
          textArea(section, 'description', 'Section description (optional)'),
          section.image
            ? imageBox(section.image, () => edit(() => (section.image = '')))
            : h('button.btn.small.light', { type: 'button', onclick: () => pickImage((name) => edit(() => (section.image = name))) }, '🖼 Add section picture'),
          h('div.q-footer', null,
            h('span.desc', null, total > 1 ? 'Each section is a separate page for students.' : ''),
            h('span.spacer'),
            h('button.icon-btn', {
              type: 'button', title: 'Move section up', 'aria-label': 'Move section up', disabled: si === 0,
              onclick: () => edit(() => week.sections.splice(si - 1, 0, week.sections.splice(si, 1)[0])),
            }, '↑'),
            h('button.icon-btn', {
              type: 'button', title: 'Move section down', 'aria-label': 'Move section down', disabled: lastSection,
              onclick: () => edit(() => week.sections.splice(si + 1, 0, week.sections.splice(si, 1)[0])),
            }, '↓'),
            h('button.icon-btn.del', {
              type: 'button', title: 'Delete section', 'aria-label': 'Delete section', disabled: total <= 1,
              onclick: () => {
                const msg = section.items.length
                  ? `Delete section ${si + 1} and its ${section.items.length} item(s)?`
                  : `Delete section ${si + 1}?`;
                if (confirm(msg)) edit(() => { week.sections.splice(si, 1); current = Math.min(current, week.sections.length - 1); });
              },
            }, '🗑')
          )
        ),
        section.items.map((it, ii) => {
          const isFirst = si === 0 && ii === 0;
          const isLast = lastSection && ii === section.items.length - 1;
          return it.type === 'image' ? imageCard(it, si, ii, isFirst, isLast) : questionCard(it, si, ii, isFirst, isLast);
        }),
        section.items.length ? null : h('p.desc.empty-section', null, 'Empty section — use the toolbar to add questions here.')
      );
      return block;
    }

    const toolbar = h('div.fab', { role: 'toolbar', 'aria-label': 'Add to quiz' },
      h('button', { type: 'button', title: 'Add multiple choice question', onclick: () => addItem(newQuestion('mcq')) }, h('span', null, '◉'), 'MCQ'),
      h('button', { type: 'button', title: 'Add true / false question', onclick: () => addItem(newQuestion('tf')) }, h('span', null, '✓✗'), 'T / F'),
      h('button', { type: 'button', title: 'Add picture', onclick: () => pickImage((name) => addItem({ id: newId(), type: 'image', image: name, caption: '' })) }, h('span', null, '🖼'), 'Picture'),
      h('button', {
        type: 'button', title: 'Add section',
        onclick: () => {
          edit(() => {
            week.sections.splice(current + 1, 0, { id: newId(), title: '', description: '', image: '', items: [] });
            current = current + 1;
          });
        },
      }, h('span', null, '▤'), 'Section')
    );

    const list = h('div');
    function draw() {
      list.replaceChildren(headerCard(), infoCard(), ...week.sections.map(sectionBlock));
    }

    app.replaceChildren(
      h('div.admin-page', null,
        h('div.builder-bar', null,
          h('a.back-link', { href: '#/weeks', onclick: () => flush() }, '‹ Weeks'),
          h('b', null, 'Week ' + n),
          saveState,
          h('span.spacer'),
          enableSwitch(n),
          h('a.back-link', { href: '/#/week/' + n, target: '_blank' }, '👁 Preview')
        ),
        list,
        toolbar
      )
    );
    draw();
  }

  /* ---------------- start ---------------- */
  (async () => {
    try {
      const me = await api('/api/admin/me');
      if (me.admin) route();
      else renderLogin();
    } catch {
      renderLogin();
    }
  })();
})();
