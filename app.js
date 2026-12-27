/* =========================================================
   速写节拍 · Sketch Tempo
   纯前端单页应用：照片只在本机浏览器中处理。
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     常量与状态
     --------------------------------------------------------- */
  const DIAL_RADIUS = 124;
  const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;
  const DEFAULT_SKETCH_COUNT = 6;
  const MAX_SKETCH_COUNT = 200;
  const MIN_TOTAL_PER_SKETCH = 5;
  const COUNTDOWN_MS = 3000;
  const TICK_INTERVAL = 100;
  const THEME_STORAGE_KEY = 'sketch-tempo-theme';
  const DEFAULT_THEME = 'mon';

  const THEMES = {
    tur: {
      key: 'tur',
      label: '透纳 · 雨、蒸汽和速度',
      school: '浪漫主义',
      metaColor: '#f6ebd7',
      caption: '我画<span class="hl">眼中所见</span>，不画心中所知。',
      lang: 'en',
      original: '“My business is to draw what I see: not what I know is there.”',
      source: '透纳对赛勒斯·雷丁所言，转引自《Turner, Five Letters and a Postscript》',
    },
    kli: {
      key: 'kli',
      label: '克里姆特 · 吻',
      school: '维也纳分离派',
      metaColor: '#142c29',
      caption: '从清晨画到黄昏，<span class="hl">日日如此</span>。',
      lang: 'de',
      original: '„Ich bin ein Maler, der Tag um Tag vom Morgen bis in den Abend malt.“',
      source: '克里姆特自述《Gustav Klimt über sich selbst als Maler》',
    },
    mond: {
      key: 'mond',
      label: '蒙德里安 · 红黄蓝构成',
      school: '风格派',
      metaColor: '#f5f4ed',
      caption: '艺术与生活，<span class="hl">本是一体</span>。',
      lang: 'nl',
      original: '“Kunst en leven zijn echter een […]”',
      source: '《风格》第 2 卷第 5 期《新造型对话》节选',
    },
    vgh: {
      key: 'vgh',
      label: '梵高 · 星夜',
      school: '后印象派',
      metaColor: '#0a1730',
      caption: '不会画的，我就<span class="hl">边画边学</span>。',
      lang: 'nl',
      original: '“Maar ik maak steeds wat ik nog niet kan om het te leeren kunnen.”',
      source: '1885 年 8 月 18 日致安东·范·拉帕德，第 528 封信',
    },
    mon: {
      key: 'mon',
      label: '莫奈 · 睡莲',
      school: '印象派',
      metaColor: '#e3efe8',
      caption: '我作画，如鸟儿<span class="hl">歌唱</span>。',
      lang: 'fr',
      original: '« Je peins comme l’oiseau chante »',
      source: '据古斯塔夫·若弗鲁瓦《莫奈：生平、时代与作品》转述',
    },
    hks: {
      key: 'hks',
      label: '北斋 · 神奈川冲浪里',
      school: '浮世绘',
      metaColor: '#efe3cb',
      caption: '一点一画，都会<span class="hl">活起来</span>。',
      lang: 'ja',
      original: '「…一点一格にして生るがごとくならん」',
      source: '《富嶽百景》初编跋文节选，1834 年',
    },
    mat: {
      key: 'mat',
      label: '马蒂斯 · 开着的窗',
      school: '野兽派',
      metaColor: '#fbf1df',
      caption: '愿我的画有<span class="hl">春日</span>的轻盈与欢愉。',
      lang: 'fr',
      original: '« […] j’ai toujours souhaité que mes œuvres aient la légèreté et la gaieté du printemps […] »',
      source: '1948 年致亨利·克利福德的信，节选',
    },
  };

  const state = {
    images: [],
    mode: 'fixed',
    fixedMin: 2,
    fixedSec: 0,
    totalMin: 30,
    totalSec: 0,
    sketchCount: DEFAULT_SKETCH_COUNT,
    countTouched: false,
    reminderSec: 10,
    soundOn: true,
    view: 'setup',
    theme: DEFAULT_THEME,
  };

  let session = null;
  let tickerId = null;
  let filmItems = [];
  let segmentEls = [];
  let segmentFills = [];

  let imageSeq = 0;
  let audioCtx = null;
  let toastTimer = null;
  let liveTimer = null;
  let dragImageId = null;
  let modalOpen = false;
  let modalReturnPaused = true;
  let fileDragDepth = 0;
  let themeMenuOpen = false;

  /* ---------------------------------------------------------
     DOM 引用
     --------------------------------------------------------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const dom = {
    app: $('#app'),
    metaTheme: $('#metaTheme'),
    soundToggle: $('#soundToggle'),

    // 画家主题
    themeSwitch: $('#themeSwitch'),
    themeBtn: $('#themeBtn'),
    themeBtnSwatch: $('#themeBtnSwatch'),
    themeMenu: $('#themeMenu'),
    themeOptions: $$('#themeMenu .theme-option'),
    themeWork: $('#themeWork'),
    quoteCn: $('#quoteCn'),
    quoteOriginal: $('#quoteOriginal'),

    setupView: $('#setupView'),
    sessionView: $('#sessionView'),
    completeView: $('#completeView'),

    // 参考照片
    librarySub: $('#librarySub'),
    addImagesBtn: $('#addImagesBtn'),
    clearImagesBtn: $('#clearImagesBtn'),
    fileInput: $('#fileInput'),
    emptyState: $('#emptyState'),
    emptyChooseBtn: $('#emptyChooseBtn'),
    imageListWrap: $('#imageListWrap'),
    imageList: $('#imageList'),
    addMoreBtn: $('#addMoreBtn'),

    // 计时方案
    modeFixed: $('#modeFixed'),
    modeTotal: $('#modeTotal'),
    fixedFields: $('#fixedFields'),
    totalFields: $('#totalFields'),
    fixedMin: $('#fixedMin'),
    fixedSec: $('#fixedSec'),
    totalMin: $('#totalMin'),
    totalSec: $('#totalSec'),
    sketchCount: $('#sketchCount'),
    countMinus: $('#countMinus'),
    countPlus: $('#countPlus'),
    fixedChips: $$('#fixedPresets .chip'),
    totalChips: $$('#totalPresets .chip'),
    reminderChips: $$('#reminderPresets .chip'),

    splitResult: $('#splitResult'),
    splitLabel: $('#splitLabel'),
    splitPerSketch: $('#splitPerSketch'),
    splitFormula: $('#splitFormula'),
    splitTotal: $('#splitTotal'),
    fitNote: $('#fitNote'),

    reminderSec: $('#reminderSec'),
    previewSoundBtn: $('#previewSoundBtn'),
    reminderError: $('#reminderError'),

    // 开始栏
    startBar: $('#startBar'),
    startSummary: $('.start-summary'),
    summaryMain: $('#summaryMain'),
    summarySub: $('#summarySub'),
    startBtn: $('#startBtn'),

    // 练习页
    sessionImage: $('#sessionImage'),
    stageIndex: $('#stageIndex'),
    stageTotal: $('#stageTotal'),
    stagePhotoTag: $('#stagePhotoTag'),
    pausedVeil: $('#pausedVeil'),
    countIn: $('#countIn'),
    countInNumber: $('#countInNumber'),
    nextPeek: $('#nextPeek'),
    filmstrip: $('#filmstrip'),
    filmstripProgress: $('#filmstripProgress'),

    timerCard: $('#timerCard'),
    statusText: $('#statusText'),
    sessionPlanTag: $('#sessionPlanTag'),
    currentTitle: $('#currentTitle'),
    reminderBadge: $('#reminderBadge'),
    reminderBadgeText: $('#reminderBadgeText'),
    timerDial: $('#timerDial'),
    dialTicks: $('#dialTicks'),
    dialProgress: $('#dialProgress'),
    dialLabel: $('#dialLabel'),
    dialTime: $('#dialTime'),
    dialSub: $('#dialSub'),
    pauseBtn: $('#pauseBtn'),
    pauseBtnText: $('#pauseBtnText'),
    exitBtn: $('#exitBtn'),
    overallPercent: $('#overallPercent'),
    overallFraction: $('#overallFraction'),
    overallTime: $('#overallTime'),
    segmentBar: $('#segmentBar'),

    // 完成页
    completeDate: $('#completeDate'),
    completeLead: $('#completeLead'),
    completeStats: $('#completeStats'),
    completeSeqMeta: $('#completeSeqMeta'),
    completeThumbs: $('#completeThumbs'),
    againBtn: $('#againBtn'),
    backToSetupBtn: $('#backToSetupBtn'),

    // 浮层
    fileDropOverlay: $('#fileDropOverlay'),
    modal: $('#modal'),
    modalCancel: $('#modalCancel'),
    modalConfirm: $('#modalConfirm'),
    toast: $('#toast'),
    liveRegion: $('#liveRegion'),
  };

  /* ---------------------------------------------------------
     基础工具
     --------------------------------------------------------- */
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const pad2 = (value) => String(value).padStart(2, '0');

  function toInt(value, fallback = 0) {
    if (value === null || value === undefined || value === '') return fallback;
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(num) ? Math.round(num) : fallback;
  }

  function readNumberInput(input) {
    const raw = String(input.value).trim();
    if (raw === '') return null;
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
  }

  /** 把整数秒格式化为 MM:SS（超过 99 分钟会自动扩展位数） */
  function formatClockSec(totalSec) {
    const secs = Math.max(0, Math.round(Number(totalSec) || 0));
    return `${pad2(Math.floor(secs / 60))}:${pad2(secs % 60)}`;
  }

  /** 把毫秒格式化为倒计时 MM:SS，剩余时间向上取整 */
  function formatClockMs(ms) {
    const secs = Math.max(0, Math.ceil(ms / 1000 - 1e-7));
    return formatClockSec(secs);
  }

  function formatBytes(bytes) {
    const num = Number(bytes) || 0;
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(num < 10 * 1024 ? 1 : 0)} KB`;
    return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));
  }

  function prefersReducedMotion() {
    return typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function updateDialTimeClass(text) {
    dom.dialTime.classList.toggle('is-long', text.length === 6);
    dom.dialTime.classList.toggle('is-xlong', text.length >= 7);
  }

  function showToast(message, type = '') {
    window.clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.className = `toast is-visible${type === 'error' ? ' is-error' : ''}`;
    toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
    }, 2800);
  }

  function announce(message) {
    window.clearTimeout(liveTimer);
    dom.liveRegion.textContent = '';
    liveTimer = window.setTimeout(() => {
      dom.liveRegion.textContent = message;
    }, 40);
  }

  function replayAnimation(el, className) {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }

  /* ---------------------------------------------------------
     视图切换
     --------------------------------------------------------- */
  // 仅在可见的计时页请求保持屏幕常亮，系统拒绝时继续正常计时。
  let screenLock = null;
  let requestingLock = false;
  async function syncScreenLock() {
    if (!navigator.wakeLock || requestingLock) return;
    if (state.view !== 'session' || document.hidden) {
      if (screenLock) screenLock.release().catch(() => {});
      screenLock = null;
      return;
    }
    if (screenLock && !screenLock.released) return;
    requestingLock = true;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (state.view === 'session' && !document.hidden) screenLock = lock;
      else await lock.release();
    } catch {
      // 部分移动浏览器或低电量模式不支持屏幕常亮。
    } finally {
      requestingLock = false;
    }
  }

  function setView(view) {
    state.view = view;
    syncScreenLock();
    dom.app.dataset.view = view;
    document.body.dataset.view = view;
    dom.setupView.hidden = view !== 'setup';
    dom.sessionView.hidden = view !== 'session';
    dom.completeView.hidden = view !== 'complete';
  }

  /* ---------------------------------------------------------
     画家主题：切换配色、底纹与双语名言
     --------------------------------------------------------- */
  function getStoredTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved && THEMES[saved] ? saved : null;
    } catch (err) {
      return null;
    }
  }

  function storeTheme(key) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, key);
    } catch (err) {
      // 隐私模式或禁用存储时不影响切换
    }
  }

  function applyTheme(key, { persist = false, announceChange = false } = {}) {
    const theme = THEMES[key] || THEMES[DEFAULT_THEME];
    state.theme = theme.key;
    document.documentElement.dataset.theme = theme.key;
    dom.metaTheme.setAttribute('content', theme.metaColor);

    dom.themeBtnSwatch.className = `theme-swatch sw-${theme.key}`;
    dom.themeBtn.setAttribute('aria-label', `切换画家主题，当前：${theme.label}`);
    dom.themeBtn.title = `画家主题：${theme.label}`;
    dom.themeOptions.forEach((option) => {
      const active = option.dataset.theme === theme.key;
      option.setAttribute('aria-selected', active ? 'true' : 'false');
      option.tabIndex = active ? 0 : -1;
    });

    const artist = theme.label.split(' · ')[0];
    $('#themeName').textContent = artist;
    dom.themeWork.textContent = [artist, theme.school].join('  ·  ');
    dom.quoteCn.innerHTML = theme.caption;
    dom.quoteOriginal.lang = theme.lang;
    dom.quoteOriginal.textContent = theme.original;
    dom.quoteOriginal.title = theme.source;
    dom.quoteCn.title = theme.source;

    if (persist) storeTheme(theme.key);
    if (announceChange) {
      announce(`已切换画家主题：${theme.label}，配色与题记已更新。`);
    }
  }

  function openThemeMenu() {
    if (themeMenuOpen || state.view === 'session') return;
    themeMenuOpen = true;
    dom.themeMenu.hidden = false;
    dom.themeBtn.setAttribute('aria-expanded', 'true');
    const selected = dom.themeOptions.find((option) => option.dataset.theme === state.theme)
      || dom.themeOptions[0];
    if (selected) {
      window.requestAnimationFrame(() => {
        if (themeMenuOpen) selected.focus();
      });
    }
  }

  function closeThemeMenu(returnFocus = false) {
    if (!themeMenuOpen) return;
    themeMenuOpen = false;
    dom.themeMenu.hidden = true;
    dom.themeBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) dom.themeBtn.focus({ preventScroll: true });
  }

  function moveThemeFocus(offset) {
    const options = dom.themeOptions;
    if (!options.length) return;
    const current = options.indexOf(document.activeElement);
    const fallback = options.findIndex((option) => option.getAttribute('aria-selected') === 'true');
    const start = current === -1 ? (fallback === -1 ? 0 : fallback) : current;
    const next = (start + offset + options.length) % options.length;
    options[next].focus({ preventScroll: true });
  }

  function bindThemeEvents() {
    if (!dom.themeBtn || !dom.themeMenu) return;

    dom.themeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (themeMenuOpen) closeThemeMenu(true);
      else openThemeMenu();
    });

    dom.themeBtn.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openThemeMenu();
      }
    });

    dom.themeOptions.forEach((option) => {
      option.addEventListener('click', () => {
        applyTheme(option.dataset.theme, { persist: true, announceChange: true });
        closeThemeMenu(true);
      });
    });

    dom.themeMenu.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        moveThemeFocus(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        moveThemeFocus(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        dom.themeOptions[0].focus({ preventScroll: true });
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        dom.themeOptions[dom.themeOptions.length - 1].focus({ preventScroll: true });
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeThemeMenu(true);
      } else if (event.key === 'Tab') {
        window.setTimeout(() => {
          if (themeMenuOpen && !dom.themeSwitch.contains(document.activeElement)) {
            closeThemeMenu(false);
          }
        }, 0);
      }
    });

    document.addEventListener('click', (event) => {
      if (themeMenuOpen && !dom.themeSwitch.contains(event.target)) {
        closeThemeMenu(false);
      }
    });

    dom.themeSwitch.addEventListener('focusout', () => {
      if (!themeMenuOpen) return;
      window.setTimeout(() => {
        if (themeMenuOpen && !dom.themeSwitch.contains(document.activeElement)) {
          closeThemeMenu(false);
        }
      }, 0);
    });
  }

  /* ---------------------------------------------------------
     音频：用 Web Audio 合成三连音提示，不依赖外部文件
     --------------------------------------------------------- */
  function getAudioContext() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtor();
      } catch (err) {
        audioCtx = null;
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * 提前提醒用三连音，倒计时每秒用一个短音。
   * force=true 用于“试听”，即使全局提示音已关闭也会播放。
   */
  function playCue({ force = false, tickFrequency = 0 } = {}) {
    if (!force && !state.soundOn) return false;
    const ctx = getAudioContext();
    if (!ctx) {
      if (force) showToast('当前浏览器无法播放提示音', 'error');
      return false;
    }

    const startAt = ctx.currentTime + 0.035;
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);

    // E5 – G#5 – B5 上行三连音，干净、短促、有提醒感
    const notes = tickFrequency ? [
      { freq: tickFrequency, at: 0, dur: 0.16, vol: 0.2 },
    ] : [
      { freq: 659.25, at: 0, dur: 0.18, vol: 0.17 },
      { freq: 830.61, at: 0.085, dur: 0.20, vol: 0.19 },
      { freq: 987.77, at: 0.17, dur: 0.34, vol: 0.22 },
    ];

    notes.forEach((note) => {
      const t = startAt + note.at;

      // 基频
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(note.vol, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + note.dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + note.dur + 0.03);

      // 高八度泛音，增加一点“铃”的质感
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.freq * 2, t);
      overtoneGain.gain.setValueAtTime(0.0001, t);
      overtoneGain.gain.exponentialRampToValueAtTime(note.vol * 0.2, t + 0.008);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, t + note.dur * 0.62);
      overtone.connect(overtoneGain);
      overtoneGain.connect(master);
      overtone.start(t);
      overtone.stop(t + note.dur + 0.03);
    });

    window.setTimeout(() => {
      try { master.disconnect(); } catch (err) { /* ignore */ }
    }, 1200);
    return true;
  }

  function syncSoundToggle() {
    dom.soundToggle.setAttribute('aria-checked', String(state.soundOn));
  }

  function setSoundOn(on) {
    state.soundOn = Boolean(on);
    syncSoundToggle();
    if (state.soundOn) {
      // 用户点击本身是手势，顺便解锁音频上下文
      getAudioContext();
    }
  }

  function previewCue() {
    dom.previewSoundBtn.classList.remove('is-playing');
    void dom.previewSoundBtn.offsetWidth;
    dom.previewSoundBtn.classList.add('is-playing');
    window.setTimeout(() => dom.previewSoundBtn.classList.remove('is-playing'), 650);
    playCue({ force: true });
  }

  /* ---------------------------------------------------------
     计时计划计算
     --------------------------------------------------------- */
  function computePlan() {
    const errors = [];
    const reminderErrors = [];
    const photoCount = state.images.length;

    let count = 0;
    let durations = [];
    let totalMs = 0;
    let minMs = 0;
    let approxSec = 0;
    let baseSec = 0;
    let remainder = 0;
    let exact = true;

    if (state.mode === 'fixed') {
      count = photoCount;

      const minRaw = state.fixedMin === null ? NaN : toInt(state.fixedMin, NaN);
      const secRaw = state.fixedSec === null ? NaN : toInt(state.fixedSec, NaN);
      const timeErrors = [];

      if (!Number.isFinite(minRaw) || !Number.isFinite(secRaw)) {
        timeErrors.push('请填写完整的每张用时');
      } else {
        if (secRaw > 59) timeErrors.push('“秒”请填写 0–59 之间的数');
        if (minRaw > 599) timeErrors.push('每张用时不能超过 599 分钟');
      }

      const mins = Number.isFinite(minRaw) ? Math.max(0, minRaw) : 0;
      const secs = Number.isFinite(secRaw) ? Math.max(0, secRaw) : 0;
      const totalSec = mins * 60 + secs;

      if (Number.isFinite(minRaw) && Number.isFinite(secRaw) && totalSec <= 0) {
        timeErrors.push('每张用时需大于 0 秒');
      }

      if (timeErrors.length === 0 && totalSec > 0) {
        baseSec = totalSec;
        remainder = 0;
        approxSec = totalSec;
        minMs = totalSec * 1000;
        totalMs = minMs * count;
        durations = Array.from({ length: count }, () => totalSec * 1000);
      }
      errors.push(...timeErrors);
    } else {
      const countRaw = state.sketchCount === null ? NaN : toInt(state.sketchCount, NaN);
      if (!Number.isFinite(countRaw)) {
        errors.push('请填写速写张数');
      } else if (countRaw < 1) {
        errors.push('速写张数至少为 1 张');
      } else if (countRaw > MAX_SKETCH_COUNT) {
        errors.push(`速写张数最多为 ${MAX_SKETCH_COUNT} 张`);
      }
      count = clamp(Number.isFinite(countRaw) ? countRaw : 1, 1, MAX_SKETCH_COUNT);

      const minRaw = state.totalMin === null ? NaN : toInt(state.totalMin, NaN);
      const secRaw = state.totalSec === null ? NaN : toInt(state.totalSec, NaN);
      const timeErrors = [];

      if (!Number.isFinite(minRaw) || !Number.isFinite(secRaw)) {
        timeErrors.push('请填写完整的总时长');
      } else {
        if (secRaw > 59) timeErrors.push('“秒”请填写 0–59 之间的数');
        if (minRaw > 1440) timeErrors.push('总时长不能超过 1440 分钟');
      }

      const mins = Number.isFinite(minRaw) ? Math.max(0, minRaw) : 0;
      const secs = Number.isFinite(secRaw) ? Math.max(0, secRaw) : 0;
      const totalSec = mins * 60 + secs;

      if (Number.isFinite(minRaw) && Number.isFinite(secRaw) && totalSec <= 0) {
        timeErrors.push('总时长需大于 0 秒');
      }

      if (timeErrors.length === 0 && totalSec > 0) {
        baseSec = Math.floor(totalSec / count);
        remainder = totalSec % count;
        if (baseSec < MIN_TOTAL_PER_SKETCH) {
          timeErrors.push(`总时长太短：每张至少需要 ${MIN_TOTAL_PER_SKETCH} 秒`);
        } else {
          exact = remainder === 0;
          approxSec = Math.round(totalSec / count);
          minMs = baseSec * 1000;
          totalMs = totalSec * 1000;
          // 前 remainder 张多 1 秒，保证总时长精确等于设定值
          durations = Array.from(
            { length: count },
            (_, index) => (baseSec + (index < remainder ? 1 : 0)) * 1000,
          );
        }
      }
      errors.push(...timeErrors);
    }

    // 提醒提前量
    let leadSec = 0;
    const leadRaw = state.reminderSec === null ? NaN : toInt(state.reminderSec, NaN);
    if (!Number.isFinite(leadRaw)) {
      reminderErrors.push('请填写提醒时间');
    } else if (leadRaw < 1) {
      reminderErrors.push('提醒时间至少为 1 秒');
    } else if (leadRaw > 600) {
      reminderErrors.push('提醒时间最多为 600 秒');
    } else {
      leadSec = leadRaw;
      if (minMs > 0 && leadSec * 1000 >= minMs) {
        reminderErrors.push(`提醒提前量需小于每张用时（${formatClockSec(minMs / 1000)}）`);
      }
    }

    // 每张速写对应的参考图索引（照片不足时按顺序循环）
    const items = [];
    if (photoCount > 0 && durations.length === count && count > 0) {
      for (let i = 0; i < count; i += 1) items.push(i % photoCount);
    }

    const prefix = [];
    let acc = 0;
    durations.forEach((duration) => {
      prefix.push(acc);
      acc += duration;
    });

    const ok = photoCount > 0
      && count > 0
      && errors.length === 0
      && reminderErrors.length === 0
      && durations.length === count;

    return {
      mode: state.mode,
      count,
      photoCount,
      durations,
      prefix,
      totalMs,
      minMs,
      approxSec,
      exact,
      baseSec,
      remainder,
      leadSec,
      leadMs: leadSec * 1000,
      items,
      errors,
      reminderErrors,
      ok,
    };
  }

  /* ---------------------------------------------------------
     设置页：输入同步与渲染
     --------------------------------------------------------- */
  function autoSyncCount() {
    if (state.countTouched) return;
    if (state.images.length > 0) {
      state.sketchCount = Math.min(state.images.length, MAX_SKETCH_COUNT);
    } else {
      state.sketchCount = DEFAULT_SKETCH_COUNT;
    }
  }

  function writeInput(input, value) {
    input.value = value === null || value === undefined ? '' : String(value);
  }

  function syncInputsFromState() {
    writeInput(dom.fixedMin, state.fixedMin);
    writeInput(dom.fixedSec, state.fixedSec);
    writeInput(dom.totalMin, state.totalMin);
    writeInput(dom.totalSec, state.totalSec);
    writeInput(dom.sketchCount, state.sketchCount);
    writeInput(dom.reminderSec, state.reminderSec);
    updateStepperButtons();
  }

  function updateStepperButtons() {
    const count = Number.isFinite(toInt(state.sketchCount, NaN)) ? toInt(state.sketchCount, 1) : 1;
    dom.countMinus.disabled = count <= 1;
    dom.countPlus.disabled = count >= MAX_SKETCH_COUNT;
  }

  /** 把分/秒输入归一到合法范围（如 75 秒 → 1 分 15 秒） */
  function normalizeTimePair(kind) {
    const isFixed = kind === 'fixed';
    const minKey = isFixed ? 'fixedMin' : 'totalMin';
    const secKey = isFixed ? 'fixedSec' : 'totalSec';
    const maxMinutes = isFixed ? 599 : 1440;

    const mins = Math.max(0, toInt(state[minKey], 0));
    const secs = Math.max(0, toInt(state[secKey], 0));
    const totalSec = clamp(mins * 60 + secs, 0, maxMinutes * 60 + 59);

    state[minKey] = Math.floor(totalSec / 60);
    state[secKey] = totalSec % 60;
  }

  function normalizeCount() {
    const fallback = state.images.length > 0
      ? Math.min(state.images.length, MAX_SKETCH_COUNT)
      : DEFAULT_SKETCH_COUNT;
    state.sketchCount = clamp(toInt(state.sketchCount, fallback), 1, MAX_SKETCH_COUNT);
    state.countTouched = true;
  }

  function normalizeReminder() {
    state.reminderSec = clamp(toInt(state.reminderSec, 10), 1, 600);
  }

  function syncModeUI() {
    const isFixed = state.mode === 'fixed';

    dom.modeFixed.classList.toggle('is-active', isFixed);
    dom.modeTotal.classList.toggle('is-active', !isFixed);
    dom.modeFixed.setAttribute('aria-checked', String(isFixed));
    dom.modeTotal.setAttribute('aria-checked', String(!isFixed));

    dom.fixedFields.hidden = !isFixed;
    dom.totalFields.hidden = isFixed;
  }

  function setMode(mode) {
    if (mode !== 'fixed' && mode !== 'total') return;
    if (state.mode === mode) return;

    // 切换前先把两组时间输入归一并写回，避免隐藏的非法值残留
    normalizeTimePair('fixed');
    normalizeTimePair('total');
    state.mode = mode;
    if (mode === 'total') autoSyncCount();

    syncModeUI();
    syncInputsFromState();
    renderPlanUI();
  }

  function renderSplitPreview() {
    const countRaw = state.sketchCount === null ? NaN : toInt(state.sketchCount, NaN);
    const minRaw = state.totalMin === null ? NaN : toInt(state.totalMin, NaN);
    const secRaw = state.totalSec === null ? NaN : toInt(state.totalSec, NaN);

    const validCount = Number.isFinite(countRaw) && countRaw >= 1 && countRaw <= MAX_SKETCH_COUNT;
    const validTime = Number.isFinite(minRaw) && Number.isFinite(secRaw);
    const mins = validTime ? Math.max(0, minRaw) : 0;
    const secs = validTime ? Math.max(0, secRaw) : 0;
    const totalSec = mins * 60 + secs;

    let ok = false;
    let perText = '—';
    let formula = '';
    let label = '系统均分 · 每张约';

    if (!validCount) {
      formula = `请填写 1–${MAX_SKETCH_COUNT} 之间的张数`;
    } else if (!validTime) {
      formula = '请填写完整的总时长';
    } else if (secRaw > 59) {
      formula = '“秒”请填写 0–59 之间的数';
    } else if (minRaw > 1440) {
      formula = '总时长不能超过 1440 分钟';
    } else if (totalSec <= 0) {
      formula = '总时长需大于 0 秒';
    } else {
      const base = Math.floor(totalSec / countRaw);
      const rem = totalSec % countRaw;
      if (base < MIN_TOTAL_PER_SKETCH) {
        formula = `总时长太短：每张至少需要 ${MIN_TOTAL_PER_SKETCH} 秒`;
      } else {
        ok = true;
        const avg = Math.round(totalSec / countRaw);
        perText = formatClockSec(avg);
        if (rem === 0) {
          label = '系统均分 · 每张用时';
          formula = `${formatClockSec(totalSec)} ÷ ${countRaw} 张`;
        } else {
          label = '系统均分 · 每张约';
          formula = `${formatClockSec(totalSec)} ÷ ${countRaw} 张 · 前 ${rem} 张 ${formatClockSec(base + 1)}，其余 ${countRaw - rem} 张 ${formatClockSec(base)}`;
        }
      }
    }

    dom.splitResult.classList.toggle('is-invalid', !ok);
    dom.splitLabel.textContent = label;
    dom.splitPerSketch.textContent = ok ? perText : '—';
    dom.splitFormula.textContent = formula;
    dom.splitTotal.textContent = validTime && totalSec > 0 ? formatClockSec(totalSec) : '--:--';

    // 张数与照片数量不一致时的说明
    let fitText = '';
    if (ok && state.images.length > 0) {
      const photos = state.images.length;
      if (countRaw > photos) {
        fitText = `参考照片只有 ${photos} 张，将按顺序循环使用：第 ${photos + 1} 张速写会回到第 1 张照片，直到第 ${countRaw} 张。`;
      } else if (countRaw < photos) {
        fitText = `共 ${photos} 张参考照片，本次按顺序使用前 ${countRaw} 张。`;
      }
    }
    dom.fitNote.hidden = !fitText;
    dom.fitNote.textContent = fitText;
  }

  function updatePresetChips() {
    const fixedMin = state.fixedMin === null ? NaN : toInt(state.fixedMin, NaN);
    const fixedSec = state.fixedSec === null ? NaN : toInt(state.fixedSec, NaN);
    const fixedValid = Number.isFinite(fixedMin) && Number.isFinite(fixedSec) && fixedSec <= 59;
    const fixedTotalSec = fixedValid ? Math.max(0, fixedMin) * 60 + Math.max(0, fixedSec) : -1;

    dom.fixedChips.forEach((chip) => {
      chip.classList.toggle('is-active', fixedValid && Number(chip.dataset.sec) === fixedTotalSec);
    });

    const totalMin = state.totalMin === null ? NaN : toInt(state.totalMin, NaN);
    const totalSec = state.totalSec === null ? NaN : toInt(state.totalSec, NaN);
    const totalValid = Number.isFinite(totalMin) && Number.isFinite(totalSec) && totalSec <= 59;
    const totalSeconds = totalValid ? Math.max(0, totalMin) * 60 + Math.max(0, totalSec) : -1;

    dom.totalChips.forEach((chip) => {
      chip.classList.toggle('is-active', totalValid && Number(chip.dataset.sec) === totalSeconds);
    });

    const reminder = state.reminderSec === null ? NaN : toInt(state.reminderSec, NaN);
    dom.reminderChips.forEach((chip) => {
      chip.classList.toggle('is-active', Number.isFinite(reminder) && Number(chip.dataset.sec) === reminder);
    });
  }

  function updateStartSummary(plan) {
    let main = '';
    let sub = '';
    let status = '';

    if (plan.photoCount === 0) {
      status = 'warning';
      main = '还差一步：添加参考照片';
      sub = '照片只在本机处理，可一次选择多张';
    } else if (plan.errors.length > 0) {
      status = 'warning';
      main = plan.errors[0];
      sub = '调整计时方案后即可开始';
    } else if (plan.reminderErrors.length > 0) {
      status = 'warning';
      main = plan.reminderErrors[0];
      sub = '缩短提醒提前量，或加长每张用时';
    } else {
      status = 'ready';
      const perLabel = plan.mode === 'total' && plan.remainder > 0 ? '每张约' : '每张';
      main = `共 ${plan.count} 张 · ${perLabel} ${formatClockSec(plan.approxSec)} · 总时长 ${formatClockSec(plan.totalMs / 1000)}`;
      sub = `准备 3 秒 · 每张剩 ${plan.leadSec} 秒提醒 · 最后 3 秒倒计时`;
    }

    dom.summaryMain.textContent = main;
    dom.summarySub.textContent = sub;
    dom.startSummary.classList.toggle('is-ready', status === 'ready');
    dom.startSummary.classList.toggle('is-warning', status === 'warning');
    dom.startBtn.disabled = !plan.ok;
  }

  function renderPlanUI() {
    const plan = computePlan();

    updatePresetChips();
    renderSplitPreview();

    const reminderErrorText = plan.reminderErrors[0] || '';
    dom.reminderError.hidden = !reminderErrorText;
    dom.reminderError.textContent = reminderErrorText;

    updateStartSummary(plan);
    updateStepperButtons();
  }

  /* ---------------------------------------------------------
     参考照片：读取、排序、移除
     --------------------------------------------------------- */
  function probeImageFile(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const probe = new Image();

      probe.onload = () => {
        if (!probe.naturalWidth || !probe.naturalHeight) {
          URL.revokeObjectURL(url);
          resolve(null);
          return;
        }
        imageSeq += 1;
        resolve({
          id: `img-${Date.now().toString(36)}-${imageSeq}`,
          name: file.name || '未命名照片',
          url,
          width: probe.naturalWidth,
          height: probe.naturalHeight,
          size: Number(file.size) || 0,
        });
      };

      probe.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };

      probe.src = url;
    });
  }

  function isLikelyImageFile(file) {
    if (file.type && file.type.startsWith('image/')) return true;
    return /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name || '');
  }

  async function addFiles(fileList) {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    const candidates = incoming
      .filter(isLikelyImageFile)
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'zh-CN', {
        numeric: true,
        sensitivity: 'base',
      }));
    const wrongType = incoming.length - candidates.length;

    const probed = await Promise.all(candidates.map(probeImageFile));
    const loaded = probed.filter(Boolean);
    const failed = wrongType + (probed.length - loaded.length);

    if (loaded.length > 0) {
      state.images.push(...loaded);
      autoSyncCount();
      syncInputsFromState();
      renderImageList();
      renderPlanUI();

      // 新加入的照片在列表底部，滚动过去方便确认
      window.requestAnimationFrame(() => {
        dom.imageList.scrollTop = dom.imageList.scrollHeight;
      });
    }

    if (loaded.length > 0 && failed > 0) {
      showToast(`已添加 ${loaded.length} 张，跳过 ${failed} 个无法读取的文件`);
    } else if (loaded.length > 0) {
      showToast(`已添加 ${loaded.length} 张参考照片`);
    } else if (failed > 0) {
      showToast(`这 ${failed} 个文件无法作为图片读取`, 'error');
    }
  }

  function afterImagesReordered() {
    autoSyncCount();
    syncInputsFromState();
    renderImageList();
    renderPlanUI();
  }

  function moveImageToIndex(id, targetIndex) {
    const from = state.images.findIndex((img) => img.id === id);
    if (from < 0) return;
    if (targetIndex < 0 || targetIndex >= state.images.length || targetIndex === from) return;

    const [item] = state.images.splice(from, 1);
    state.images.splice(targetIndex, 0, item);
    afterImagesReordered();
  }

  function moveImageRelativeTo(id, overId, placeBefore) {
    if (id === overId) return;
    const from = state.images.findIndex((img) => img.id === id);
    const over = state.images.findIndex((img) => img.id === overId);
    if (from < 0 || over < 0) return;

    const [item] = state.images.splice(from, 1);
    let insertAt = over + (placeBefore ? 0 : 1);
    if (from < insertAt) insertAt -= 1;
    insertAt = clamp(insertAt, 0, state.images.length);
    state.images.splice(insertAt, 0, item);
    afterImagesReordered();
  }

  function removeImage(id) {
    const index = state.images.findIndex((img) => img.id === id);
    if (index < 0) return;

    const [removed] = state.images.splice(index, 1);
    URL.revokeObjectURL(removed.url);
    autoSyncCount();
    syncInputsFromState();
    renderImageList();
    renderPlanUI();
    showToast('已移除 1 张参考照片');
  }

  function clearImages() {
    if (state.images.length === 0) return;

    state.images.forEach((img) => URL.revokeObjectURL(img.url));
    state.images = [];
    state.countTouched = false;
    autoSyncCount();
    syncInputsFromState();
    renderImageList();
    renderPlanUI();
    showToast('已清空参考照片');
  }

  function renderImageList() {
    const images = state.images;
    const hasImages = images.length > 0;

    dom.emptyState.hidden = hasImages;
    dom.imageListWrap.hidden = !hasImages;
    dom.clearImagesBtn.hidden = !hasImages;
    dom.librarySub.textContent = hasImages
      ? `共 ${images.length} 张 · 可调整顺序`
      : '按顺序出场，可调整顺序';

    if (!hasImages) {
      dom.imageList.innerHTML = '';
      return;
    }

    dom.imageList.innerHTML = images.map((img, index) => {
      const name = escapeHtml(img.name);
      const label = `第 ${index + 1} 张，${name}`;
      const isFirst = index === 0;
      const isLast = index === images.length - 1;

      return `
        <li class="image-row" draggable="true" data-id="${img.id}" style="animation-delay:${Math.min(index, 8) * 20}ms">
          <span class="drag-handle" title="按住拖动排序" aria-hidden="true">
            <svg viewBox="0 0 10 16" width="10" height="16" fill="currentColor">
              <circle cx="2.5" cy="3" r="1.3"/><circle cx="7.5" cy="3" r="1.3"/>
              <circle cx="2.5" cy="8" r="1.3"/><circle cx="7.5" cy="8" r="1.3"/>
              <circle cx="2.5" cy="13" r="1.3"/><circle cx="7.5" cy="13" r="1.3"/>
            </svg>
          </span>
          <span class="row-index">${pad2(index + 1)}</span>
          <div class="row-thumb"><img src="${img.url}" alt="" draggable="false" loading="lazy"></div>
          <div class="row-info">
            <div class="row-name" title="${name}">${name}</div>
            <div class="row-meta">${img.width} × ${img.height} · ${formatBytes(img.size)}</div>
          </div>
          <div class="row-actions">
            <button class="icon-btn" type="button" draggable="false" data-action="up" title="上移" aria-label="上移：${label}" ${isFirst ? 'disabled' : ''}>
              <svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14.5 6-6 6 6"/></svg>
            </button>
            <button class="icon-btn" type="button" draggable="false" data-action="down" title="下移" aria-label="下移：${label}" ${isLast ? 'disabled' : ''}>
              <svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9.5 6 6 6-6"/></svg>
            </button>
            <button class="icon-btn row-remove" type="button" draggable="false" data-action="remove" title="移除" aria-label="移除：${label}">
              <svg class="icon icon-sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>
            </button>
          </div>
        </li>
      `;
    }).join('');
  }

  /* ---------------------------------------------------------
     练习页：构建、切换、倒计时
     --------------------------------------------------------- */
  function stopTicker() {
    if (tickerId !== null) {
      window.clearInterval(tickerId);
      tickerId = null;
    }
  }

  function startTicker() {
    stopTicker();
    tickerId = window.setInterval(tick, TICK_INTERVAL);
  }

  function buildSessionDom() {
    const plan = session.plan;

    dom.filmstrip.innerHTML = plan.items.map((imageIndex, step) => {
      const img = state.images[imageIndex];
      return `
        <div class="film-item" role="listitem" data-step="${step}">
          <img src="${img.url}" alt="" draggable="false">
          <span class="film-num">${pad2(step + 1)}</span>
          <span class="film-check" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 6.5"/></svg>
          </span>
        </div>
      `;
    }).join('');
    filmItems = Array.from(dom.filmstrip.children);

    dom.segmentBar.classList.toggle('is-dense', plan.count > 18);
    dom.segmentBar.classList.toggle('is-xdense', plan.count > 48);
    dom.segmentBar.innerHTML = plan.durations
      .map(() => '<span class="segment"><span class="segment-fill"></span></span>')
      .join('');
    segmentEls = Array.from(dom.segmentBar.children);
    segmentFills = segmentEls.map((el) => el.firstElementChild);

    if (plan.mode === 'fixed') {
      dom.sessionPlanTag.textContent = `固定每张 · ${formatClockSec(plan.durations[0] / 1000)}`;
    } else if (plan.exact) {
      dom.sessionPlanTag.textContent = `总量均分 · 每张 ${formatClockSec(plan.approxSec)}`;
    } else {
      const avg = formatClockSec(Math.round(plan.totalMs / plan.count / 1000));
      dom.sessionPlanTag.textContent = `总量均分 · 约 ${avg}/张`;
    }

    dom.timerCard.classList.remove('is-paused');
    dom.timerDial.classList.remove('is-warning');
    dom.reminderBadge.classList.remove('is-fired');
    dom.sessionView.classList.remove('is-paused');
  }

  function syncFilmstrip() {
    if (!session) return;
    const index = session.index;

    filmItems.forEach((item, i) => {
      const done = i < index;
      const current = i === index;
      item.classList.toggle('is-done', done);
      item.classList.toggle('is-current', current);
      if (current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });

    dom.filmstripProgress.textContent = `${pad2(index + 1)} / ${pad2(session.plan.count)}`;

    const current = filmItems[index];
    if (!current) return;
    const stripRect = dom.filmstrip.getBoundingClientRect();
    const itemRect = current.getBoundingClientRect();
    const target = dom.filmstrip.scrollLeft
      + (itemRect.left - stripRect.left)
      - (dom.filmstrip.clientWidth - itemRect.width) / 2;
    try {
      dom.filmstrip.scrollTo({
        left: Math.max(0, target),
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    } catch (err) {
      dom.filmstrip.scrollLeft = Math.max(0, target);
    }
  }

  function syncSegmentClasses() {
    if (!session) return;
    const index = session.index;

    segmentEls.forEach((seg, i) => {
      const done = i < index;
      const current = i === index;
      seg.classList.toggle('is-done', done);
      seg.classList.toggle('is-current', current);
      if (done) segmentFills[i].style.width = '100%';
      else if (!current) segmentFills[i].style.width = '0%';
    });
  }

  function resetCueBadge() {
    if (!session) return;
    dom.reminderBadge.classList.remove('is-fired');
    dom.reminderBadgeText.textContent = `剩 ${session.plan.leadSec} 秒提醒`;
    dom.timerDial.classList.remove('is-warning');
  }

  /** 更新当前步骤相关的静态内容：照片、序号、标题、缩略条、进度分段 */
  function applyCurrentStep(animateImage) {
    const plan = session.plan;
    const index = session.index;
    const imageIndex = plan.items[index];
    const img = state.images[imageIndex];
    const count = plan.count;

    dom.stageIndex.textContent = `第 ${pad2(index + 1)} 张`;
    dom.stageTotal.textContent = `/ 共 ${pad2(count)} 张`;
    dom.currentTitle.textContent = `第 ${index + 1} 张速写`;
    dom.dialSub.textContent = `本张 ${formatClockSec(plan.durations[index] / 1000)} · 共 ${count} 张`;

    let tag = `参考图 ${pad2(imageIndex + 1)}`;
    if (plan.photoCount !== count) tag += ` / ${pad2(plan.photoCount)}`;
    if (count > plan.photoCount) tag += ' · 循环';
    dom.stagePhotoTag.textContent = tag;
    dom.stagePhotoTag.title = img.name;

    if (dom.sessionImage.dataset.src !== img.url) {
      dom.sessionImage.src = img.url;
      dom.sessionImage.dataset.src = img.url;
    }
    dom.sessionImage.alt = `第 ${index + 1} 张速写的参考图：${img.name}`;

    if (animateImage) {
      replayAnimation(dom.sessionImage, 'swap-in');
    } else {
      dom.sessionImage.classList.remove('swap-in');
    }

    if (index < count - 1) {
      const nextImg = state.images[plan.items[index + 1]];
      dom.nextPeek.classList.remove('is-last');
      dom.nextPeek.innerHTML = `
        <img src="${nextImg.url}" alt="" draggable="false">
        <div><span>下一张</span><b>第 ${pad2(index + 2)} 张</b></div>
      `;
    } else {
      dom.nextPeek.classList.add('is-last');
      dom.nextPeek.innerHTML = `
        <span class="peek-flag" aria-hidden="true">
          <svg class="icon icon-sm" viewBox="0 0 24 24"><path d="M6 21V4M6 4h11l-2.5 4L17 12H6"/></svg>
        </span>
        <div><span>最后一张</span><b>画完收笔</b></div>
      `;
    }

    syncFilmstrip();
    syncSegmentClasses();
    resetCueBadge();
  }

  function updatePauseUI() {
    const paused = Boolean(session && session.paused);

    dom.timerCard.classList.toggle('is-paused', paused);
    dom.sessionView.classList.toggle('is-paused', paused);
    dom.pausedVeil.hidden = !paused;
    dom.statusText.textContent = paused ? '已暂停' : (session.preparing ? '准备中' : '进行中');
    dom.pauseBtnText.textContent = paused ? '继续' : '暂停';
    dom.pauseBtn.setAttribute('aria-label', paused ? '继续计时' : '暂停计时');
    dom.dialLabel.textContent = paused ? '已暂停' : '本张剩余';
  }

  /** 刷新倒计时数字、圆环、整体进度和分段条 */
  function updateTimerDisplay(remainingMs) {
    if (!session) return;
    const plan = session.plan;
    const index = session.index;
    const duration = plan.durations[index];
    const safeRemaining = clamp(remainingMs, 0, duration);
    const remainingFraction = duration > 0 ? safeRemaining / duration : 0;

    const clockText = formatClockMs(safeRemaining);
    dom.dialTime.textContent = clockText;
    updateDialTimeClass(clockText);

    dom.dialProgress.style.strokeDashoffset = String(DIAL_CIRCUMFERENCE * (1 - remainingFraction));
    dom.timerDial.classList.toggle('is-warning', safeRemaining <= Math.max(plan.leadMs, COUNTDOWN_MS));

    const elapsed = clamp(plan.prefix[index] + (duration - safeRemaining), 0, plan.totalMs);
    const overallFraction = plan.totalMs > 0 ? elapsed / plan.totalMs : 0;
    const percent = Math.floor(overallFraction * 100 + 1e-7);

    dom.overallPercent.textContent = `${percent}%`;
    dom.overallFraction.textContent = `第 ${index + 1} / ${plan.count} 张`;
    dom.overallTime.textContent = `已用 ${formatClockSec(Math.floor(elapsed / 1000 + 1e-7))} / 总计 ${formatClockSec(plan.totalMs / 1000)}`;
    dom.segmentBar.setAttribute('aria-valuenow', String(percent));

    if (segmentFills[index]) {
      segmentFills[index].style.width = `${clamp((1 - remainingFraction) * 100, 0, 100)}%`;
    }
  }

  function fireCue(remaining) {
    if (!session || session.cueFired) return;
    session.cueFired = true;

    dom.reminderBadgeText.textContent = '已到提醒点 · 注意收尾';
    dom.reminderBadge.classList.remove('is-fired');
    void dom.reminderBadge.offsetWidth;
    dom.reminderBadge.classList.add('is-fired');

    if (remaining > COUNTDOWN_MS) playCue();
    announce(`第 ${session.index + 1} 张还剩 ${session.plan.leadSec} 秒`);
  }

  function handleSketchChanged() {
    applyCurrentStep(true);
    announce(`第 ${session.index + 1} 张，共 ${session.plan.count} 张`);
  }

  /**
   * 按绝对时间推进：若浏览器标签页被挂起或回调延迟，
   * 这里会一次补齐所有已经到期的速写，保证总时长不漂移。
   * 返回 true 表示整轮练习已经完成。
   */
  function advanceIfNeeded(now) {
    const plan = session.plan;

    while (session.runStart + session.remainingAtAnchor <= now) {
      const endAt = session.runStart + session.remainingAtAnchor;
      session.totalElapsedBase += session.remainingAtAnchor;

      if (session.index === plan.count - 1) {
        completeSession();
        return true;
      }

      session.index += 1;
      session.lastSecond = 0;
      session.remainingAtAnchor = plan.durations[session.index];
      session.runStart = endAt;
      session.cueFired = false;
    }
    return false;
  }

  function showCountdown(remaining) {
    const second = Math.ceil(remaining / 1000);
    if (second === session.lastSecond) return;
    session.lastSecond = second;
    if (session.preparing) {
      dom.countInNumber.textContent = second;
    } else {
      dom.reminderBadgeText.textContent = '倒计时 · ' + second + ' 秒';
    }
    // 准备时音高上行，收尾时下行。
    const tickFrequency = session.preparing ? 1000 - second * 120 : 400 + second * 100;
    playCue({ tickFrequency });
  }

  function tick(now = performance.now()) {
    if (state.view !== 'session' || !session || session.paused) return;

    if (session.preparing) {
      const readyAt = session.runStart + session.remainingAtAnchor;
      if (now < readyAt) {
        showCountdown(readyAt - now);
        return;
      }
      session.preparing = false;
      session.lastSecond = 0;
      session.runStart = readyAt;
      session.remainingAtAnchor = session.plan.durations[0];
      dom.countIn.hidden = true;
      updatePauseUI();
      announce('开始落笔');
    }
    const indexBefore = session.index;

    if (advanceIfNeeded(now)) return;

    if (session.index !== indexBefore) {
      handleSketchChanged();
    }

    const plan = session.plan;
    const elapsedInSegment = now - session.runStart;
    const remaining = Math.max(0, session.remainingAtAnchor - elapsedInSegment);

    if (!session.cueFired && remaining <= plan.leadMs) {
      fireCue(remaining);
    }
    if (remaining <= COUNTDOWN_MS) showCountdown(remaining);

    updateTimerDisplay(remaining);
  }

  function startSession() {
    // 进入练习前收起设置页的提示浮层与主题列表，避免遮挡计时界面
    closeThemeMenu(false);
    window.clearTimeout(toastTimer);
    dom.toast.classList.remove('is-visible');

    // 点击开始时再兜底归一一次，避免输入框还未失焦等边缘情况
    normalizeTimePair('fixed');
    normalizeTimePair('total');
    normalizeReminder();
    const fallbackCount = state.images.length > 0
      ? Math.min(state.images.length, MAX_SKETCH_COUNT)
      : DEFAULT_SKETCH_COUNT;
    state.sketchCount = clamp(toInt(state.sketchCount, fallbackCount), 1, MAX_SKETCH_COUNT);
    syncInputsFromState();

    const plan = computePlan();
    if (!plan.ok) {
      setView('setup');
      renderPlanUI();
      return;
    }

    if (state.soundOn) getAudioContext();
    stopTicker();

    session = {
      plan,
      index: 0,
      preparing: true,
      lastSecond: 0,
      remainingAtAnchor: COUNTDOWN_MS,
      runStart: null,
      totalElapsedBase: 0,
      paused: false,
      cueFired: false,
    };

    setView('session');
    buildSessionDom();
    applyCurrentStep(false);
    updateTimerDisplay(plan.durations[0]);
    dom.countIn.hidden = false;
    updatePauseUI();
    session.runStart = performance.now();
    tick();
    startTicker();

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    dom.pauseBtn.focus({ preventScroll: true });

    const planSentence = plan.mode === 'fixed'
      ? `每张 ${formatClockSec(plan.durations[0] / 1000)}，共 ${plan.count} 张`
      : `共 ${plan.count} 张，总时长 ${formatClockSec(plan.totalMs / 1000)}，每张约 ${formatClockSec(plan.approxSec)}`;
    announce(`准备 3 秒。${planSentence}。`);
  }

  function pauseSession() {
    if (!session || session.paused || state.view !== 'session') return;

    const now = performance.now();
    tick(now);
    if (state.view !== 'session' || !session || session.paused) return;

    const delta = now - session.runStart;
    const remaining = session.remainingAtAnchor - delta;
    if (!session.preparing) session.totalElapsedBase += delta;
    session.remainingAtAnchor = remaining;
    session.runStart = null;
    session.paused = true;

    stopTicker();
    updatePauseUI();
    announce('已暂停');
  }

  function resumeSession() {
    if (!session || !session.paused || state.view !== 'session') return;

    session.runStart = performance.now();
    session.paused = false;
    updatePauseUI();
    startTicker();
    tick();
    announce('继续计时');
  }

  function togglePause() {
    if (!session || state.view !== 'session') return;
    if (session.paused) resumeSession();
    else pauseSession();
  }

  /* ---------------------------------------------------------
     完成页
     --------------------------------------------------------- */
  function formatReceiptDate(date) {
    return `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function completeSession() {
    if (!session) return;
    stopTicker();
    session.paused = true;

    const plan = session.plan;
    setView('complete');
    renderComplete(plan);

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    announce(`练习完成，共完成 ${plan.count} 张速写。`);
    dom.againBtn.focus({ preventScroll: true });
  }

  function renderComplete(plan) {
    dom.completeDate.textContent = formatReceiptDate(new Date());

    dom.completeLead.textContent = plan.count === 1
      ? '1 张速写完成，时间刚刚好。'
      : `${plan.count} 张速写全部完成，时间刚刚好。`;

    const totalSec = plan.totalMs / 1000;
    const rough = plan.mode === 'total' && totalSec % plan.count !== 0;
    const perValue = `${rough ? '≈ ' : ''}${formatClockSec(plan.approxSec)}`;
    const modeNote = plan.mode === 'fixed' ? '固定节奏' : (rough ? '每张相差不超过 1 秒' : '均分，刚好用完');

    dom.completeStats.innerHTML = `
      <div class="stat">
        <span class="stat-label">练习总时长</span>
        <strong class="stat-value">${formatClockSec(totalSec)}</strong>
        <span class="stat-note">${plan.mode === 'fixed' ? '固定每张' : '总量均分'}</span>
      </div>
      <div class="stat">
        <span class="stat-label">完成张数</span>
        <strong class="stat-value">${plan.count}<small>/ ${plan.count} 张</small></strong>
        <span class="stat-note">全部完成</span>
      </div>
      <div class="stat">
        <span class="stat-label">${plan.mode === 'fixed' ? '每张用时' : '平均每张'}</span>
        <strong class="stat-value">${perValue}</strong>
        <span class="stat-note">${modeNote}</span>
      </div>
      <div class="stat">
        <span class="stat-label">提示音提醒</span>
        <strong class="stat-value">剩 ${plan.leadSec}<small>秒</small></strong>
        <span class="stat-note">最后 3 秒逐秒倒计时</span>
      </div>
    `;

    dom.completeThumbs.innerHTML = plan.items.map((imageIndex, step) => {
      const img = state.images[imageIndex];
      return `
        <div class="complete-thumb" role="listitem">
          <img src="${img.url}" alt="第 ${step + 1} 张参考图：${escapeHtml(img.name)}" draggable="false">
          <span class="thumb-num">${pad2(step + 1)}</span>
          <span class="thumb-check" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 6.5"/></svg>
          </span>
        </div>
      `;
    }).join('');

    const modeLabel = plan.mode === 'fixed' ? '固定每张' : '总量均分';
    const cycleLabel = plan.count > plan.photoCount ? ' · 照片循环使用' : '';
    dom.completeSeqMeta.textContent = `${plan.count} 张 · ${modeLabel}${cycleLabel}`;
  }

  function returnToSetup() {
    stopTicker();
    session = null;
    if (modalOpen) closeExitModal(false, true);
    setView('setup');
    syncInputsFromState();
    renderImageList();
    renderPlanUI();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }

  function startAgain() {
    if (state.view !== 'complete') return;
    const plan = computePlan();
    if (!plan.ok) {
      returnToSetup();
      return;
    }
    startSession();
  }

  /* ---------------------------------------------------------
     退出确认弹窗
     --------------------------------------------------------- */
  function openExitModal() {
    if (state.view !== 'session' || !session || modalOpen) return;

    const wasPaused = session.paused;
    if (!wasPaused) {
      pauseSession();
      // 暂停瞬间可能恰好完成最后一张
      if (state.view !== 'session' || !session) return;
    }

    modalReturnPaused = wasPaused;
    modalOpen = true;
    dom.modal.hidden = false;
    document.body.classList.add('modal-open');
    window.requestAnimationFrame(() => dom.modalCancel.focus());
  }

  function closeExitModal(shouldResume, silent = false) {
    if (!modalOpen) return;
    modalOpen = false;
    dom.modal.hidden = true;
    document.body.classList.remove('modal-open');

    if (shouldResume && state.view === 'session' && session && !modalReturnPaused) {
      resumeSession();
    } else if (!silent && state.view === 'session') {
      dom.pauseBtn.focus({ preventScroll: true });
    }
  }

  function confirmExit() {
    if (!modalOpen) return;
    modalOpen = false;
    dom.modal.hidden = true;
    document.body.classList.remove('modal-open');

    stopTicker();
    session = null;
    setView('setup');
    syncInputsFromState();
    renderImageList();
    renderPlanUI();
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    dom.startBtn.focus({ preventScroll: true });
    announce('已结束练习，回到设置页');
  }

  /* ---------------------------------------------------------
     事件绑定
     --------------------------------------------------------- */
  function chooseFiles() {
    dom.fileInput.click();
  }

  function bindImageEvents() {
    dom.addImagesBtn.addEventListener('click', chooseFiles);
    dom.emptyChooseBtn.addEventListener('click', chooseFiles);
    dom.addMoreBtn.addEventListener('click', chooseFiles);

    dom.fileInput.addEventListener('change', () => {
      const files = dom.fileInput.files;
      addFiles(files);
      dom.fileInput.value = '';
    });

    dom.clearImagesBtn.addEventListener('click', clearImages);

    // 列表内按钮（上移 / 下移 / 移除）
    dom.imageList.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn || btn.disabled) return;
      const row = btn.closest('.image-row');
      if (!row) return;

      const id = row.dataset.id;
      const index = state.images.findIndex((img) => img.id === id);
      if (index < 0) return;

      const action = btn.dataset.action;
      if (action === 'up') {
        moveImageToIndex(id, index - 1);
      } else if (action === 'down') {
        moveImageToIndex(id, index + 1);
      } else if (action === 'remove') {
        removeImage(id);
      }
    });

    // 列表内拖动排序
    dom.imageList.addEventListener('dragstart', (event) => {
      const row = event.target.closest('.image-row');
      if (!row) return;

      dragImageId = row.dataset.id;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        try { event.dataTransfer.setData('text/plain', dragImageId); } catch (err) { /* ignore */ }
      }
      window.requestAnimationFrame(() => {
        if (dragImageId === row.dataset.id) row.classList.add('dragging');
      });
    });

    dom.imageList.addEventListener('dragover', (event) => {
      if (!dragImageId) return;
      const row = event.target.closest('.image-row');
      dom.imageList.querySelectorAll('.drop-before, .drop-after').forEach((el) => {
        el.classList.remove('drop-before', 'drop-after');
      });
      if (!row) return;

      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      if (row.dataset.id === dragImageId) return;

      const rect = row.getBoundingClientRect();
      const placeBefore = event.clientY < rect.top + rect.height / 2;
      row.classList.add(placeBefore ? 'drop-before' : 'drop-after');
    });

    dom.imageList.addEventListener('drop', (event) => {
      if (!dragImageId) return;
      const row = event.target.closest('.image-row');
      if (!row) return;

      event.preventDefault();
      const rect = row.getBoundingClientRect();
      const placeBefore = event.clientY < rect.top + rect.height / 2;
      const draggedId = dragImageId;
      const overId = row.dataset.id;

      dragImageId = null;
      moveImageRelativeTo(draggedId, overId, placeBefore);
      dom.imageList.querySelectorAll('.drop-before, .drop-after, .dragging').forEach((el) => {
        el.classList.remove('drop-before', 'drop-after', 'dragging');
      });
    });

    dom.imageList.addEventListener('dragend', () => {
      dragImageId = null;
      dom.imageList.querySelectorAll('.drop-before, .drop-after, .dragging').forEach((el) => {
        el.classList.remove('drop-before', 'drop-after', 'dragging');
      });
    });

    dom.imageList.addEventListener('dragleave', (event) => {
      if (!dragImageId) return;
      if (!dom.imageList.contains(event.relatedTarget)) {
        dom.imageList.querySelectorAll('.drop-before, .drop-after').forEach((el) => {
          el.classList.remove('drop-before', 'drop-after');
        });
      }
    });
  }

  function bindFileDrop() {
    const isFileDrag = (event) => {
      const dt = event.dataTransfer;
      if (!dt) return false;
      if (dt.types) {
        for (let i = 0; i < dt.types.length; i += 1) {
          if (dt.types[i] === 'Files') return true;
        }
      }
      return false;
    };

    const hideOverlay = () => {
      fileDragDepth = 0;
      dom.fileDropOverlay.classList.remove('is-visible');
    };

    window.addEventListener('dragenter', (event) => {
      if (!isFileDrag(event)) return;
      if (state.view !== 'setup') return;
      event.preventDefault();
      fileDragDepth += 1;
      dom.fileDropOverlay.classList.add('is-visible');
    });

    window.addEventListener('dragover', (event) => {
      if (!isFileDrag(event)) return;
      if (state.view !== 'setup') return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      dom.fileDropOverlay.classList.add('is-visible');
    });

    window.addEventListener('dragleave', (event) => {
      if (!isFileDrag(event)) return;
      fileDragDepth = Math.max(0, fileDragDepth - 1);
      if (fileDragDepth === 0 || event.relatedTarget === null) {
        hideOverlay();
      }
    });

    window.addEventListener('drop', (event) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      hideOverlay();

      if (state.view === 'setup') {
        addFiles(event.dataTransfer ? event.dataTransfer.files : null);
      } else {
        showToast('添加照片需要先回到设置页', 'error');
      }
    });
  }

  function bindPlanEvents() {
    // 模式切换
    dom.modeFixed.addEventListener('click', () => setMode('fixed'));
    dom.modeTotal.addEventListener('click', () => setMode('total'));

    [dom.modeFixed, dom.modeTotal].forEach((btn) => {
      btn.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        const nextMode = state.mode === 'fixed' ? 'total' : 'fixed';
        setMode(nextMode);
        (nextMode === 'fixed' ? dom.modeFixed : dom.modeTotal).focus();
      });
    });

    // 数字输入：输入时只更新状态，不重写输入框，避免打断输入
    const bindNumberInput = (input, key, afterChange) => {
      input.addEventListener('input', () => {
        state[key] = readNumberInput(input);
        if (afterChange) afterChange();
        renderPlanUI();
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          input.blur();
        }
      });
    };

    bindNumberInput(dom.fixedMin, 'fixedMin');
    bindNumberInput(dom.fixedSec, 'fixedSec');
    bindNumberInput(dom.totalMin, 'totalMin');
    bindNumberInput(dom.totalSec, 'totalSec');
    bindNumberInput(dom.reminderSec, 'reminderSec');
    bindNumberInput(dom.sketchCount, 'sketchCount', () => {
      state.countTouched = true;
      updateStepperButtons();
    });

    // 失焦时归一化并写回
    [dom.fixedMin, dom.fixedSec].forEach((input) => {
      input.addEventListener('blur', () => {
        normalizeTimePair('fixed');
        syncInputsFromState();
        renderPlanUI();
      });
    });

    [dom.totalMin, dom.totalSec].forEach((input) => {
      input.addEventListener('blur', () => {
        normalizeTimePair('total');
        syncInputsFromState();
        renderPlanUI();
      });
    });

    dom.sketchCount.addEventListener('blur', () => {
      normalizeCount();
      syncInputsFromState();
      renderPlanUI();
    });

    dom.reminderSec.addEventListener('blur', () => {
      normalizeReminder();
      syncInputsFromState();
      renderPlanUI();
    });

    // 张数步进
    dom.countMinus.addEventListener('click', () => {
      const current = Number.isFinite(toInt(state.sketchCount, NaN))
        ? toInt(state.sketchCount, 1)
        : 1;
      state.sketchCount = clamp(current - 1, 1, MAX_SKETCH_COUNT);
      state.countTouched = true;
      writeInput(dom.sketchCount, state.sketchCount);
      updateStepperButtons();
      renderPlanUI();
    });

    dom.countPlus.addEventListener('click', () => {
      const current = Number.isFinite(toInt(state.sketchCount, NaN))
        ? toInt(state.sketchCount, 1)
        : 1;
      state.sketchCount = clamp(current + 1, 1, MAX_SKETCH_COUNT);
      state.countTouched = true;
      writeInput(dom.sketchCount, state.sketchCount);
      updateStepperButtons();
      renderPlanUI();
    });

    // 预设胶囊
    dom.fixedChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const totalSec = Number(chip.dataset.sec) || 0;
        state.fixedMin = Math.floor(totalSec / 60);
        state.fixedSec = totalSec % 60;
        syncInputsFromState();
        renderPlanUI();
      });
    });

    dom.totalChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const totalSec = Number(chip.dataset.sec) || 0;
        state.totalMin = Math.floor(totalSec / 60);
        state.totalSec = totalSec % 60;
        syncInputsFromState();
        renderPlanUI();
      });
    });

    dom.reminderChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        state.reminderSec = Number(chip.dataset.sec) || 10;
        syncInputsFromState();
        renderPlanUI();
      });
    });

    dom.previewSoundBtn.addEventListener('click', previewCue);
    dom.soundToggle.addEventListener('click', () => {
      setSoundOn(!state.soundOn);
    });

    dom.startBtn.addEventListener('click', startSession);
  }

  function bindSessionEvents() {
    dom.pauseBtn.addEventListener('click', togglePause);
    dom.exitBtn.addEventListener('click', openExitModal);
    dom.againBtn.addEventListener('click', startAgain);
    dom.backToSetupBtn.addEventListener('click', returnToSetup);

    dom.modalCancel.addEventListener('click', () => closeExitModal(true));
    dom.modalConfirm.addEventListener('click', confirmExit);

    $$('[data-close-modal]', dom.modal).forEach((el) => {
      el.addEventListener('click', () => closeExitModal(true));
    });

    // 弹窗内的焦点循环
    dom.modal.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const focusable = [dom.modalCancel, dom.modalConfirm];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // 全局键盘：空格暂停 / 继续，Esc 结束或关闭弹窗，Enter 再来一轮
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        if (themeMenuOpen) {
          event.preventDefault();
          closeThemeMenu(true);
          return;
        }
        if (modalOpen) {
          event.preventDefault();
          closeExitModal(true);
        } else if (state.view === 'session') {
          event.preventDefault();
          openExitModal();
        }
        return;
      }

      if (modalOpen) return;

      const tag = (event.target && event.target.tagName ? event.target.tagName : '').toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || (event.target && event.target.isContentEditable);
      const isButtonLike = tag === 'button' || tag === 'a';

      if (event.code === 'Space' && state.view === 'session') {
        if (isTyping || isButtonLike) return;
        event.preventDefault();
        togglePause();
        return;
      }

      if (event.key === 'Enter' && state.view === 'complete') {
        if (isTyping || isButtonLike) return;
        event.preventDefault();
        startAgain();
      }
    });

    // 页面从后台回来时立即结算一次，避免显示过期时间
    document.addEventListener('visibilitychange', () => {
      syncScreenLock();
      if (!document.hidden && state.view === 'session' && session && !session.paused) {
        tick();
      }
    });

    window.addEventListener('beforeunload', () => {
      state.images.forEach((img) => URL.revokeObjectURL(img.url));
    });
  }

  /* ---------------------------------------------------------
     初始化
     --------------------------------------------------------- */
  function buildDialTicks() {
    const ns = 'http://www.w3.org/2000/svg';
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < 60; i += 1) {
      const major = i % 5 === 0;
      const angle = ((i * 6 - 90) * Math.PI) / 180;
      const outer = 147;
      const inner = major ? 139.5 : 143;
      const line = document.createElementNS(ns, 'line');

      line.setAttribute('x1', (150 + Math.cos(angle) * inner).toFixed(2));
      line.setAttribute('y1', (150 + Math.sin(angle) * inner).toFixed(2));
      line.setAttribute('x2', (150 + Math.cos(angle) * outer).toFixed(2));
      line.setAttribute('y2', (150 + Math.sin(angle) * outer).toFixed(2));
      if (major) line.setAttribute('class', 'is-major');
      fragment.appendChild(line);
    }

    dom.dialTicks.appendChild(fragment);
  }

  function init() {
    buildDialTicks();
    dom.dialProgress.style.strokeDasharray = `${DIAL_CIRCUMFERENCE} ${DIAL_CIRCUMFERENCE}`;
    dom.dialProgress.style.strokeDashoffset = String(DIAL_CIRCUMFERENCE);

    applyTheme(getStoredTheme() || DEFAULT_THEME);
    syncSoundToggle();
    autoSyncCount();
    syncInputsFromState();
    syncModeUI();
    renderImageList();
    renderPlanUI();

    bindImageEvents();
    bindFileDrop();
    bindPlanEvents();
    bindSessionEvents();
    bindThemeEvents();

    setView('setup');
  }

  init();
})();
