/* Pinta la rutina (un día a la vista) y conecta la interfaz con el estado guardado.
   Depende de: js/routine.js (Rutina.days), js/figures.js (Rutina.figure),
   js/icons.js (Rutina.icon) y js/store.js (Rutina.store). */
(function () {
  const { days, figure, icon, store } = Rutina;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = (day, i) => day.id + i;
  const byId = id => days.find(d => d.id === id);
  const short = { lunes: 'Lun', martes: 'Mar', miercoles: 'Mié' };
  const total = days.reduce((n, d) => n + d.exercises.length, 0);

  // Lunes, martes y miércoles son los días 1, 2 y 3 de getDay().
  const today = days[new Date().getDay() - 1];

  // Día inicial: el del enlace (#martes), el último que se miró, el de hoy o el primero.
  const fromHash = byId(location.hash.slice(1));
  let current = fromHash || byId(store.day) || today || days[0];

  const doneIn = (d, person = store.active) => d.exercises.filter((_, j) => store.isDoneBy(person, key(d, j))).length;
  const pips = (n, done) => `<span class="pips" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${i < done ? ' class="on"' : ''}></i>`).join('')}</span>`;

  /* ---------- Iconos fijos del HTML ---------- */
  $$('[data-icon]').forEach(el => { el.outerHTML = icon(el.dataset.icon); });

  /* ---------- Navegación de días (chips, barra inferior, semana) ---------- */

  function renderNav() {
    $('#day-chips').innerHTML = days.map(d => `
      <button type="button" class="chip-day plate-${d.plate}" data-day="${d.id}" aria-pressed="${d === current}">
        <span class="dot" aria-hidden="true"></span>${esc(d.name)}<span class="chip-count">${doneIn(d)}/${d.exercises.length}</span>
      </button>`).join('');

    $('#dock').innerHTML = days.map((d, i) => `
      <button type="button" class="dock-btn plate-${d.plate}" data-day="${d.id}" aria-pressed="${d === current}" aria-label="${esc(d.name)}, ${doneIn(d)} de ${d.exercises.length} hechos">
        <span class="disc" aria-hidden="true">D${i + 1}</span><span class="dock-name" aria-hidden="true">${short[d.id] || esc(d.name)}</span>
      </button>`).join('');

    $('#week').innerHTML = days.map((d, i) => {
      const n = doneIn(d);
      return `
      <li>
        <button type="button" class="week-row plate-${d.plate}${d === current ? ' is-current' : ''}" data-day="${d.id}">
          <span class="disc" aria-hidden="true">D${i + 1}</span>
          <span class="week-text"><span class="week-name">${esc(d.name)}${d === today ? '<span class="today">Hoy</span>' : ''}</span><span class="week-focus">${esc(d.focus)}</span></span>
          <span class="week-prog"><span class="week-count">${n === d.exercises.length ? 'Completo' : `${n}/${d.exercises.length}`}</span>${pips(d.exercises.length, n)}</span>
        </button>
      </li>`;
    }).join('');

    const week = days.reduce((s, d) => s + doneIn(d), 0);
    $('#week-total').textContent = `${week} de ${total}`;
  }

  /* ---------- Personas ---------- */

  function renderPeople() {
    const names = store.names();
    $$('#who [data-person]').forEach(b => {
      b.setAttribute('aria-pressed', String(+b.dataset.person === store.active));
      b.setAttribute('aria-label', names[+b.dataset.person]); // en móvil el nombre del inactivo se oculta
    });
    $$('[data-label]').forEach(el => { el.textContent = names[+el.dataset.label]; });
    $$('[data-initial]').forEach(el => { el.textContent = (names[+el.dataset.initial].trim()[0] || '?').toUpperCase(); });
    $$('[data-name]').forEach(inp => { if (document.activeElement !== inp) inp.value = names[+inp.dataset.name]; });

    $('#people').innerHTML = names.map((name, i) => {
      const n = days.reduce((s, d) => s + doneIn(d, i), 0);
      return `
      <li class="person${i === store.active ? ' is-active' : ''}">
        <span class="avatar avatar-lg" aria-hidden="true">${esc((name.trim()[0] || '?').toUpperCase())}</span>
        <span class="person-text"><span class="person-name">${esc(name)}</span><span class="person-meta">${n} de ${total} esta semana</span></span>
        ${i === store.active ? '<span class="tag-on">Entrenando</span>' : `<button type="button" class="pill-btn small" data-person="${i}">Cambiar</button>`}
      </li>`;
    }).join('');
  }

  /* ---------- Día actual ---------- */

  function renderDay(animate) {
    const d = current;
    document.body.dataset.plate = d.plate;
    $('#day-title').textContent = d.name;
    $('#day-focus').textContent = d.focus;

    const nuevo = d.exercises.filter(e => e.nuevo);
    $('#notice').innerHTML = nuevo.length ? `
      <div class="notice card">
        <span class="notice-ico">${icon('flame')}</span>
        <div><p class="notice-title">Nuevo en este día</p><p class="notice-text">${nuevo.map(e => esc(e.name)).join(', ')}. ${esc(nuevo[0].tip)}</p></div>
      </div>` : '';

    const grid = $('#ejercicios');
    grid.classList.toggle('is-entering', !!animate);
    grid.innerHTML = d.exercises.map((e, j) => {
      const k = key(d, j);
      return `
      <article class="ex card plate-${d.plate}${e.nuevo ? ' is-new' : ''}" data-k="${k}" style="--i:${j}">
        <div class="ex-top">
          <div class="ex-fig">${figure(e.fig)}</div>
          <div class="ex-head">
            <h3 class="ex-name" id="${k}-n">${esc(e.name)}</h3>
            ${e.nuevo ? '<span class="badge-new">Nuevo</span>' : ''}
            <p class="ex-tip">${esc(e.tip)}</p>
          </div>
        </div>
        <ul class="chips" aria-label="Detalles">
          <li class="chip mono" title="Series × repeticiones">${icon('barbell')}${esc(e.sets)}</li>
          <li class="chip mono" title="Descanso">${icon('timer')}${esc(e.rest)}</li>
          ${e.muscles.map(m => `<li class="chip">${esc(m)}</li>`).join('')}
        </ul>
        <div class="ex-foot">
          <div class="kg">
            <label for="kg-${k}">Peso</label>
            <div class="kg-field"><input id="kg-${k}" type="text" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="0" data-kg="${k}" aria-describedby="${k}-n"><span class="kg-unit" aria-hidden="true">kg</span></div>
          </div>
          <button class="done-btn" type="button" data-chk="${k}" aria-pressed="false" aria-label="Hecho: ${esc(e.name)}">
            <span class="done-ico">${icon('check')}</span><span class="done-text"></span>
          </button>
        </div>
      </article>`;
    }).join('');
    if (animate) {
      const last = grid.lastElementChild;
      const done = ev => { if (ev.target === last) { grid.classList.remove('is-entering'); grid.removeEventListener('animationend', done); } };
      grid.addEventListener('animationend', done);
    }

    setupFigures();
    refreshDay();
  }

  /* ---------- Figuras animadas ----------
     Se mueven solo si están en pantalla, el ejercicio no está hecho y no se ha pedido reducir movimiento.
     Cuando se paran por estar hechas o por reducir movimiento, vuelven a la postura inicial. */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const figObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => { e.target.dataset.visible = e.isIntersecting ? '1' : ''; syncFigure(e.target); }), { threshold: .35 })
    : null;

  function syncFigure(svg) {
    if (!svg.pauseAnimations) return;
    const card = svg.closest('.ex');
    const still = reduceMotion.matches || (card && card.classList.contains('is-done'));
    if (still) { svg.pauseAnimations(); svg.setCurrentTime(0); return; }
    if (svg.dataset.visible === '1' || !figObserver) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }

  function setupFigures() {
    if (figObserver) figObserver.disconnect();
    $$('#ejercicios svg.anim').forEach((svg, i) => {
      if (!svg.pauseAnimations) return;
      svg.pauseAnimations();
      svg.setCurrentTime(reduceMotion.matches ? 0 : i * .45); // desfase: no van todas a la vez
      if (figObserver) figObserver.observe(svg); else syncFigure(svg);
    });
  }
  reduceMotion.addEventListener('change', () => $$('#ejercicios svg.anim').forEach(syncFigure));

  function refreshCard(k) {
    const card = $(`.ex[data-k="${k}"]`);
    if (!card) return;
    const done = store.isDone(k);
    const was = card.classList.contains('is-done');
    card.classList.toggle('is-done', done);
    const fig = $('svg.anim', card);
    if (fig && was !== done) {
      if (!done && !reduceMotion.matches) fig.setCurrentTime(0);
      syncFigure(fig);
    }
    const b = $('.done-btn', card);
    b.setAttribute('aria-pressed', String(done));
    $('.done-text', b).textContent = done ? 'Hecho' : 'Marcar';
  }

  function refreshDay() {
    const d = current;
    d.exercises.forEach((_, j) => {
      const k = key(d, j);
      refreshCard(k);
      const inp = $(`[data-kg="${k}"]`);
      if (inp && document.activeElement !== inp) inp.value = store.kg(k);
    });
    const n = doneIn(d);
    $('#day-done').textContent = n;
    $('#day-done-label').textContent = n === d.exercises.length ? 'Día completo' : `de ${d.exercises.length} hechos`;
    $('.day-sum').classList.toggle('is-complete', n === d.exercises.length);
    renderNav();
    renderPeople();
  }

  function selectDay(id) {
    const d = byId(id);
    if (!d || d === current) return;
    current = d;
    store.setDay(d.id);
    history.replaceState(null, '', '#' + d.id);
    renderDay(true);
    if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  /* ---------- Eventos ---------- */

  document.addEventListener('click', ev => {
    const person = ev.target.closest('[data-person]');
    if (person) { store.setActive(+person.dataset.person); refreshDay(); return; }

    const day = ev.target.closest('[data-day]');
    if (day) { selectDay(day.dataset.day); return; }

    const chk = ev.target.closest('[data-chk]');
    if (chk) { store.toggleDone(chk.dataset.chk); refreshDay(); return; }
  });

  $('#ejercicios').addEventListener('input', ev => {
    const inp = ev.target.closest('[data-kg]');
    if (!inp) return;
    const clean = inp.value.replace(/[^\d.,]/g, '');
    if (clean !== inp.value) inp.value = clean;
    store.setKg(inp.dataset.kg, clean);
  });

  $('#reset-day').addEventListener('click', () => { store.clearDone(current.id); refreshDay(); });
  $('#reset-all').addEventListener('click', () => { store.clearDone(); refreshDay(); });

  $('#edit-names').addEventListener('click', ev => {
    const form = $('#names');
    const open = form.hidden;
    form.hidden = !open;
    ev.currentTarget.setAttribute('aria-expanded', String(open));
    if (open) $('#name-0').focus();
  });
  $('#names').addEventListener('input', ev => {
    const inp = ev.target.closest('[data-name]');
    if (!inp) return;
    store.setName(+inp.dataset.name, inp.value);
    renderPeople();
  });
  $('#names').addEventListener('submit', ev => ev.preventDefault());

  /* ---------- Tema: sigue al sistema hasta que se pulsa el botón ---------- */
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const effectiveTheme = () => store.theme === 'auto' ? (systemDark.matches ? 'dark' : 'light') : store.theme;

  function applyTheme() {
    const t = store.theme;
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
    // El icono muestra el tema aplicado: sol en claro, luna en oscuro.
    const dark = effectiveTheme() === 'dark';
    const btn = $('#theme');
    btn.innerHTML = icon(dark ? 'moon' : 'sun');
    btn.setAttribute('aria-label', dark ? 'Modo oscuro activo. Cambiar a modo claro' : 'Modo claro activo. Cambiar a modo oscuro');
    btn.title = dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  }
  $('#theme').addEventListener('click', () => {
    store.setTheme(effectiveTheme() === 'dark' ? 'light' : 'dark');
    applyTheme();
  });
  systemDark.addEventListener('change', applyTheme);
  applyTheme();

  window.addEventListener('hashchange', () => selectDay(location.hash.slice(1)));

  Rutina.onSaveError = () => {
    const s = $('#status');
    s.textContent = 'No se ha podido guardar en este navegador. Si estás en modo privado, los cambios se perderán al cerrar.';
    s.hidden = false;
  };

  renderDay(true);
})();
