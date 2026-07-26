/* main.js — điều khiển sảnh, vòng lặp game, bàn phím/cảm ứng, điểm cao */

(function () {
  const $ = sel => document.querySelector(sel);

  const lobby = $('#lobby');
  const gameScreen = $('#gameScreen');
  const canvas = $('#gameCanvas');
  const ctx = canvas.getContext('2d');
  const overlay = $('#overlayMsg');
  const msgTitle = $('#msgTitle');
  const msgSub = $('#msgSub');
  const scoreVal = $('#scoreVal');
  const bestVal = $('#bestVal');
  const gameTitle = $('#gameTitle');
  const controlsHint = $('#controlsHint');

  const HS_KEY = 'retro-arcade-hiscores';
  let hiscores = {};
  try { hiscores = JSON.parse(localStorage.getItem(HS_KEY)) || {}; } catch { hiscores = {}; }

  function saveHiscores() {
    try { localStorage.setItem(HS_KEY, JSON.stringify(hiscores)); } catch {}
  }

  function renderLobbyScores() {
    document.querySelectorAll('[data-hs]').forEach(el => {
      el.textContent = 'HI-SCORE ' + (hiscores[el.dataset.hs] || 0);
    });
  }
  renderLobbyScores();

  /* ---------- trạng thái ---------- */

  let current = null;        // game object đang chơi
  let currentKey = null;
  let state = 'lobby';       // lobby | ready | playing | paused | gameover
  let rafId = null;
  let lastTime = 0;
  let score = 0;

  const keys = { left: false, right: false, up: false, down: false };
  const fx = new ParticleFX();
  const shake = new ScreenShake();

  const env = {
    ctx, W: canvas.width, H: canvas.height, keys, fx, shake, sfx: Sfx,
    setScore(n) {
      score = n;
      scoreVal.textContent = n;
      if (n > (hiscores[currentKey] || 0)) {
        hiscores[currentKey] = n;
        bestVal.textContent = n;
        saveHiscores();
      }
    },
    gameOver(text) {
      state = 'gameover';
      msgTitle.textContent = text || 'GAME OVER';
      msgSub.textContent = 'Điểm: ' + score + ' — Nhấn SPACE để chơi lại';
      overlay.classList.remove('hidden');
    }
  };

  /* ---------- vòng lặp ---------- */

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(50, t - lastTime || 16);
    lastTime = t;

    if (state === 'playing') current.update(dt);
    fx.update();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, env.W, env.H);
    ctx.save();
    shake.apply(ctx);
    current.draw();
    fx.draw(ctx);
    ctx.restore();
  }

  /* ---------- mở / đóng game ---------- */

  function openGame(key) {
    currentKey = key;
    current = Games[key];
    gameTitle.textContent = current.title;
    controlsHint.textContent = current.hint;
    bestVal.textContent = hiscores[key] || 0;

    lobby.classList.remove('active');
    gameScreen.classList.add('active');

    startRound();
    lastTime = performance.now();
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function startRound() {
    fx.clear();
    current.init(env);
    state = 'ready';
    msgTitle.textContent = 'READY?';
    msgSub.textContent = 'Nhấn SPACE hoặc chạm để bắt đầu';
    overlay.classList.remove('hidden');
  }

  function closeGame() {
    cancelAnimationFrame(rafId);
    rafId = null;
    current = null;
    state = 'lobby';
    renderLobbyScores();
    gameScreen.classList.remove('active');
    lobby.classList.add('active');
  }

  document.querySelectorAll('.cabinet').forEach(btn => {
    btn.addEventListener('click', () => {
      Sfx.coin();
      openGame(btn.dataset.game);
    });
  });

  $('#btnBack').addEventListener('click', () => { Sfx.select(); closeGame(); });

  /* ---------- SPACE: bắt đầu / tạm dừng / chơi lại / hard-drop ---------- */

  function pressAction() {
    if (state === 'ready') {
      state = 'playing';
      overlay.classList.add('hidden');
      Sfx.select();
    } else if (state === 'gameover') {
      startRound();
    } else if (state === 'playing') {
      if (currentKey === 'tetris') { current.input('action'); return; }
      state = 'paused';
      msgTitle.textContent = 'PAUSED';
      msgSub.textContent = 'Nhấn SPACE để tiếp tục';
      overlay.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      overlay.classList.add('hidden');
    }
  }

  /* ---------- bàn phím ---------- */

  const KEYMAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    a: 'left', d: 'right', w: 'up', s: 'down',
    A: 'left', D: 'right', W: 'up', S: 'down'
  };

  addEventListener('keydown', e => {
    if (!current) return;
    if (e.code === 'Space') { e.preventDefault(); pressAction(); return; }
    if (e.key === 'Escape') { closeGame(); return; }
    const dir = KEYMAP[e.key];
    if (!dir) return;
    e.preventDefault();
    keys[dir] = true;
    if (state === 'playing' && !e.repeat) current.input?.(dir);
    else if (state === 'playing' && e.repeat && (currentKey === 'tetris'))
      current.input?.(dir); // giữ phím để dịch nhanh trong tetris
  });

  addEventListener('keyup', e => {
    const dir = KEYMAP[e.key];
    if (dir) keys[dir] = false;
  });

  /* ---------- cảm ứng ---------- */

  overlay.addEventListener('pointerdown', () => { if (current) pressAction(); });

  document.querySelectorAll('#touchPad button').forEach(btn => {
    const dir = btn.dataset.dir;
    const press = e => {
      e.preventDefault();
      if (!current) return;
      if (dir === 'action') { pressAction(); return; }
      keys[dir] = true;
      if (state === 'playing') current.input?.(dir);
    };
    const release = () => { if (dir !== 'action') keys[dir] = false; };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });

  // vuốt trên canvas để điều khiển snake
  let touchStart = null;
  canvas.addEventListener('pointerdown', e => { touchStart = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    if (!touchStart || !current || state !== 'playing') { touchStart = null; return; }
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    touchStart = null;
    if (Math.hypot(dx, dy) < 24) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    current.input?.(dir);
  });

  /* ---------- nút CRT & âm thanh ---------- */

  const crtBtn = $('#toggleCrt');
  crtBtn.addEventListener('click', () => {
    const off = $('#crtOverlay').classList.toggle('off');
    crtBtn.textContent = 'CRT: ' + (off ? 'OFF' : 'ON');
    Sfx.select();
  });

  const soundBtn = $('#toggleSound');
  soundBtn.addEventListener('click', () => {
    Sfx.setEnabled(!Sfx.enabled);
    soundBtn.textContent = '♪ SOUND: ' + (Sfx.enabled ? 'ON' : 'OFF');
    if (Sfx.enabled) Sfx.select();
  });

  // tạm dừng khi rời tab
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'playing') pressAction();
  });
})();
