/* TurmaMIX — aplicação */
(() => {
  'use strict';

  const app = document.getElementById('app');
  const dialog = document.getElementById('dialog');
  const toastEl = document.getElementById('toast');
  const confettiLayer = document.getElementById('confetti');
  const phaseChip = document.getElementById('phaseChip');

  const data = Store.load();
  const ui = {
    view: 'home',
    classId: null,
    query: '',
    setup: null,
    results: null,
    busy: false
  };

  let toastTimer = null;
  let autoTimer = null;
  let dialogConfirm = null;

  const MAX_STUDENTS = 60;

  const ICON = {
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-5h20v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const fmtDate = (iso) => {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const logoMark = (extra = '') => `<span class="logo-mark ${extra}" aria-hidden="true"><span class="logo-wheel"></span><span class="logo-hub"></span><span class="logo-pointer"></span></span>`;

  const currentClass = () => data.classes.find((c) => c.id === ui.classId) || null;

  function persist() {
    if (!Store.save(data)) toast('Não foi possível salvar os dados neste navegador.');
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  function setPhase(view) {
    const isDraw = view === 'draw' || view === 'results';
    document.body.dataset.phase = isDraw ? 'draw' : 'cadastro';
    document.body.dataset.view = view;
    const label = view === 'draw' ? 'Sorteio' : view === 'results' ? 'Resultado' : 'Cadastro';
    phaseChip.innerHTML = `<span class="phase-dot" aria-hidden="true"></span>${label}`;
  }

  function go(view, { resetSetup = false, size = null } = {}) {
    ui.view = view;
    const cls = currentClass();
    if (view !== 'home' && !cls) {
      ui.view = 'home';
      ui.classId = null;
    }
    if ((view === 'setup' || view === 'draw' || view === 'results') && cls) {
      if (view === 'setup') {
        if (resetSetup || !ui.setup || ui.setup.classId !== cls.id) initSetup(cls, size ?? 4);
      }
      if (view === 'draw' && !cls.activeSession) {
        ui.view = 'class';
      }
      if (view === 'results') {
        ui.results = ui.results || cls.lastSession;
        if (!ui.results) ui.view = 'class';
      }
    }
    setPhase(ui.view);
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function render() {
    const cls = currentClass();
    if (ui.view !== 'home' && !cls) ui.view = 'home';

    if (ui.view === 'home') renderHome();
    else if (ui.view === 'class') renderClass(cls);
    else if (ui.view === 'setup') renderSetup(cls);
    else if (ui.view === 'draw') renderDraw(cls);
    else if (ui.view === 'results') renderResults(cls);

    setPhase(ui.view);
    document.title = ui.view === 'home'
      ? 'TurmaMIX — Sorteio de grupos'
      : `${cls ? cls.name + ' · ' : ''}TurmaMIX`;
  }

  function rerenderKeepFocus() {
    const active = document.activeElement;
    const key = active && active.dataset ? active.dataset.focusKey : null;
    const pos = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
    render();
    if (key) {
      const el = document.querySelector(`[data-focus-key="${key}"]`);
      if (el) {
        el.focus({ preventScroll: true });
        if (pos !== null && typeof el.setSelectionRange === 'function') {
          try { el.setSelectionRange(pos, pos); } catch { /* ignore */ }
        }
      }
    }
  }

  /* ---------------- início ---------------- */

  function renderHome() {
    const cards = data.classes.map((c) => {
      const count = c.students.length;
      const active = c.activeSession ? '<span class="badge red">Sorteio em andamento</span>' : '';
      return `<article class="class-card">
        <div class="class-card-top">
          <span class="class-mini" aria-hidden="true"></span>
          <div style="display:flex;gap:2px">
            <button class="btn btn-icon danger" type="button" data-action="delete-class" data-id="${c.id}" aria-label="Excluir turma ${esc(c.name)}" title="Excluir turma">${ICON.trash}</button>
          </div>
        </div>
        <div>
          <h3>${esc(c.name)}</h3>
          <p class="class-meta">${esc([c.schoolYear, c.subject].filter(Boolean).join(' · ') || 'Sem série ou disciplina')}</p>
        </div>
        <div class="class-meta">${plural(count, 'aluno', 'alunos')}${c.lastDrawAt ? ` · último sorteio ${fmtDate(c.lastDrawAt)}` : ''} ${active}</div>
        <div class="class-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="open-class" data-id="${c.id}">Abrir</button>
        </div>
      </article>`;
    }).join('');

    app.innerHTML = `
      <section class="hero">
        <div>
          <p class="eyebrow">Sorteio de grupos</p>
          <h1>Divida a turma <span class="accent">girando</span> a roleta.</h1>
          <p class="lead">Cadastre a turma, marque os presentes e sorteie cada aluno para um grupo. Primeiro a roleta escolhe o aluno; depois, o grupo. Simples, visual e justo.</p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" type="button" data-action="new-class">${ICON.plus} Nova turma</button>
            <button class="btn btn-ghost btn-lg" type="button" data-action="help">Como funciona</button>
          </div>
          <div class="hero-stats">
            <div><strong>Até 60</strong>alunos por turma</div>
            <div><strong>Local</strong>dados salvos no navegador</div>
            <div><strong>Sem login</strong>pronto para usar</div>
          </div>
        </div>
        <div class="hero-art" aria-hidden="true">
          <div class="hero-chip c1"><span class="dot"></span>Primeiro o aluno</div>
          <div class="hero-chip c2"><span class="dot"></span>Depois o grupo</div>
          <div class="hero-chip c3"><span class="dot"></span>Todos participam</div>
          <div class="hero-wheel">
            <span class="wheel-pointer"></span>
            <div class="hero-rotor" id="heroRotor"></div>
          </div>
        </div>
      </section>

      <section aria-labelledby="classesTitle">
        <div class="section-head">
          <div>
            <h2 id="classesTitle">Minhas turmas</h2>
            <p>Tudo é salvo automaticamente neste dispositivo.</p>
          </div>
          ${data.classes.length ? `<button class="btn btn-soft btn-sm" type="button" data-action="new-class">${ICON.plus} Nova turma</button>` : ''}
        </div>
        <div class="class-grid">
          ${cards}
          <button class="class-card new" type="button" data-action="new-class">
            <span class="plus-circle" aria-hidden="true">+</span>
            <strong>${data.classes.length ? 'Criar outra turma' : 'Crie sua primeira turma'}</strong>
            <span>Cadastre os alunos e comece o sorteio</span>
          </button>
        </div>
        <div class="steps" aria-label="Como funciona">
          <div class="step">
            <span class="step-num">1</span>
            <h3>Cadastre a turma</h3>
            <p>Digite os nomes, cole uma lista ou importe um CSV. São aceitos até 60 alunos.</p>
          </div>
          <div class="step">
            <span class="step-num">2</span>
            <h3>Prepare o sorteio</h3>
            <p>Marque os presentes, defina o tamanho dos grupos e confira a distribuição.</p>
          </div>
          <div class="step">
            <span class="step-num">3</span>
            <h3>Gire as roletas</h3>
            <p>O aluno é sorteado, depois o grupo. Ao final, imprima ou copie o resultado.</p>
          </div>
        </div>
      </section>`;

    const rotor = document.getElementById('heroRotor');
    Wheel.draw(rotor, ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fabi', 'Gil', 'Hugo'], { colors: Wheel.BLUE });
  }

  /* ---------------- turma ---------------- */

  function filteredStudents(cls) {
    const q = norm(ui.query);
    const list = q ? cls.students.filter((s) => norm(s.name).includes(q)) : cls.students;
    return list;
  }

  function renderClass(cls) {
    if (!cls) return;
    const list = filteredStudents(cls);
    const rows = list.map((s, i) => {
      const realIndex = cls.students.indexOf(s) + 1;
      return `<div class="student-row">
        <span class="small muted" style="min-width:2.2ch;text-align:right">${realIndex}</span>
        <span class="student-name">${esc(s.name)}</span>
        <span class="student-actions">
          <button class="btn btn-icon" type="button" data-action="rename-student" data-id="${s.id}" aria-label="Renomear ${esc(s.name)}" title="Renomear">${ICON.pencil}</button>
          <button class="btn btn-icon danger" type="button" data-action="remove-student" data-id="${s.id}" aria-label="Remover ${esc(s.name)}" title="Remover">${ICON.trash}</button>
        </span>
      </div>`;
    }).join('');

    const session = cls.activeSession;
    const sessionBanner = session ? (() => {
      const placed = session.groups.reduce((sum, g) => sum + g.members.length, 0);
      const total = session.groups.reduce((sum, g) => sum + g.capacity, 0);
      return `<div class="banner">
        <div>
          <strong>Sorteio em andamento</strong>
          <p class="small muted">${placed} de ${total} alunos já têm grupo. Você pode continuar de onde parou.</p>
        </div>
        <div class="banner-actions">
          <button class="btn btn-primary btn-sm" type="button" data-action="resume-draw">Continuar sorteio</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="discard-session">Descartar</button>
        </div>
      </div>`;
    })() : '';

    const lastResult = cls.lastSession ? `<button class="btn btn-ghost btn-sm" type="button" data-action="view-last-result">Ver último resultado</button>` : '';

    app.innerHTML = `
      <div class="view-head">
        <div class="view-head-main">
          <button class="btn btn-ghost btn-sm back-btn" type="button" data-action="home">${ICON.back} Minhas turmas</button>
          <div class="title-row">
            <h1>${esc(cls.name)}</h1>
          </div>
          <p class="lead">${esc([cls.schoolYear, cls.subject].filter(Boolean).join(' · ') || 'Adicione os alunos para começar.')}</p>
        </div>
        <div class="draw-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-action="edit-class">${ICON.pencil} Editar</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="delete-class" data-id="${cls.id}">Excluir</button>
          <button class="btn btn-primary" type="button" data-action="setup" ${cls.students.length < 4 ? 'disabled title="Cadastre pelo menos 4 alunos"' : ''}>Sortear grupos</button>
        </div>
      </div>

      ${sessionBanner}

      <div class="stats-row">
        <span class="stat-chip"><strong>${cls.students.length}</strong> de ${MAX_STUDENTS} alunos</span>
        <span class="stat-chip"><strong>${plural(cls.students.length, 'nome', 'nomes')}</strong> cadastrados</span>
        ${lastResult}
      </div>

      <section class="panel panel-pad" aria-labelledby="studentsTitle">
        <div class="panel-head">
          <h2 id="studentsTitle">Alunos <span class="badge">${cls.students.length}</span></h2>
          <div class="toolbar">
            <button class="btn btn-primary btn-sm" type="button" data-action="add-student" ${cls.students.length >= MAX_STUDENTS ? 'disabled' : ''}>${ICON.plus} Adicionar</button>
            <button class="btn btn-soft btn-sm" type="button" data-action="paste-students" ${cls.students.length >= MAX_STUDENTS ? 'disabled' : ''}>Colar lista</button>
            <button class="btn btn-soft btn-sm" type="button" data-action="import-csv" ${cls.students.length >= MAX_STUDENTS ? 'disabled' : ''}>Importar CSV</button>
          </div>
        </div>

        ${cls.students.length > 8 ? `<div class="field" style="margin-bottom:12px">
          <input class="input" type="search" data-student-search data-focus-key="student-search" placeholder="Buscar aluno pelo nome" value="${esc(ui.query)}" aria-label="Buscar aluno pelo nome">
        </div>` : ''}

        ${cls.students.length === 0
          ? `<div class="list-empty"><strong>Nenhum aluno cadastrado</strong>Adicione um a um, cole uma lista ou importe um CSV.</div>`
          : list.length === 0
            ? `<div class="list-empty"><strong>Nenhum aluno encontrado</strong>Tente outro termo de busca.</div>`
            : `<div class="student-list">${rows}</div>`}

        <div class="panel-foot">
          <span class="small muted">${cls.students.length >= MAX_STUDENTS ? 'Limite de 60 alunos atingido.' : 'Os nomes ficam salvos apenas neste navegador.'}</span>
          <button class="btn btn-primary" type="button" data-action="setup" ${cls.students.length < 4 ? 'disabled' : ''}>Configurar sorteio</button>
        </div>
      </section>`;

    if (ui.query && cls.students.length > 8) {
      const search = document.querySelector('[data-student-search]');
      if (search) {
        search.focus();
        search.setSelectionRange(search.value.length, search.value.length);
      }
    }
  }

  /* ---------------- configuração ---------------- */

  function initSetup(cls, size = null) {
    const fallback = defaultGroupSize(cls.students.length);
    ui.setup = {
      classId: cls.id,
      size: clamp(Number(size) || fallback, 2, 12),
      strategy: 'redistribute',
      absent: new Set(),
      names: []
    };
  }

  function defaultGroupSize(n) {
    if (n >= 8) return 4;
    if (n >= 6) return 3;
    return 2;
  }

  function ensureSetup() {
    const cls = currentClass();
    if (!cls) return;
    if (!ui.setup || ui.setup.classId !== cls.id) initSetup(cls);
    const validIds = new Set(cls.students.map((s) => s.id));
    for (const id of Array.from(ui.setup.absent)) {
      if (!validIds.has(id)) ui.setup.absent.delete(id);
    }
    ui.setup.size = clamp(ui.setup.size, 2, 12);
  }

  function computePlan(N, k, strategy) {
    const out = {
      valid: false, reason: '', N, k,
      exact: false, redistribute: null, extra: null, chosen: null
    };
    if (N < 4) {
      out.reason = 'Marque pelo menos 4 alunos presentes para formar 2 grupos.';
      return out;
    }
    if (!Number.isInteger(k) || k < 2 || k > 12) {
      out.reason = 'Escolha um tamanho de grupo entre 2 e 12.';
      return out;
    }
    if (k > N) {
      out.reason = 'O tamanho do grupo é maior que o número de presentes.';
      return out;
    }

    const q = Math.floor(N / k);
    const r = N % k;
    let redistribute;

    if (r === 0) {
      out.exact = true;
      redistribute = { sizes: Array(q).fill(k), strategy: 'exact' };
    } else if (r <= q) {
      redistribute = {
        sizes: [...Array(r).fill(k + 1), ...Array(q - r).fill(k)],
        strategy: 'redistribute'
      };
    } else {
      const G = Math.ceil(N / k);
      const base = Math.floor(N / G);
      const rem = N % G;
      redistribute = {
        sizes: [...Array(rem).fill(base + 1), ...Array(G - rem).fill(base)],
        strategy: 'redistribute'
      };
    }

    out.redistribute = redistribute;
    if (!out.exact && r >= 2) {
      out.extra = { sizes: [...Array(q).fill(k), r], strategy: 'extra' };
    }

    if (out.exact) out.chosen = redistribute;
    else if (strategy === 'extra' && out.extra) out.chosen = out.extra;
    else out.chosen = redistribute;

    if (out.chosen.sizes.length < 2) {
      out.reason = 'Com esses valores só um grupo seria formado. Reduza o tamanho dos grupos ou marque mais alunos.';
      return out;
    }
    out.valid = true;
    return out;
  }

  function describeSizes(sizes) {
    if (!sizes || !sizes.length) return '';
    const counts = new Map();
    for (const s of sizes) counts.set(s, (counts.get(s) || 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([size, n]) => `${n} ${n === 1 ? 'grupo' : 'grupos'} de ${size}`)
      .join(' + ');
  }

  function sameSizes(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    const x = [...a].sort((m, n) => m - n);
    const y = [...b].sort((m, n) => m - n);
    return x.every((value, i) => value === y[i]);
  }

  function ensureNames(names, count) {
    const out = Array.isArray(names) ? names.slice(0, count) : [];
    while (out.length < count) out.push(`Grupo ${out.length + 1}`);
    return out;
  }

  function setupPlan() {
    const cls = currentClass();
    const present = cls.students.filter((s) => !ui.setup.absent.has(s.id));
    return computePlan(present.length, ui.setup.size, ui.setup.strategy);
  }

  function renderSetup(cls) {
    if (!cls) return;
    ensureSetup();
    const plan = setupPlan();
    if (ui.setup.strategy === 'extra' && !plan.extra) ui.setup.strategy = 'redistribute';
    const presentCount = plan.N;
    const absentCount = cls.students.filter((s) => ui.setup.absent.has(s.id)).length;
    const groupCount = plan.chosen ? plan.chosen.sizes.length : 0;
    ui.setup.names = ensureNames(ui.setup.names, groupCount);

    const presenceRows = cls.students.map((s, i) => {
      const absent = ui.setup.absent.has(s.id);
      return `<label class="student-row ${absent ? 'absent' : ''}" style="cursor:pointer">
        <span class="check">
          <input type="checkbox" data-presence="${s.id}" data-focus-key="presence-${s.id}" ${absent ? '' : 'checked'} aria-label="Presença de ${esc(s.name)}">
          ${ICON.check}
        </span>
        <span class="student-name">${esc(s.name)}</span>
        <span class="small muted">${absent ? 'Ausente' : 'Presente'}</span>
      </label>`;
    }).join('');

    const sizeChips = [2, 3, 4, 5].map((n) =>
      `<button class="chip" type="button" data-action="set-size" data-size="${n}" aria-pressed="${ui.setup.size === n}">${n}</button>`
    ).join('');

    let strategyBlock = '';
    if (plan.exact) {
      strategyBlock = `<div class="preview-note">${esc(describeSizes(plan.chosen.sizes))} — divisão exata, sem sobras.</div>`;
    } else if (plan.redistribute) {
      const extraSame = plan.extra && sameSizes(plan.extra.sizes, plan.redistribute.sizes);
      const showExtra = plan.extra && !extraSame;
      strategyBlock = `<div class="strategy-grid ${showExtra ? '' : 'single'}">
        <label class="strategy-card">
          <input type="radio" name="strategy" value="redistribute" data-strategy data-focus-key="strategy-redistribute" ${ui.setup.strategy !== 'extra' ? 'checked' : ''}>
          <strong>Distribuir igualmente</strong>
          <span>${esc(describeSizes(plan.redistribute.sizes))}</span>
        </label>
        ${showExtra ? `<label class="strategy-card">
          <input type="radio" name="strategy" value="extra" data-strategy data-focus-key="strategy-extra" ${ui.setup.strategy === 'extra' ? 'checked' : ''}>
          <strong>Grupo extra</strong>
          <span>${esc(describeSizes(plan.extra.sizes))}</span>
        </label>` : ''}
      </div>
      ${extraSame ? '<p class="form-hint">Nesta divisão, distribuir igualmente já é o mesmo que formar um grupo extra.</p>' : ''}`;
    }

    const namesBlock = plan.valid ? `<div class="group-names">
      ${ui.setup.names.map((name, i) => `<div class="name-row">
        <span class="name-index">${i + 1}</span>
        <input class="input" type="text" maxlength="40" value="${esc(name)}" data-group-name="${i}" data-focus-key="group-name-${i}" aria-label="Nome do grupo ${i + 1}">
      </div>`).join('')}
    </div>` : '';

    const summary = plan.valid
      ? `<div class="preview-stat"><strong>${plan.chosen.sizes.length}</strong><span>${plan.chosen.sizes.length === 1 ? 'grupo' : 'grupos'}</span></div>
         <p class="small muted">${esc(describeSizes(plan.chosen.sizes))}</p>
         <div class="size-chips">${plan.chosen.sizes.map((s) => `<span class="size-chip">${s} alunos</span>`).join('')}</div>`
      : `<div class="preview-note error">${esc(plan.reason)}</div>`;

    app.innerHTML = `
      <div class="view-head">
        <div class="view-head-main">
          <button class="btn btn-ghost btn-sm back-btn" type="button" data-action="open-class" data-id="${cls.id}">${ICON.back} ${esc(cls.name)}</button>
          <p class="eyebrow">Configurar sorteio</p>
          <h1>Quantos alunos por grupo?</h1>
          <p class="lead">Confira os presentes, escolha o tamanho e ajuste os nomes. A roleta fará o resto.</p>
        </div>
      </div>

      <div class="setup-grid">
        <section class="panel panel-pad" aria-label="Configuração do sorteio">
          <div class="form-section">
            <div class="form-label">
              <span>1. Presença</span>
              <span class="badge">${presentCount} de ${cls.students.length}</span>
            </div>
            <div class="toolbar" style="margin-bottom:10px">
              <button class="btn btn-soft btn-sm" type="button" data-action="presence-all">Marcar todos</button>
              <button class="btn btn-soft btn-sm" type="button" data-action="presence-none">Desmarcar todos</button>
            </div>
            <div class="student-list" style="max-height:290px;overflow:auto;padding-right:4px">${presenceRows || '<div class="list-empty">Nenhum aluno cadastrado.</div>'}</div>
            <p class="form-hint">${absentCount ? `${plural(absentCount, 'aluno ausente', 'alunos ausentes')} não participará do sorteio.` : 'Todos os alunos estão marcados como presentes.'}</p>
          </div>

          <div class="form-section">
            <div class="form-label"><span>2. Tamanho dos grupos</span></div>
            <div class="size-control">
              <button class="btn btn-soft btn-icon" type="button" data-action="size-dec" aria-label="Diminuir tamanho">${ICON.left}</button>
              <div class="size-value"><input type="number" min="2" max="12" value="${ui.setup.size}" data-setup-size data-focus-key="setup-size" aria-label="Tamanho dos grupos"></div>
              <button class="btn btn-soft btn-icon" type="button" data-action="size-inc" aria-label="Aumentar tamanho">${ICON.right}</button>
              <div class="chips" style="margin-left:6px">${sizeChips}</div>
            </div>
            <p class="form-hint">Entre 2 e 12 alunos por grupo. A prévia ao lado mostra a distribuição.</p>
          </div>

          ${plan.exact || plan.redistribute ? `<div class="form-section">
            <div class="form-label"><span>3. Como tratar a sobra</span></div>
            ${strategyBlock}
          </div>` : ''}

          <div class="form-section">
            <div class="form-label">
              <span>4. Nomes dos grupos</span>
              ${groupCount ? `<span class="small muted">${plural(groupCount, 'grupo', 'grupos')}</span>` : ''}
            </div>
            ${namesBlock || '<p class="form-hint">Os nomes aparecem quando a distribuição estiver válida.</p>'}
          </div>
        </section>

        <aside class="preview panel panel-pad">
          <p class="eyebrow">Prévia</p>
          ${summary}
          ${absentCount && plan.valid ? `<p class="preview-note warn" style="margin-top:14px">${plural(absentCount, 'ausente ficará', 'ausentes ficarão')} fora do sorteio.</p>` : ''}
          ${plan.valid && plan.chosen.sizes.length >= 2 ? '' : ''}
          <button class="btn btn-primary btn-block btn-lg" type="button" data-action="start-draw" ${plan.valid ? '' : 'disabled'}>Começar sorteio</button>
          <p class="form-hint" style="text-align:center">${plan.valid ? 'O sorteio é salvo automaticamente.' : 'Ajuste a configuração para continuar.'}</p>
        </aside>
      </div>`;
  }

  /* ---------------- sorteio ---------------- */

  function eligibleGroups(session) {
    return session.groups.filter((g) => g.members.length < g.capacity);
  }

  function drawTotals(session) {
    const total = session.groups.reduce((sum, g) => sum + g.capacity, 0);
    const placed = session.groups.reduce((sum, g) => sum + g.members.length, 0);
    return { total, placed };
  }

  function renderDraw(cls) {
    const session = cls && cls.activeSession;
    if (!session) {
      go('class');
      return;
    }
    const { total, placed } = drawTotals(session);
    if (placed >= total && !session.pendingStudentId) {
      finishDraw();
      return;
    }

    const phase = session.pendingStudentId ? 'group' : 'student';
    const pending = session.pendingStudentId ? cls.students.find((s) => s.id === session.pendingStudentId) : null;
    const remainingStudents = session.remaining
      .map((id) => cls.students.find((s) => s.id === id))
      .filter(Boolean);
    const groupsWithSpace = eligibleGroups(session);
    const recentGroupId = session.lastPlacement ? session.lastPlacement.groupId : null;

    const studentItems = remainingStudents.map((s) => s.name);
    const groupItems = groupsWithSpace.map((g) => g.name);
    const items = phase === 'student' ? studentItems : groupItems;
    const colors = phase === 'student'
      ? Wheel.PALETTE
      : groupsWithSpace.map((g) => g.color);

    const remainingMarkup = remainingStudents.length
      ? remainingStudents.map((s, i) => `<div class="remaining-item"><span class="idx">${i + 1}</span><span>${esc(s.name)}</span></div>`).join('')
      : '<div class="group-empty">Todos os alunos já têm grupo.</div>';

    const groupsMarkup = session.groups.map((g) => {
      const full = g.members.length >= g.capacity;
      return `<div class="group-card ${full ? 'full' : ''} ${g.id === recentGroupId ? 'recent' : ''}" style="--g:${g.color}">
        <div class="group-card-head">
          <h3><span class="group-dot" aria-hidden="true"></span>${esc(g.name)}</h3>
          <span class="group-count">${g.members.length}/${g.capacity}${full ? ' · cheio' : ''}</span>
        </div>
        <div class="group-members">
          ${g.members.length ? g.members.map((m) => `<span class="member-chip">${esc(m.name)}</span>`).join('') : '<span class="group-empty">Sem integrantes</span>'}
        </div>
      </div>`;
    }).join('');

    const status = phase === 'student'
      ? (remainingStudents.length === 1
          ? 'Falta apenas um aluno. Gire a roleta de alunos.'
          : `Gire a roleta de alunos. ${plural(remainingStudents.length, 'nome resta', 'nomes restam')} sem grupo.`)
      : `${esc(pending ? pending.name : 'Aluno')} foi sorteado. Gire a roleta de grupos com vaga.`;

    const buttonLabel = phase === 'student'
      ? 'Girar aluno'
      : groupsWithSpace.length === 1 ? 'Última vaga…' : 'Girar grupo';
    const autoLast = phase === 'group' && groupsWithSpace.length === 1;

    const selected = pending ? `<div class="selected-card"><span class="label">Aluno sorteado</span><span class="name">${esc(pending.name)}</span></div>` : '';

    const last = session.lastPlacement
      ? `<span class="last-placement"><strong>${esc(session.lastPlacement.studentName)}</strong> entrou em <strong>${esc(session.lastPlacement.groupName)}</strong></span>`
      : '';

    app.innerHTML = `
      <div class="draw-head">
        <div>
          <p class="eyebrow">Sorteio em andamento</p>
          <h1>${esc(cls.name)}</h1>
          <p>${placed} de ${total} alunos distribuídos · salvo automaticamente</p>
        </div>
        <div class="draw-actions">
          <button class="btn btn-ghost btn-sm" type="button" data-action="restart-draw">Reiniciar</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="leave-draw">Sair e continuar depois</button>
        </div>
      </div>

      <div class="draw-grid">
        <aside class="draw-panel panel-remaining">
          <h2>Restantes <span>${remainingStudents.length}</span></h2>
          <div class="remaining-list">${remainingMarkup}</div>
          ${selected}
        </aside>

        <section class="wheel-stage" aria-label="Roleta">
          <span class="wheel-caption">${phase === 'student' ? 'Roleta de alunos' : 'Roleta de grupos'}</span>
          <div class="wheel-shell">
            <span class="wheel-pointer" aria-hidden="true"></span>
            <div class="wheel-rotor" id="drawRotor"></div>
            <div class="wheel-hub">${logoMark('sm')}</div>
          </div>
          <button class="btn btn-primary btn-spin ${phase === 'group' ? 'is-group' : ''}" type="button" data-action="spin" ${autoLast ? 'disabled' : ''}>${buttonLabel}</button>
          <p class="draw-status" id="drawStatus" aria-live="polite"><strong>${phase === 'student' ? 'Roleta de alunos' : 'Roleta de grupos'}</strong><br>${status}</p>
          ${last}
        </section>

        <aside class="draw-panel panel-groups">
          <h2>Grupos <span>${session.groups.length}</span></h2>
          <div class="group-list">${groupsMarkup}</div>
        </aside>
      </div>`;

    const rotor = document.getElementById('drawRotor');
    if (rotor) Wheel.draw(rotor, items, { colors });

    if (phase === 'group' && groupsWithSpace.length === 1) {
      scheduleAutoPlace(session, groupsWithSpace[0].id);
    }
  }

  function scheduleAutoPlace(session, groupId) {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      const cls = currentClass();
      if (ui.view !== 'draw' || !cls || cls.activeSession !== session || !session.pendingStudentId) return;
      toast('Só resta uma vaga: alocação automática.');
      placePending(groupId);
    }, 1100);
  }

  async function spinDraw() {
    const cls = currentClass();
    const session = cls && cls.activeSession;
    if (!session || ui.busy) return;

    const phase = session.pendingStudentId ? 'group' : 'student';
    const remainingStudents = session.remaining.map((id) => cls.students.find((s) => s.id === id)).filter(Boolean);
    const groupsWithSpace = eligibleGroups(session);
    const items = phase === 'student' ? remainingStudents : groupsWithSpace;
    if (!items.length) return;
    if (phase === 'group' && groupsWithSpace.length === 1) return;

    const button = document.querySelector('[data-action="spin"]');
    if (button) {
      button.disabled = true;
      button.textContent = 'Girando…';
    }
    ui.busy = true;

    const index = Wheel.randomIndex(items.length);
    const winner = items[index];
    const rotor = document.getElementById('drawRotor');
    const duration = phase === 'student' ? 4600 : 3400;
    if (rotor) await Wheel.spin(rotor, index, items.length, duration);
    else await new Promise((resolve) => setTimeout(resolve, 500));

    const still = currentClass();
    if (ui.view !== 'draw' || !still || still.activeSession !== session) {
      ui.busy = false;
      return;
    }

    if (phase === 'student') {
      session.remaining = session.remaining.filter((id) => id !== winner.id);
      session.pendingStudentId = winner.id;
      persist();
      ui.busy = false;
      const space = eligibleGroups(session);
      if (space.length === 1) {
        scheduleAutoPlace(session, space[0].id);
      }
      renderDraw(still);
    } else {
      placePending(winner.id);
    }
  }

  function placePending(groupId) {
    clearTimeout(autoTimer);
    const cls = currentClass();
    const session = cls && cls.activeSession;
    if (!session || !session.pendingStudentId) return;

    const group = session.groups.find((g) => g.id === groupId);
    const student = cls.students.find((s) => s.id === session.pendingStudentId);
    if (!group || !student) return;
    if (group.members.length >= group.capacity) {
      toast('Esse grupo já está cheio. Gire novamente.');
      return;
    }

    group.members.push({ studentId: student.id, name: student.name, assignedAt: Store.nowIso() });
    session.pendingStudentId = null;
    session.lastPlacement = {
      studentName: student.name,
      groupName: group.name,
      groupId: group.id,
      at: Store.nowIso()
    };
    persist();
    ui.busy = false;
    confetti(26);

    const { total, placed } = drawTotals(session);
    if (placed >= total) {
      finishDraw();
    } else {
      renderDraw(cls);
    }
  }

  function finishDraw() {
    clearTimeout(autoTimer);
    const cls = currentClass();
    const session = cls && cls.activeSession;
    if (!session) return;
    const finishedAt = Store.nowIso();
    session.finishedAt = finishedAt;
    session.status = 'completed';
    cls.lastSession = JSON.parse(JSON.stringify(session));
    cls.lastDrawAt = finishedAt;
    cls.updatedAt = finishedAt;
    delete cls.activeSession;
    ui.results = cls.lastSession;
    ui.busy = false;
    persist();
    go('results');
    confetti(90);
  }

  /* ---------------- resultados ---------------- */

  function resultText(cls, session) {
    const lines = [];
    lines.push(`TurmaMIX — ${cls.name}`);
    if (session.finishedAt) lines.push(`Sorteio de ${fmtDate(session.finishedAt)}`);
    lines.push('');
    for (const g of session.groups) {
      lines.push(`${g.name} (${g.members.length})`);
      for (const m of g.members) lines.push(`- ${m.name}`);
      lines.push('');
    }
    return lines.join('\n').trim();
  }

  function renderResults(cls) {
    const session = ui.results || (cls && cls.lastSession);
    if (!cls || !session) {
      go('class');
      return;
    }

    const cards = session.groups.map((g) => `<article class="result-card" style="--g:${g.color}">
      <header>
        <span class="group-dot" aria-hidden="true"></span>
        <h3>${esc(g.name)}</h3>
        <span class="group-count">${g.members.length}</span>
      </header>
      <ul>${g.members.map((m) => `<li>${esc(m.name)}</li>`).join('') || '<li>Sem integrantes</li>'}</ul>
    </article>`).join('');

    app.innerHTML = `
      <div class="results-view">
        <div class="print-header"><strong>TurmaMIX</strong><span>${esc(cls.name)} · ${session.finishedAt ? fmtDate(session.finishedAt) : ''}</span></div>
        <header class="results-head">
          <p class="eyebrow">Resultado do sorteio</p>
          <h1>Grupos de ${esc(cls.name)}</h1>
          <p>${plural(session.groups.length, 'grupo formado', 'grupos formados')} · ${plural(session.groups.reduce((n, g) => n + g.members.length, 0), 'aluno', 'alunos')}${session.finishedAt ? ` · ${fmtDate(session.finishedAt)}` : ''}</p>
        </header>

        <div class="results-grid">${cards}</div>

        <div class="results-actions no-print">
          <button class="btn btn-primary" type="button" data-action="print">${ICON.print} Imprimir/PDF</button>
          <button class="btn btn-soft" type="button" data-action="copy">${ICON.copy} Copiar texto</button>
          <button class="btn btn-soft" type="button" data-action="new-activity">Nova atividade</button>
          <button class="btn btn-ghost" type="button" data-action="open-class" data-id="${cls.id}">Voltar à turma</button>
        </div>
      </div>`;
  }

  async function copyResult() {
    const cls = currentClass();
    const session = ui.results || (cls && cls.lastSession);
    if (!cls || !session) return;
    const text = resultText(cls, session);
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, reject) => setTimeout(() => reject(new Error('clipboard-timeout')), 1500))
      ]);
      toast('Resultado copiado!');
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try { document.execCommand('copy'); toast('Resultado copiado!'); }
      catch { toast('Não foi possível copiar automaticamente.'); }
      area.remove();
    }
  }

  /* ---------------- confete ---------------- */

  function confetti(amount = 40) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#f43f5e', '#fb923c', '#fbbf24', '#22c55e', '#38bdf8', '#a855f7'];
    for (let i = 0; i < amount; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 220}px`);
      piece.style.setProperty('--rot', `${Math.random() * 900 - 450}deg`);
      piece.style.setProperty('--dur', `${1.1 + Math.random() * 0.9}s`);
      piece.style.animationDelay = `${Math.random() * 0.25}s`;
      confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 2600);
    }
  }

  /* ---------------- diálogos ---------------- */

  function openDialog(html) {
    dialog.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    const first = dialog.querySelector('input:not([type="hidden"]), textarea');
    if (first) setTimeout(() => { first.focus(); first.select?.(); }, 40);
  }

  function closeDialog() {
    if (dialog.open) dialog.close();
    dialog.innerHTML = '';
    dialogConfirm = null;
  }

  function setDialogError(message) {
    const el = dialog.querySelector('[data-error]');
    if (el) el.textContent = message;
  }

  function openConfirm({ title, message, confirmLabel = 'Confirmar', danger = false, requireText = null, onConfirm }) {
    dialogConfirm = { onConfirm, requireText };
    openDialog(`<form class="dialog-form" data-submit="confirm-dialog" novalidate>
      <div class="dialog-head">
        <div><h2>${esc(title)}</h2><p>${message}</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      ${requireText ? `<div class="field">
        <label for="confirmText">Digite <strong>${esc(requireText)}</strong> para confirmar</label>
        <input class="input" id="confirmText" name="confirmText" autocomplete="off" maxlength="80">
      </div>` : ''}
      <p class="dialog-error" data-error></p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-action="close-dialog">Cancelar</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="submit">${esc(confirmLabel)}</button>
      </div>
    </form>`);
  }

  function openNewClass() {
    openDialog(`<form class="dialog-form" data-submit="new-class" novalidate>
      <div class="dialog-head">
        <div><h2>Nova turma</h2><p>Dê um nome para identificar a turma.</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      <div class="field">
        <label for="ncName">Nome da turma</label>
        <input class="input" id="ncName" name="name" maxlength="80" placeholder="Ex.: 9º ano A" autocomplete="off">
      </div>
      <div class="field">
        <label for="ncYear">Série ou ano <span class="muted">(opcional)</span></label>
        <input class="input" id="ncYear" name="schoolYear" maxlength="60" placeholder="Ex.: 9º ano" autocomplete="off">
      </div>
      <div class="field">
        <label for="ncSubject">Disciplina <span class="muted">(opcional)</span></label>
        <input class="input" id="ncSubject" name="subject" maxlength="60" placeholder="Ex.: Matemática" autocomplete="off">
      </div>
      <p class="dialog-error" data-error></p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-action="close-dialog">Cancelar</button>
        <button class="btn btn-primary" type="submit">Criar turma</button>
      </div>
    </form>`);
  }

  function openEditClass(cls) {
    openDialog(`<form class="dialog-form" data-submit="edit-class" novalidate>
      <div class="dialog-head">
        <div><h2>Editar turma</h2><p>Atualize os dados de identificação.</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      <div class="field">
        <label for="ecName">Nome da turma</label>
        <input class="input" id="ecName" name="name" maxlength="80" value="${esc(cls.name)}" autocomplete="off">
      </div>
      <div class="field">
        <label for="ecYear">Série ou ano</label>
        <input class="input" id="ecYear" name="schoolYear" maxlength="60" value="${esc(cls.schoolYear)}" autocomplete="off">
      </div>
      <div class="field">
        <label for="ecSubject">Disciplina</label>
        <input class="input" id="ecSubject" name="subject" maxlength="60" value="${esc(cls.subject)}" autocomplete="off">
      </div>
      <p class="dialog-error" data-error></p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-action="close-dialog">Cancelar</button>
        <button class="btn btn-primary" type="submit">Salvar</button>
      </div>
    </form>`);
  }

  function openAddStudent(limitReached) {
    if (limitReached) {
      toast('Limite de 60 alunos por turma.');
      return;
    }
    openDialog(`<form class="dialog-form" data-submit="add-student" novalidate>
      <div class="dialog-head">
        <div><h2>Adicionar aluno</h2><p>Digite o nome completo do aluno.</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      <div class="field">
        <label for="asName">Nome</label>
        <input class="input" id="asName" name="name" maxlength="80" placeholder="Ex.: Ana Souza" autocomplete="off">
      </div>
      <p class="dialog-error" data-error></p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-action="close-dialog">Cancelar</button>
        <button class="btn btn-primary" type="submit">Adicionar</button>
      </div>
    </form>`);
  }

  function openPasteStudents(limitReached) {
    if (limitReached) {
      toast('Limite de 60 alunos por turma.');
      return;
    }
    openDialog(`<form class="dialog-form" data-submit="paste-students" novalidate>
      <div class="dialog-head">
        <div><h2>Colar lista de alunos</h2><p>Uma linha por aluno. Nomes repetidos são ignorados.</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      <div class="field">
        <label for="psList">Lista</label>
        <textarea class="input" id="psList" name="list" placeholder="Ana Souza&#10;Bruno Lima&#10;Carla Dias"></textarea>
        <div class="hint" data-paste-count>0 nomes detectados</div>
      </div>
      <p class="dialog-error" data-error></p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-action="close-dialog">Cancelar</button>
        <button class="btn btn-primary" type="submit">Adicionar à turma</button>
      </div>
    </form>`);
  }

  function openRenameStudent(student) {
    openDialog(`<form class="dialog-form" data-submit="rename-student" data-id="${student.id}" novalidate>
      <div class="dialog-head">
        <div><h2>Renomear aluno</h2><p>O novo nome será usado nos próximos sorteios.</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      <div class="field">
        <label for="rsName">Nome</label>
        <input class="input" id="rsName" name="name" maxlength="80" value="${esc(student.name)}" autocomplete="off">
      </div>
      <p class="dialog-error" data-error></p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" type="button" data-action="close-dialog">Cancelar</button>
        <button class="btn btn-primary" type="submit">Salvar nome</button>
      </div>
    </form>`);
  }

  function openHelp() {
    openDialog(`<div class="dialog-form">
      <div class="dialog-head">
        <div><h2>Como funciona</h2><p>O sorteio acontece em três momentos.</p></div>
        <button class="dialog-x" type="button" data-action="close-dialog" aria-label="Fechar">×</button>
      </div>
      <div class="dialog-help">
        <ol>
          <li><strong>Cadastre a turma.</strong> Adicione os alunos manualmente, cole uma lista ou importe um CSV. O limite é de 60 alunos por turma.</li>
          <li><strong>Prepare o sorteio.</strong> Marque os presentes, escolha o tamanho dos grupos e confira a distribuição. Nomes dos grupos podem ser personalizados.</li>
          <li><strong>Gire as roletas.</strong> A roleta de alunos sorteia um nome; a roleta de grupos escolhe um grupo com vaga. Todos participam uma única vez.</li>
          <li><strong>Compartilhe.</strong> No final, imprima, salve em PDF ou copie o resultado em texto.</li>
        </ol>
      </div>
      <div class="dialog-note">Os dados ficam salvos apenas neste navegador. Não é necessário criar conta. Ao fechar a página no meio do sorteio, você pode continuar depois pela turma.</div>
      <div class="dialog-actions">
        <button class="btn btn-primary" type="button" data-action="close-dialog">Entendi</button>
      </div>
    </div>`);
  }

  /* ---------------- dados ---------------- */

  function parseNames(text) {
    return String(text)
      .split(/\r?\n/)
      .flatMap((line) => line.split(';'))
      .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
      .filter(Boolean);
  }

  function parseCsv(text) {
    const lines = String(text).split(/\r?\n/).filter((l) => l.trim());
    const names = [];
    lines.forEach((line, index) => {
      const cell = (line.split(/[;,]/)[0] || '').replace(/^"|"$/g, '').trim();
      if (!cell) return;
      if (index === 0 && /\b(nome|aluno|aluna|estudante|name)\b/i.test(norm(cell))) return;
      names.push(cell);
    });
    return names;
  }

  function addStudentNames(cls, names) {
    let added = 0;
    let duplicates = 0;
    let limit = false;
    const existing = new Set(cls.students.map((s) => norm(s.name)));
    for (const raw of names) {
      const name = String(raw).replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!name) continue;
      const key = norm(name);
      if (existing.has(key)) { duplicates += 1; continue; }
      if (cls.students.length >= MAX_STUDENTS) { limit = true; break; }
      cls.students.push(Store.newStudent(name));
      existing.add(key);
      added += 1;
    }
    cls.updatedAt = Store.nowIso();
    persist();
    return { added, duplicates, limit };
  }

  function handleDialogSubmit(form) {
    const type = form.dataset.submit;
    const cls = currentClass();

    if (type === 'new-class') {
      const name = form.querySelector('#ncName').value.trim();
      if (!name) { setDialogError('Digite um nome para a turma.'); return; }
      const created = Store.newClass({
        name,
        schoolYear: form.querySelector('#ncYear').value,
        subject: form.querySelector('#ncSubject').value
      });
      data.classes.unshift(created);
      persist();
      ui.classId = created.id;
      ui.setup = null;
      closeDialog();
      toast('Turma criada! Agora adicione os alunos.');
      go('class');
      return;
    }

    if (type === 'edit-class') {
      if (!cls) { closeDialog(); return; }
      const name = form.querySelector('#ecName').value.trim();
      if (!name) { setDialogError('Digite um nome para a turma.'); return; }
      cls.name = name.slice(0, 80);
      cls.schoolYear = form.querySelector('#ecYear').value.trim().slice(0, 60);
      cls.subject = form.querySelector('#ecSubject').value.trim().slice(0, 60);
      cls.updatedAt = Store.nowIso();
      persist();
      closeDialog();
      toast('Turma atualizada.');
      render();
      return;
    }

    if (type === 'add-student') {
      if (!cls) { closeDialog(); return; }
      const name = form.querySelector('#asName').value.trim();
      if (!name) { setDialogError('Digite o nome do aluno.'); return; }
      if (norm(name) && cls.students.some((s) => norm(s.name) === norm(name))) {
        setDialogError('Já existe um aluno com esse nome.');
        return;
      }
      const result = addStudentNames(cls, [name]);
      if (!result.added) { setDialogError(result.limit ? 'Limite de 60 alunos atingido.' : 'Nome inválido.'); return; }
      closeDialog();
      toast('Aluno adicionado.');
      render();
      return;
    }

    if (type === 'paste-students') {
      if (!cls) { closeDialog(); return; }
      const names = parseNames(form.querySelector('#psList').value);
      if (!names.length) { setDialogError('Cole pelo menos um nome.'); return; }
      const result = addStudentNames(cls, names);
      if (!result.added && !result.duplicates) {
        setDialogError(result.limit ? 'Limite de 60 alunos atingido.' : 'Nenhum nome válido encontrado.');
        return;
      }
      closeDialog();
      const parts = [`${result.added} ${result.added === 1 ? 'aluno adicionado' : 'alunos adicionados'}`];
      if (result.duplicates) parts.push(`${result.duplicates} repetido${result.duplicates === 1 ? '' : 's'} ignorado${result.duplicates === 1 ? '' : 's'}`);
      if (result.limit) parts.push('limite de 60 atingido');
      toast(parts.join(' · '));
      render();
      return;
    }

    if (type === 'rename-student') {
      if (!cls) { closeDialog(); return; }
      const id = form.dataset.id;
      const student = cls.students.find((s) => s.id === id);
      if (!student) { closeDialog(); return; }
      const name = form.querySelector('#rsName').value.trim();
      if (!name) { setDialogError('Digite o nome do aluno.'); return; }
      if (cls.students.some((s) => s.id !== id && norm(s.name) === norm(name))) {
        setDialogError('Já existe um aluno com esse nome.');
        return;
      }
      student.name = name.slice(0, 80);
      cls.updatedAt = Store.nowIso();
      persist();
      closeDialog();
      toast('Nome atualizado.');
      render();
      return;
    }

    if (type === 'confirm-dialog' && dialogConfirm) {
      const { onConfirm, requireText } = dialogConfirm;
      if (requireText) {
        const typed = form.querySelector('#confirmText').value.trim();
        if (typed !== requireText) {
          setDialogError('O nome digitado não confere.');
          return;
        }
      }
      const fn = onConfirm;
      closeDialog();
      fn?.();
    }
  }

  /* ---------------- ações ---------------- */

  function openClassById(id) {
    const cls = data.classes.find((c) => c.id === id);
    if (!cls) return;
    ui.classId = id;
    ui.query = '';
    ui.results = null;
    if (!ui.setup || ui.setup.classId !== id) ui.setup = null;
    go('class');
  }

  function handleAction(action, el) {
    const cls = currentClass();

    switch (action) {
      case 'home':
        ui.classId = null;
        ui.setup = null;
        ui.results = null;
        go('home');
        break;

      case 'help':
        openHelp();
        break;

      case 'close-dialog':
        closeDialog();
        break;

      case 'new-class':
        openNewClass();
        break;

      case 'open-class': {
        const id = el.dataset.id || (cls && cls.id);
        if (id) openClassById(id);
        break;
      }

      case 'edit-class':
        if (cls) openEditClass(cls);
        break;

      case 'delete-class': {
        const target = data.classes.find((c) => c.id === (el.dataset.id || ui.classId));
        if (!target) return;
        openConfirm({
          title: 'Excluir turma',
          message: `Todos os alunos e resultados de <strong>${esc(target.name)}</strong> serão apagados deste navegador.`,
          confirmLabel: 'Excluir turma',
          danger: true,
          requireText: target.name,
          onConfirm: () => {
            data.classes = data.classes.filter((c) => c.id !== target.id);
            if (ui.classId === target.id) {
              ui.classId = null;
              ui.setup = null;
              ui.results = null;
            }
            persist();
            toast('Turma excluída.');
            go('home');
          }
        });
        break;
      }

      case 'add-student':
        if (cls) openAddStudent(cls.students.length >= MAX_STUDENTS);
        break;

      case 'paste-students':
        if (cls) openPasteStudents(cls.students.length >= MAX_STUDENTS);
        break;

      case 'import-csv':
        document.getElementById('csvInput')?.click();
        break;

      case 'rename-student': {
        const student = cls && cls.students.find((s) => s.id === el.dataset.id);
        if (student) openRenameStudent(student);
        break;
      }

      case 'remove-student': {
        const student = cls && cls.students.find((s) => s.id === el.dataset.id);
        if (!cls || !student) return;
        if (cls.activeSession) {
          toast('Finalize ou descarte o sorteio antes de remover alunos.');
          return;
        }
        openConfirm({
          title: 'Remover aluno',
          message: `Remover <strong>${esc(student.name)}</strong> da turma?`,
          confirmLabel: 'Remover',
          danger: true,
          onConfirm: () => {
            cls.students = cls.students.filter((s) => s.id !== student.id);
            cls.updatedAt = Store.nowIso();
            persist();
            toast('Aluno removido.');
            render();
          }
        });
        break;
      }

      case 'setup':
        if (cls) {
          const enter = () => {
            if (!ui.setup || ui.setup.classId !== cls.id) initSetup(cls);
            go('setup');
          };
          if (cls.activeSession) {
            openConfirm({
              title: 'Novo sorteio',
              message: 'Há um sorteio em andamento nesta turma. Descartar o progresso e configurar um novo?',
              confirmLabel: 'Descartar e configurar',
              danger: true,
              onConfirm: () => {
                delete cls.activeSession;
                persist();
                initSetup(cls);
                go('setup');
              }
            });
          } else {
            enter();
          }
        }
        break;

      case 'resume-draw':
        if (cls && cls.activeSession) go('draw');
        break;

      case 'view-last-result':
        if (cls && cls.lastSession) {
          ui.results = cls.lastSession;
          go('results');
        }
        break;

      case 'discard-session': {
        if (!cls || !cls.activeSession) return;
        openConfirm({
          title: 'Descartar sorteio',
          message: 'O progresso do sorteio em andamento será perdido. Os alunos continuam cadastrados.',
          confirmLabel: 'Descartar',
          danger: true,
          onConfirm: () => {
            delete cls.activeSession;
            persist();
            toast('Sorteio descartado.');
            render();
          }
        });
        break;
      }

      case 'leave-draw':
        if (cls && cls.activeSession) {
          persist();
          toast('Sorteio salvo. Continue quando quiser.');
        }
        go('class');
        break;

      case 'restart-draw': {
        if (!cls || !cls.activeSession) return;
        openConfirm({
          title: 'Reiniciar sorteio',
          message: 'Os grupos já sorteados serão apagados e um novo sorteio será configurado.',
          confirmLabel: 'Reiniciar',
          danger: true,
          onConfirm: () => {
            delete cls.activeSession;
            persist();
            initSetup(cls, ui.setup ? ui.setup.size : 4);
            go('setup');
          }
        });
        break;
      }

      case 'presence-all':
        if (!ui.setup) return;
        ui.setup.absent.clear();
        rerenderKeepFocus();
        break;

      case 'presence-none':
        if (!cls || !ui.setup) return;
        cls.students.forEach((s) => ui.setup.absent.add(s.id));
        rerenderKeepFocus();
        break;

      case 'size-dec':
        if (!ui.setup) return;
        ui.setup.size = clamp(ui.setup.size - 1, 2, 12);
        rerenderKeepFocus();
        break;

      case 'size-inc':
        if (!ui.setup) return;
        ui.setup.size = clamp(ui.setup.size + 1, 2, 12);
        rerenderKeepFocus();
        break;

      case 'set-size':
        if (!ui.setup) return;
        ui.setup.size = clamp(Number(el.dataset.size) || 4, 2, 12);
        rerenderKeepFocus();
        break;

      case 'start-draw': {
        if (!cls) return;
        if (cls.activeSession) {
          toast('Já existe um sorteio em andamento. Continue ou descarte antes de iniciar outro.');
          return;
        }
        const plan = setupPlan();
        if (!plan.valid) { toast(plan.reason); return; }
        const sizes = [...plan.chosen.sizes];
        for (let i = sizes.length - 1; i > 0; i -= 1) {
          const j = Wheel.randomIndex(i + 1);
          [sizes[i], sizes[j]] = [sizes[j], sizes[i]];
        }
        const present = cls.students.filter((s) => !ui.setup.absent.has(s.id));
        const names = ensureNames(ui.setup.names, sizes.length);
        const session = {
          id: Store.uid(),
          startedAt: Store.nowIso(),
          finishedAt: null,
          status: 'in_progress',
          groupSize: ui.setup.size,
          strategy: plan.chosen.strategy,
          groups: sizes.map((capacity, i) => ({
            id: Store.uid(),
            name: (names[i] || `Grupo ${i + 1}`).trim().slice(0, 40) || `Grupo ${i + 1}`,
            capacity,
            color: Wheel.PALETTE[i % Wheel.PALETTE.length],
            members: []
          })),
          remaining: present.map((s) => s.id),
          pendingStudentId: null,
          lastPlacement: null
        };
        cls.activeSession = session;
        cls.updatedAt = Store.nowIso();
        ui.results = null;
        persist();
        go('draw');
        toast('Sorteio iniciado. Gire a roleta de alunos!');
        break;
      }

      case 'spin':
        spinDraw();
        break;

      case 'print':
        window.print();
        break;

      case 'copy':
        copyResult();
        break;

      case 'new-activity':
        if (cls) {
          const size = (ui.results && ui.results.groupSize) || (cls.lastSession && cls.lastSession.groupSize) || 4;
          ui.results = null;
          initSetup(cls, size);
          go('setup');
        }
        break;

      default:
        break;
    }
  }

  /* ---------------- eventos ---------------- */

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    event.preventDefault();
    handleAction(target.dataset.action, target);
  });

  dialog.addEventListener('submit', (event) => {
    event.preventDefault();
    handleDialogSubmit(event.target);
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    dialog.innerHTML = '';
    dialogConfirm = null;
  });

  document.addEventListener('change', (event) => {
    const t = event.target;

    if (t.matches('[data-presence]')) {
      if (!ui.setup) return;
      if (t.checked) ui.setup.absent.delete(t.dataset.presence);
      else ui.setup.absent.add(t.dataset.presence);
      rerenderKeepFocus();
      return;
    }

    if (t.matches('[data-setup-size]')) {
      if (!ui.setup) return;
      const value = clamp(Number(t.value) || 4, 2, 12);
      ui.setup.size = value;
      rerenderKeepFocus();
      return;
    }

    if (t.matches('[data-strategy]')) {
      if (!ui.setup) return;
      ui.setup.strategy = t.value;
      rerenderKeepFocus();
    }
  });

  document.addEventListener('input', (event) => {
    const t = event.target;

    if (t.matches('[data-student-search]')) {
      ui.query = t.value;
      renderClass(currentClass());
      const search = document.querySelector('[data-student-search]');
      if (search) {
        search.focus();
        search.setSelectionRange(search.value.length, search.value.length);
      }
      return;
    }

    if (t.matches('[data-group-name]')) {
      if (!ui.setup) return;
      const index = Number(t.dataset.groupName);
      ui.setup.names[index] = t.value;
      return;
    }

    if (t.matches('#psList')) {
      const count = parseNames(t.value).length;
      const hint = dialog.querySelector('[data-paste-count]');
      if (hint) hint.textContent = `${count} ${count === 1 ? 'nome detectado' : 'nomes detectados'}`;
    }
  });

  // Importação de CSV
  const csvInput = document.createElement('input');
  csvInput.type = 'file';
  csvInput.id = 'csvInput';
  csvInput.accept = '.csv,text/csv,text/plain';
  csvInput.hidden = true;
  document.body.appendChild(csvInput);

  csvInput.addEventListener('change', async () => {
    const cls = currentClass();
    const file = csvInput.files && csvInput.files[0];
    if (!cls || !file) return;
    try {
      const text = await file.text();
      const names = parseCsv(text);
      if (!names.length) {
        toast('Nenhum nome encontrado no arquivo.');
        return;
      }
      const result = addStudentNames(cls, names);
      const parts = [`${result.added} ${result.added === 1 ? 'aluno importado' : 'alunos importados'}`];
      if (result.duplicates) parts.push(`${result.duplicates} repetido${result.duplicates === 1 ? '' : 's'}`);
      if (result.limit) parts.push('limite de 60 atingido');
      toast(parts.join(' · '));
      render();
    } catch {
      toast('Não foi possível ler o arquivo CSV.');
    } finally {
      csvInput.value = '';
    }
  });

  // Tecla de atalho para girar
  document.addEventListener('keydown', (event) => {
    if (ui.view !== 'draw' || event.repeat) return;
    if (event.key === ' ' || event.key === 'Enter') {
      const active = document.activeElement;
      if (active && (active.tagName === 'BUTTON' || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
      event.preventDefault();
      spinDraw();
    }
  });

  // Inicialização
  if (!Store.save(data)) {
    // segue em memória mesmo sem persistência
  }
  setPhase('home');
  render();
})();
