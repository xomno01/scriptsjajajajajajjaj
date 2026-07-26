/* fx.js — nền sao bay + hệ thống hạt (particle) dùng chung cho các game */

(function () {
  const canvas = document.getElementById('starfield');
  const ctx = canvas.getContext('2d');
  let stars = [];

  function resize() {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const count = Math.min(220, Math.floor(innerWidth * innerHeight / 6000));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      z: Math.random() * 1 + 0.2,          // độ sâu -> tốc độ + kích thước
      tw: Math.random() * Math.PI * 2      // pha nhấp nháy
    }));
  }

  addEventListener('resize', resize);
  resize();

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function frame(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      if (!reduced) {
        s.y += s.z * 0.35;
        if (s.y > canvas.height) { s.y = 0; s.x = Math.random() * canvas.width; }
      }
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(t / 900 + s.tw));
      ctx.fillStyle = `rgba(232,230,255,${alpha * s.z})`;
      const r = s.z * 1.6;
      ctx.fillRect(s.x, s.y, r, r);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* Hạt nổ dùng trong game — vẽ lên canvas của game */
window.ParticleFX = class {
  constructor() { this.parts = []; }

  burst(x, y, color, n = 14, speed = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random()) * speed;
      this.parts.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 1,
        decay: 0.02 + Math.random() * 0.03,
        size: 2 + Math.random() * 3,
        color
      });
    }
  }

  update() {
    this.parts = this.parts.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.life -= p.decay;
      return p.life > 0;
    });
  }

  draw(ctx) {
    for (const p of this.parts) {
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  clear() { this.parts = []; }
};

/* Rung màn hình nhẹ khi va chạm */
window.ScreenShake = class {
  constructor() { this.power = 0; }
  hit(p = 6) { this.power = Math.max(this.power, p); }
  apply(ctx) {
    if (this.power <= 0.3) { this.power = 0; return; }
    ctx.translate((Math.random() - 0.5) * this.power, (Math.random() - 0.5) * this.power);
    this.power *= 0.85;
  }
};
