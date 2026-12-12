/* TurmaMIX — persistência local (localStorage) */
(() => {
  'use strict';

  const KEY = 'turmamix.data.v1';
  const SCHEMA = 1;

  const uid = () =>
    (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

  const nowIso = () => new Date().toISOString();

  function defaults() {
    return { schema: SCHEMA, classes: [] };
  }

  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.classes)) return defaults();
    const classes = raw.classes
      .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
      .map((c) => ({
        id: c.id,
        name: c.name,
        schoolYear: typeof c.schoolYear === 'string' ? c.schoolYear : '',
        subject: typeof c.subject === 'string' ? c.subject : '',
        createdAt: c.createdAt || nowIso(),
        updatedAt: c.updatedAt || c.createdAt || nowIso(),
        lastDrawAt: c.lastDrawAt || null,
        students: Array.isArray(c.students)
          ? c.students
              .filter((s) => s && typeof s.name === 'string')
              .map((s) => ({
                id: typeof s.id === 'string' ? s.id : uid(),
                name: s.name.trim().slice(0, 80),
                createdAt: s.createdAt || nowIso()
              }))
              .filter((s) => s.name)
          : [],
        activeSession: c.activeSession && typeof c.activeSession === 'object' ? c.activeSession : null,
        lastSession: c.lastSession && typeof c.lastSession === 'object' ? c.lastSession : null
      }));
    return { schema: SCHEMA, classes };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      return normalize(JSON.parse(raw));
    } catch (err) {
      console.warn('TurmaMIX: dados locais inválidos, iniciando vazio.', err);
      return defaults();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      console.warn('TurmaMIX: não foi possível salvar.', err);
      return false;
    }
  }

  function newClass({ name, schoolYear = '', subject = '' }) {
    const stamp = nowIso();
    return {
      id: uid(),
      name: name.trim().slice(0, 80),
      schoolYear: schoolYear.trim().slice(0, 60),
      subject: subject.trim().slice(0, 60),
      createdAt: stamp,
      updatedAt: stamp,
      lastDrawAt: null,
      students: [],
      activeSession: null,
      lastSession: null
    };
  }

  function newStudent(name) {
    return { id: uid(), name: name.trim().slice(0, 80), createdAt: nowIso() };
  }

  window.Store = { KEY, SCHEMA, uid, nowIso, defaults, load, save, newClass, newStudent };
})();
