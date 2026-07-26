/* games.js — 4 game retro: Snake, Tetris, Breakout, Pong
   Mỗi game có: title, hint, init(env), update(dt), draw()
   env = { ctx, W, H, keys, fx, shake, sfx, setScore, gameOver } */

window.Games = {};

const COLORS = {
  pink: '#ff2bd6', cyan: '#00f0ff', yellow: '#ffe600',
  green: '#39ff14', purple: '#9d4edd', white: '#e8e6ff'
};

function glowRect(ctx, x, y, w, h, color, blur = 12) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/* ================= SNAKE ================= */

window.Games.snake = {
  title: 'SNAKE',
  hint: '← ↑ ↓ → di chuyển · SPACE tạm dừng',

  init(env) {
    this.env = env;
    this.cell = 20;
    this.cols = env.W / this.cell;   // 32
    this.rows = env.H / this.cell;   // 24
    this.snake = [{ x: 8, y: 12 }, { x: 7, y: 12 }, { x: 6, y: 12 }];
    this.dir = { x: 1, y: 0 };
    this.nextDir = { x: 1, y: 0 };
    this.food = null;
    this.score = 0;
    this.acc = 0;
    this.speed = 110;               // ms mỗi bước, giảm dần
    this.spawnFood();
    env.setScore(0);
  },

  spawnFood() {
    do {
      this.food = {
        x: Math.floor(Math.random() * this.cols),
        y: Math.floor(Math.random() * this.rows)
      };
    } while (this.snake.some(s => s.x === this.food.x && s.y === this.food.y));
  },

  input(dir) {
    const d = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } }[dir];
    if (!d) return;
    if (d.x === -this.dir.x && d.y === -this.dir.y) return; // không quay đầu
    this.nextDir = d;
  },

  update(dt) {
    this.acc += dt;
    if (this.acc < this.speed) return;
    this.acc = 0;

    this.dir = this.nextDir;
    const head = { x: this.snake[0].x + this.dir.x, y: this.snake[0].y + this.dir.y };

    // đâm tường hoặc thân mình
    if (head.x < 0 || head.y < 0 || head.x >= this.cols || head.y >= this.rows ||
        this.snake.some(s => s.x === head.x && s.y === head.y)) {
      this.env.sfx.over();
      this.env.shake.hit(10);
      this.env.fx.burst(this.snake[0].x * this.cell + 10, this.snake[0].y * this.cell + 10, COLORS.green, 26, 4);
      this.env.gameOver();
      return;
    }

    this.snake.unshift(head);

    if (head.x === this.food.x && head.y === this.food.y) {
      this.score += 10;
      this.env.setScore(this.score);
      this.env.sfx.eat();
      this.env.fx.burst(this.food.x * this.cell + 10, this.food.y * this.cell + 10, COLORS.pink, 16, 3);
      this.speed = Math.max(55, this.speed - 2);
      this.spawnFood();
    } else {
      this.snake.pop();
    }
  },

  draw() {
    const { ctx } = this.env, c = this.cell;

    // lưới mờ
    ctx.strokeStyle = 'rgba(157,78,221,.10)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= this.cols; x++) { ctx.beginPath(); ctx.moveTo(x * c, 0); ctx.lineTo(x * c, this.env.H); ctx.stroke(); }
    for (let y = 0; y <= this.rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * c); ctx.lineTo(this.env.W, y * c); ctx.stroke(); }

    // mồi nhấp nháy
    const pulse = 0.7 + 0.3 * Math.sin(performance.now() / 160);
    ctx.save();
    ctx.globalAlpha = pulse;
    glowRect(ctx, this.food.x * c + 3, this.food.y * c + 3, c - 6, c - 6, COLORS.pink, 18);
    ctx.restore();

    // thân rắn gradient xanh
    this.snake.forEach((s, i) => {
      const t = 1 - i / this.snake.length;
      const color = i === 0 ? COLORS.yellow : COLORS.green;
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.55 * t;
      glowRect(ctx, s.x * c + 1, s.y * c + 1, c - 2, c - 2, color, i === 0 ? 16 : 8);
      ctx.restore();
    });
  }
};

/* ================= TETRIS ================= */

const T_SHAPES = {
  I: { color: COLORS.cyan,   cells: [[0,1],[1,1],[2,1],[3,1]], size: 4 },
  O: { color: COLORS.yellow, cells: [[1,0],[2,0],[1,1],[2,1]], size: 4 },
  T: { color: COLORS.purple, cells: [[1,0],[0,1],[1,1],[2,1]], size: 3 },
  S: { color: COLORS.green,  cells: [[1,0],[2,0],[0,1],[1,1]], size: 3 },
  Z: { color: COLORS.pink,   cells: [[0,0],[1,0],[1,1],[2,1]], size: 3 },
  J: { color: '#4d7cff',     cells: [[0,0],[0,1],[1,1],[2,1]], size: 3 },
  L: { color: '#ff9f1c',     cells: [[2,0],[0,1],[1,1],[2,1]], size: 3 }
};

window.Games.tetris = {
  title: 'TETRIS',
  hint: '← → di chuyển · ↑ xoay · ↓ rơi nhanh · SPACE thả rơi',

  init(env) {
    this.env = env;
    this.cols = 10;
    this.rows = 20;
    this.cell = 22;
    this.ox = (env.W - this.cols * this.cell) / 2 - 60; // dịch trái chừa chỗ panel
    this.oy = (env.H - this.rows * this.cell) / 2;
    this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.acc = 0;
    this.bag = [];
    this.next = this.pickPiece();
    this.newPiece();
    env.setScore(0);
  },

  pickPiece() {
    if (!this.bag.length) this.bag = Object.keys(T_SHAPES).sort(() => Math.random() - 0.5);
    const key = this.bag.pop();
    return { key, ...structuredClone(T_SHAPES[key]) };
  },

  newPiece() {
    this.piece = this.next;
    this.next = this.pickPiece();
    this.px = 3;
    this.py = -1;
    if (this.collides(this.px, this.py, this.piece.cells)) {
      this.env.sfx.over();
      this.env.shake.hit(12);
      this.env.gameOver();
    }
  },

  collides(px, py, cells) {
    return cells.some(([x, y]) => {
      const gx = px + x, gy = py + y;
      if (gx < 0 || gx >= this.cols || gy >= this.rows) return true;
      return gy >= 0 && this.grid[gy][gx];
    });
  },

  rotated() {
    const s = this.piece.size;
    return this.piece.cells.map(([x, y]) => [s - 1 - y, x]);
  },

  input(dir) {
    if (dir === 'left' && !this.collides(this.px - 1, this.py, this.piece.cells)) { this.px--; this.env.sfx.move(); }
    if (dir === 'right' && !this.collides(this.px + 1, this.py, this.piece.cells)) { this.px++; this.env.sfx.move(); }
    if (dir === 'down' && !this.collides(this.px, this.py + 1, this.piece.cells)) { this.py++; this.acc = 0; }
    if (dir === 'up') {
      const r = this.rotated();
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!this.collides(this.px + kick, this.py, r)) {
          this.px += kick;
          this.piece.cells = r;
          this.env.sfx.move();
          break;
        }
      }
    }
    if (dir === 'action') { // hard drop
      while (!this.collides(this.px, this.py + 1, this.piece.cells)) this.py++;
      this.lock();
    }
  },

  lock() {
    this.env.sfx.drop();
    this.env.shake.hit(4);
    for (const [x, y] of this.piece.cells) {
      if (this.py + y >= 0) this.grid[this.py + y][this.px + x] = this.piece.color;
    }
    // xóa hàng đầy
    let cleared = 0;
    for (let y = this.rows - 1; y >= 0; y--) {
      if (this.grid[y].every(Boolean)) {
        for (let x = 0; x < this.cols; x++) {
          this.env.fx.burst(this.ox + x * this.cell + 11, this.oy + y * this.cell + 11, this.grid[y][x], 6, 3.4);
        }
        this.grid.splice(y, 1);
        this.grid.unshift(Array(this.cols).fill(null));
        cleared++;
        y++;
      }
    }
    if (cleared) {
      this.env.sfx.line();
      this.env.shake.hit(6 + cleared * 2);
      this.lines += cleared;
      this.score += [0, 100, 300, 500, 800][cleared] * this.level;
      this.level = 1 + Math.floor(this.lines / 10);
      this.env.setScore(this.score);
    }
    this.newPiece();
  },

  update(dt) {
    this.acc += dt;
    const fall = Math.max(90, 620 - (this.level - 1) * 60);
    if (this.acc < fall) return;
    this.acc = 0;
    if (!this.collides(this.px, this.py + 1, this.piece.cells)) this.py++;
    else this.lock();
  },

  drawCell(gx, gy, color, ghost = false) {
    const { ctx } = this.env, c = this.cell;
    const x = this.ox + gx * c, y = this.oy + gy * c;
    if (ghost) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.strokeRect(x + 2, y + 2, c - 4, c - 4);
      ctx.globalAlpha = 1;
    } else {
      glowRect(ctx, x + 1, y + 1, c - 2, c - 2, color, 8);
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.fillRect(x + 3, y + 3, c - 6, 3);
    }
  },

  draw() {
    const { ctx } = this.env, c = this.cell;

    // khung sân
    ctx.strokeStyle = COLORS.purple;
    ctx.save();
    ctx.shadowColor = COLORS.purple;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    ctx.strokeRect(this.ox - 3, this.oy - 3, this.cols * c + 6, this.rows * c + 6);
    ctx.restore();

    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++)
        if (this.grid[y][x]) this.drawCell(x, y, this.grid[y][x]);

    // bóng ma (vị trí rơi)
    let gy = this.py;
    while (!this.collides(this.px, gy + 1, this.piece.cells)) gy++;
    for (const [x, y] of this.piece.cells)
      if (gy + y >= 0) this.drawCell(this.px + x, gy + y, this.piece.color, true);

    for (const [x, y] of this.piece.cells)
      if (this.py + y >= 0) this.drawCell(this.px + x, this.py + y, this.piece.color);

    // panel NEXT + level
    const panelX = this.ox + this.cols * c + 30;
    ctx.fillStyle = COLORS.cyan;
    ctx.font = '16px "Press Start 2P", monospace';
    ctx.fillText('NEXT', panelX, this.oy + 20);
    for (const [x, y] of this.next.cells) {
      glowRect(ctx, panelX + x * 18, this.oy + 40 + y * 18, 16, 16, this.next.color, 6);
    }
    ctx.fillStyle = COLORS.green;
    ctx.fillText('LV.' + this.level, panelX, this.oy + 150);
    ctx.fillStyle = COLORS.white;
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillText(this.lines + ' lines', panelX, this.oy + 180);
  }
};

/* ================= BREAKOUT ================= */

window.Games.breakout = {
  title: 'BREAKOUT',
  hint: '← → di chuyển vợt · SPACE tạm dừng',

  init(env) {
    this.env = env;
    this.paddle = { w: 96, h: 12, x: env.W / 2 - 48, y: env.H - 34, speed: 7.2 };
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.buildBricks();
    this.resetBall();
    env.setScore(0);
  },

  buildBricks() {
    const cols = 10, rows = 5, gap = 6;
    const bw = (this.env.W - 40 - gap * (cols - 1)) / cols;
    const palette = [COLORS.pink, COLORS.purple, COLORS.cyan, COLORS.green, COLORS.yellow];
    this.bricks = [];
    for (let r = 0; r < rows; r++)
      for (let ccc = 0; ccc < cols; ccc++)
        this.bricks.push({
          x: 20 + ccc * (bw + gap),
          y: 50 + r * 26,
          w: bw, h: 18,
          color: palette[r],
          pts: (rows - r) * 10
        });
  },

  resetBall() {
    const sp = 4.6 + (this.level - 1) * 0.5;
    const a = (-Math.PI / 2) + (Math.random() - 0.5) * 0.8;
    this.ball = { x: this.env.W / 2, y: this.env.H - 60, r: 7, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp };
    this.trail = [];
  },

  input() {},

  update() {
    const { keys, W, H } = this.env;
    if (keys.left)  this.paddle.x = Math.max(0, this.paddle.x - this.paddle.speed);
    if (keys.right) this.paddle.x = Math.min(W - this.paddle.w, this.paddle.x + this.paddle.speed);

    const b = this.ball;
    b.x += b.vx;
    b.y += b.vy;
    this.trail.push({ x: b.x, y: b.y });
    if (this.trail.length > 10) this.trail.shift();

    if (b.x < b.r || b.x > W - b.r) { b.vx *= -1; b.x = Math.max(b.r, Math.min(W - b.r, b.x)); this.env.sfx.bounce(); }
    if (b.y < b.r) { b.vy *= -1; b.y = b.r; this.env.sfx.bounce(); }

    // chạm vợt — góc bật phụ thuộc điểm chạm
    const p = this.paddle;
    if (b.vy > 0 && b.y + b.r >= p.y && b.y - b.r <= p.y + p.h && b.x >= p.x - b.r && b.x <= p.x + p.w + b.r) {
      const hit = (b.x - (p.x + p.w / 2)) / (p.w / 2);
      const sp = Math.hypot(b.vx, b.vy);
      const ang = -Math.PI / 2 + hit * 1.05;
      b.vx = Math.cos(ang) * sp;
      b.vy = Math.sin(ang) * sp;
      b.y = p.y - b.r;
      this.env.sfx.bounce();
      this.env.fx.burst(b.x, p.y, COLORS.cyan, 6, 2);
    }

    // chạm gạch
    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const br = this.bricks[i];
      if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
        const dx = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
        const dy = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
        if (dx < dy) b.vx *= -1; else b.vy *= -1;
        this.env.fx.burst(br.x + br.w / 2, br.y + br.h / 2, br.color, 14, 3);
        this.env.shake.hit(3);
        this.env.sfx.brick();
        this.score += br.pts;
        this.env.setScore(this.score);
        this.bricks.splice(i, 1);
        break;
      }
    }

    // phá hết -> màn mới nhanh hơn
    if (!this.bricks.length) {
      this.level++;
      this.env.sfx.line();
      this.buildBricks();
      this.resetBall();
    }

    // rơi xuống đáy
    if (b.y > H + 20) {
      this.lives--;
      this.env.sfx.boom();
      this.env.shake.hit(10);
      if (this.lives <= 0) { this.env.gameOver(); return; }
      this.resetBall();
    }
  },

  draw() {
    const { ctx } = this.env;

    for (const br of this.bricks) {
      glowRect(ctx, br.x, br.y, br.w, br.h, br.color, 8);
      ctx.fillStyle = 'rgba(255,255,255,.28)';
      ctx.fillRect(br.x + 2, br.y + 2, br.w - 4, 4);
    }

    const p = this.paddle;
    glowRect(ctx, p.x, p.y, p.w, p.h, COLORS.cyan, 16);

    // vệt bóng
    this.trail.forEach((t, i) => {
      ctx.globalAlpha = i / this.trail.length * 0.4;
      ctx.fillStyle = COLORS.yellow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.ball.r * (i / this.trail.length), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.shadowColor = COLORS.yellow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.yellow;
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // mạng
    ctx.fillStyle = COLORS.pink;
    ctx.font = '14px "Press Start 2P", monospace';
    ctx.fillText('♥'.repeat(Math.max(0, this.lives)), 16, 30);
    ctx.fillStyle = COLORS.purple;
    ctx.fillText('LV.' + this.level, this.env.W - 90, 30);
  }
};

/* ================= PONG ================= */

window.Games.pong = {
  title: 'PONG',
  hint: '↑ ↓ di chuyển vợt · Thắng máy khi đạt 7 điểm · SPACE tạm dừng',

  init(env) {
    this.env = env;
    this.pw = 12; this.ph = 84;
    this.player = { y: env.H / 2 - 42, score: 0 };
    this.cpu = { y: env.H / 2 - 42, score: 0 };
    this.serve(Math.random() < 0.5 ? 1 : -1);
    env.setScore(0);
  },

  serve(dir) {
    const a = (Math.random() - 0.5) * 0.7;
    const sp = 5.4;
    this.ball = {
      x: this.env.W / 2, y: this.env.H / 2, r: 8,
      vx: Math.cos(a) * sp * dir, vy: Math.sin(a) * sp
    };
    this.trail = [];
  },

  input() {},

  update() {
    const { keys, W, H } = this.env;
    const sp = 6.4;
    if (keys.up)   this.player.y = Math.max(0, this.player.y - sp);
    if (keys.down) this.player.y = Math.min(H - this.ph, this.player.y + sp);

    // AI đuổi theo bóng, có trễ để chơi được
    const target = this.ball.y - this.ph / 2;
    const cpuSp = 4.4;
    if (this.cpu.y < target - 6) this.cpu.y = Math.min(this.cpu.y + cpuSp, H - this.ph);
    else if (this.cpu.y > target + 6) this.cpu.y = Math.max(this.cpu.y - cpuSp, 0);

    const b = this.ball;
    b.x += b.vx;
    b.y += b.vy;
    this.trail.push({ x: b.x, y: b.y });
    if (this.trail.length > 12) this.trail.shift();

    if (b.y < b.r || b.y > H - b.r) { b.vy *= -1; b.y = Math.max(b.r, Math.min(H - b.r, b.y)); this.env.sfx.bounce(); }

    const hitPaddle = (px, py) =>
      b.x + b.r > px && b.x - b.r < px + this.pw && b.y + b.r > py && b.y - b.r < py + this.ph;

    // vợt người (trái)
    if (b.vx < 0 && hitPaddle(24, this.player.y)) {
      const rel = (b.y - (this.player.y + this.ph / 2)) / (this.ph / 2);
      const spd = Math.min(11, Math.hypot(b.vx, b.vy) * 1.05);
      b.vx = Math.abs(Math.cos(rel * 0.9)) * spd;
      b.vy = Math.sin(rel * 0.9) * spd;
      b.x = 24 + this.pw + b.r;
      this.env.sfx.bounce();
      this.env.fx.burst(b.x, b.y, COLORS.cyan, 8, 2.5);
    }

    // vợt máy (phải)
    if (b.vx > 0 && hitPaddle(W - 24 - this.pw, this.cpu.y)) {
      const rel = (b.y - (this.cpu.y + this.ph / 2)) / (this.ph / 2);
      const spd = Math.min(11, Math.hypot(b.vx, b.vy) * 1.05);
      b.vx = -Math.abs(Math.cos(rel * 0.9)) * spd;
      b.vy = Math.sin(rel * 0.9) * spd;
      b.x = W - 24 - this.pw - b.r;
      this.env.sfx.bounce();
      this.env.fx.burst(b.x, b.y, COLORS.pink, 8, 2.5);
    }

    // ghi điểm
    if (b.x < -20) {
      this.cpu.score++;
      this.env.sfx.boom();
      this.env.shake.hit(8);
      if (this.cpu.score >= 7) { this.env.gameOver('MÁY THẮNG!'); return; }
      this.serve(1);
    }
    if (b.x > W + 20) {
      this.player.score++;
      this.env.setScore(this.player.score);
      this.env.sfx.score();
      this.env.fx.burst(W - 30, b.y, COLORS.yellow, 20, 4);
      if (this.player.score >= 7) { this.env.gameOver('BẠN THẮNG! 🏆'); return; }
      this.serve(-1);
    }
  },

  draw() {
    const { ctx, W, H } = this.env;

    // vạch giữa
    ctx.strokeStyle = 'rgba(157,78,221,.5)';
    ctx.setLineDash([10, 12]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    // tỉ số lớn
    ctx.fillStyle = 'rgba(232,230,255,.25)';
    ctx.font = '52px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(this.player.score, W / 2 - 90, 70);
    ctx.fillText(this.cpu.score, W / 2 + 90, 70);
    ctx.textAlign = 'left';

    glowRect(ctx, 24, this.player.y, this.pw, this.ph, COLORS.cyan, 16);
    glowRect(ctx, W - 24 - this.pw, this.cpu.y, this.pw, this.ph, COLORS.pink, 16);

    this.trail.forEach((t, i) => {
      ctx.globalAlpha = i / this.trail.length * 0.35;
      ctx.fillStyle = COLORS.white;
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.ball.r * (i / this.trail.length), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.shadowColor = COLORS.white;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.white;
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};
