/* ui.js — hiển thị, hiệu ứng, điều khiển */

(function () {
  const $ = s => document.querySelector(s);

  /* ============ Bầu trời: sao + mây trôi ============ */

  const sky = $('#skyCanvas'), sctx = sky.getContext('2d');
  let stars = [], clouds = [];

  function resizeSky() {
    sky.width = innerWidth; sky.height = innerHeight;
    stars = Array.from({ length: 130 }, () => ({
      x: Math.random() * sky.width,
      y: Math.random() * sky.height * 0.7,
      r: Math.random() * 1.4 + 0.3,
      tw: Math.random() * Math.PI * 2
    }));
    clouds = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random() * sky.width,
      y: sky.height * (0.15 + i * 0.12),
      w: 180 + Math.random() * 220,
      v: 0.08 + Math.random() * 0.12
    }));
  }
  addEventListener('resize', resizeSky);
  resizeSky();

  function drawSky(t) {
    sctx.clearRect(0, 0, sky.width, sky.height);
    for (const st of stars) {
      sctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t / 1300 + st.tw));
      sctx.fillStyle = '#ece6d4';
      sctx.beginPath(); sctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); sctx.fill();
    }
    sctx.globalAlpha = 1;
    // trăng
    const mx = sky.width * 0.8, my = sky.height * 0.14;
    const grad = sctx.createRadialGradient(mx, my, 8, mx, my, 70);
    grad.addColorStop(0, 'rgba(236,230,212,.95)');
    grad.addColorStop(0.25, 'rgba(236,230,212,.25)');
    grad.addColorStop(1, 'rgba(236,230,212,0)');
    sctx.fillStyle = grad;
    sctx.beginPath(); sctx.arc(mx, my, 70, 0, Math.PI * 2); sctx.fill();
    // mây mực
    for (const c of clouds) {
      c.x += c.v; if (c.x - c.w > sky.width) c.x = -c.w;
      const g = sctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.w / 2);
      g.addColorStop(0, 'rgba(30,42,66,.5)');
      g.addColorStop(1, 'rgba(30,42,66,0)');
      sctx.fillStyle = g;
      sctx.beginPath(); sctx.ellipse(c.x, c.y, c.w / 2, c.w / 7, 0, 0, Math.PI * 2); sctx.fill();
    }
  }

  /* ============ Đạo châu: vòng chú văn + linh khí bay lên ============ */

  const orb = $('#orbCanvas'), octx = orb.getContext('2d');
  const RUNES = '乾坤震巽坎離艮兌';
  let motes = [];

  function drawOrb(t) {
    const W = orb.width, H = orb.height, cx = W / 2, cy = H / 2;
    octx.clearRect(0, 0, W, H);

    // hai vòng chú văn quay ngược chiều
    [[0.46, 1, 0.00006], [0.40, -1, 0.00009]].forEach(([rr, dir, sp], ring) => {
      const R = W * rr;
      octx.save();
      octx.translate(cx, cy);
      octx.rotate(dir * t * sp * Math.PI * 2);
      octx.fillStyle = ring ? 'rgba(95,224,168,.55)' : 'rgba(230,193,92,.55)';
      octx.font = `${ring ? 14 : 17}px serif`;
      octx.textAlign = 'center';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        octx.save();
        octx.translate(Math.cos(a) * R, Math.sin(a) * R);
        octx.rotate(a + Math.PI / 2);
        octx.fillText(RUNES[i], 0, 0);
        octx.restore();
      }
      octx.restore();
    });

    // linh khí bay vào tâm
    if (Math.random() < 0.35) {
      const a = Math.random() * Math.PI * 2;
      motes.push({ a, d: W * 0.52, sp: 0.6 + Math.random() * 0.9, s: 1 + Math.random() * 2 });
    }
    motes = motes.filter(m => m.d > W * 0.14);
    for (const m of motes) {
      m.d -= m.sp;
      const x = cx + Math.cos(m.a) * m.d, y = cy + Math.sin(m.a) * m.d;
      octx.globalAlpha = Math.min(1, (W * 0.52 - m.d) / 40);
      octx.fillStyle = '#5fe0a8';
      octx.shadowColor = '#5fe0a8';
      octx.shadowBlur = 6;
      octx.beginPath(); octx.arc(x, y, m.s, 0, Math.PI * 2); octx.fill();
      octx.shadowBlur = 0;
    }
    octx.globalAlpha = 1;
  }

  /* ============ FX toàn màn: pháo linh khí + thiên lôi ============ */

  const fxc = $('#fxCanvas'), fctx = fxc.getContext('2d');
  let fxParts = [], bolts = [];

  function resizeFx() { fxc.width = innerWidth; fxc.height = innerHeight; }
  addEventListener('resize', resizeFx);
  resizeFx();

  function burstAt(x, y, color, n = 40) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
      fxParts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 1, color, s: 2 + Math.random() * 3 });
    }
  }

  function lightning() {
    const x = innerWidth * (0.3 + Math.random() * 0.4);
    const pts = [[x, 0]];
    let cx = x, cy = 0;
    while (cy < innerHeight * 0.6) {
      cx += (Math.random() - 0.5) * 70;
      cy += 30 + Math.random() * 40;
      pts.push([cx, cy]);
    }
    bolts.push({ pts, life: 1 });
  }

  function drawFx() {
    fctx.clearRect(0, 0, fxc.width, fxc.height);
    fxParts = fxParts.filter(p => p.life > 0);
    for (const p of fxParts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life -= 0.02;
      fctx.globalAlpha = Math.max(0, p.life);
      fctx.fillStyle = p.color;
      fctx.fillRect(p.x, p.y, p.s, p.s);
    }
    bolts = bolts.filter(b => b.life > 0);
    for (const b of bolts) {
      b.life -= 0.06;
      fctx.globalAlpha = Math.max(0, b.life);
      fctx.strokeStyle = '#cfe4ff';
      fctx.lineWidth = 2.5;
      fctx.shadowColor = '#8ab4ff';
      fctx.shadowBlur = 18;
      fctx.beginPath();
      b.pts.forEach(([px, py], i) => i ? fctx.lineTo(px, py) : fctx.moveTo(px, py));
      fctx.stroke();
      fctx.shadowBlur = 0;
    }
    fctx.globalAlpha = 1;
  }

  function flash() {
    const el = $('#flash');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  function shake() {
    document.body.classList.remove('shake');
    void document.body.offsetWidth;
    document.body.classList.add('shake');
  }

  /* ============ Toast & Modal ============ */

  function toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function openModal(title, bodyHtml, actions) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = bodyHtml;
    const box = $('#modalActions');
    box.innerHTML = '';
    for (const a of actions) {
      const b = document.createElement('button');
      b.textContent = a.label;
      if (a.cls) b.className = a.cls;
      b.addEventListener('click', () => { closeModal(); a.fn && a.fn(); });
      box.appendChild(b);
    }
    $('#modal').classList.remove('hidden');
  }

  function closeModal() { $('#modal').classList.add('hidden'); }

  /* ============ Render ============ */

  function renderTop() {
    $('#resLinhThach').textContent = fmt(Game.state.linhThach);
    $('#resDaoVan').textContent = fmt(Game.state.daoVan);
  }

  function renderMain() {
    const s = Game.state;
    $('#realmName').textContent = Game.realmLabel;
    $('#linhCanName').textContent = LINH_CAN[s.linhCan].name + ` (×${LINH_CAN[s.linhCan].mult})`;
    $('#qiRate').textContent = fmt(Game.qiRate);
    $('#qiNow').textContent = fmt(s.qi);
    $('#qiReq').textContent = Game.atMaxRealm ? '—' : fmt(Game.req);
    $('#statPow').textContent = fmt(Game.power);
    $('#statLH').textContent = s.luanHoi;

    const pct = Game.atMaxRealm ? 100 : Math.min(100, s.qi / Game.req * 100);
    $('#qiBar').style.width = pct + '%';

    const now = Date.now();
    $('#buffBadges').innerHTML = s.buffs
      .map(b => `<span class="buff-badge">×${b.mult} · ${fmtTime((b.until - now) / 1000)}</span>`)
      .join('') + (s.breakBonus ? `<span class="buff-badge">Phá Cảnh +${Math.round(s.breakBonus * 100)}%</span>` : '');

    const btn = $('#btnBreak');
    if (Game.atMaxRealm) {
      btn.disabled = true;
      $('#btnBreakText').textContent = 'Đã phi thăng thành tiên';
      $('#btnBreakSub').textContent = '';
    } else {
      btn.disabled = s.qi < Game.req;
      const major = Game.isLastTier;
      $('#btnBreakText').textContent = major ? `⚡ Đại đột phá → ${REALMS[s.realm + 1].name}` : 'Đột phá tầng kế';
      $('#btnBreakSub').textContent = major
        ? `Tỉ lệ thành công ${Math.round(Game.breakChance * 100)}% — thất bại mất 30% tu vi`
        : `Tiêu hao ${fmt(Game.req)} tu vi`;
    }

    const lh = $('#btnLuanHoi');
    if (Game.canLuanHoi) {
      lh.classList.remove('hidden');
      $('#lhPreview').textContent = `Nhận ${Game.luanHoiGain} đạo vận (+${Game.luanHoiGain * 20}% tốc độ vĩnh viễn), tu lại từ đầu`;
    } else lh.classList.add('hidden');
  }

  function renderShop() {
    const s = Game.state;
    $('#listCongPhap').innerHTML = CONG_PHAP.map(cp => `
      <div class="shop-item">
        <div class="info"><h4>${cp.name}</h4><p>${cp.desc}</p></div>
        ${s.congPhap[cp.id]
          ? '<span class="owned">Đã lĩnh ngộ</span>'
          : `<button class="buy-btn" data-buy="cp" data-id="${cp.id}" ${s.linhThach < cp.cost ? 'disabled' : ''}>◆ ${fmt(cp.cost)}</button>`}
      </div>`).join('');

    $('#listPhapBao').innerHTML = PHAP_BAO.map(pb => {
      const lv = s.phapBao[pb.id] || 0;
      const cost = Game.phapBaoCost(pb.id);
      return `
      <div class="shop-item">
        <div class="info"><h4>${pb.name} <span class="lv">Cấp ${lv}</span></h4><p>${pb.desc}</p></div>
        <button class="buy-btn" data-buy="pb" data-id="${pb.id}" ${s.linhThach < cost ? 'disabled' : ''}>◆ ${fmt(cost)}</button>
      </div>`;
    }).join('');

    $('#listDanDuoc').innerHTML = DAN_DUOC.map(d => `
      <div class="shop-item">
        <div class="info"><h4>${d.name}</h4><p>${d.desc}</p></div>
        <button class="buy-btn" data-buy="dan" data-id="${d.id}" ${s.linhThach < d.cost ? 'disabled' : ''}>◆ ${fmt(d.cost)}</button>
      </div>`).join('');
  }

  function renderBiCanh() {
    $('#listBiCanh').innerHTML = BI_CANH.map(d => {
      const ch = Game.fightChance(d);
      const cls = ch >= 0.7 ? 'chance-hi' : ch >= 0.35 ? 'chance-mid' : 'chance-lo';
      const ready = Game.fightReady(d.id);
      const cd = ready ? '' : fmtTime((Game.state.fights[d.id] - Date.now()) / 1000);
      return `
      <div class="dungeon">
        <span class="mob-icon">${d.icon}</span>
        <div class="info">
          <h4>${d.name}</h4>
          <p>${d.mob} · Chiến lực ${fmt(d.pow)} · Thưởng ◆ ${fmt(d.reward)}</p>
          <p class="win-chance ${cls}">Cơ hội thắng: ${Math.round(ch * 100)}%</p>
        </div>
        <button class="fight-btn" data-fight="${d.id}" ${ready ? '' : 'disabled'}>${ready ? 'Khiêu chiến' : cd}</button>
      </div>`;
    }).join('');
  }

  function renderRank() {
    const mine = { name: 'Đạo hữu (Bạn)', title: 'Vô danh tiểu tốt', pow: Game.power, me: true };
    const rows = [...NPCS, mine].sort((a, b) => b.pow - a.pow);
    $('#rankList').innerHTML = rows.map((r, i) => `
      <div class="rank-row ${r.me ? 'me' : ''}">
        <span class="pos">${i + 1}</span>
        <span class="rname">${r.name}<br><span class="rrealm">${r.title}</span></span>
        <span class="rpow">${fmt(r.pow)}</span>
      </div>`).join('');
  }

  function renderActiveTab() {
    const active = document.querySelector('.tab.active').id;
    if (active === 'tab-tu') renderMain();
    else if (active === 'tab-shop') renderShop();
    else if (active === 'tab-bicanh') renderBiCanh();
    else renderRank();
  }

  /* ============ Sự kiện ============ */

  // chuyển tab
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === btn.dataset.tab));
      renderActiveTab();
    });
  });

  // đả tọa
  const orbBtn = $('#orbBtn');
  orbBtn.addEventListener('pointerdown', e => {
    const gain = Game.tap();
    const f = document.createElement('span');
    f.className = 'floater';
    const rect = $('.orb-wrap').getBoundingClientRect();
    f.style.left = (e.clientX - rect.left - 10 + (Math.random() - 0.5) * 30) + 'px';
    f.style.top = (e.clientY - rect.top - 16) + 'px';
    f.textContent = '+' + fmt(gain);
    $('#floaters').appendChild(f);
    setTimeout(() => f.remove(), 1000);
    renderMain();
  });

  // đột phá
  $('#btnBreak').addEventListener('click', () => {
    const r = Game.tryBreak();
    if (!r) return;
    if (r.ok && r.major) {
      flash();
      lightning(); lightning();
      burstAt(innerWidth / 2, innerHeight / 2, '#e6c15c', 70);
      openModal('⚡ Đột phá thành công!',
        `<p class="big">Chúc mừng đạo hữu bước vào cảnh giới<br><b class="gold">${r.newRealm}</b></p>
         <p class="big jade">+◆ ${fmt(r.reward)} linh thạch</p>` +
        (Game.state.won ? '<p class="big gold">🎉 Đạo hữu đã PHI THĂNG THÀNH TIÊN — viên mãn con đường tu luyện!</p>' : ''),
        [{ label: 'Tiếp tục tu luyện' }]);
    } else if (r.ok) {
      burstAt(innerWidth / 2, innerHeight * 0.35, '#5fe0a8', 26);
      toast(`Đột phá ${Game.realmLabel} · +◆ ${r.reward}`, 'good');
    } else {
      shake();
      toast('Đại đột phá THẤT BẠI — tổn thương đạo cơ, mất 30% tu vi!', 'bad');
    }
    Game.save();
    renderTop(); renderMain();
  });

  // luân hồi
  $('#btnLuanHoi').addEventListener('click', () => {
    openModal('☸ Luân hồi chuyển sinh',
      `<p>Xả bỏ toàn bộ tu vi, linh thạch, công pháp, pháp bảo để nhận
       <b class="gold">${Game.luanHoiGain} đạo vận</b> (mỗi điểm +20% tốc độ tu luyện vĩnh viễn).</p>
       <p>Linh căn sẽ được đổi mới — càng luân hồi nhiều, cơ duyên nhận linh căn hiếm càng cao.</p>`,
      [
        { label: 'Luân hồi', cls: 'warn', fn: () => {
          const gain = Game.luanHoi();
          flash();
          toast(`Chuyển sinh thành công! +${gain} đạo vận · Linh căn mới: ${LINH_CAN[Game.state.linhCan].name}`, 'gold');
          renderTop(); renderActiveTab();
        }},
        { label: 'Để sau', cls: 'plain' }
      ]);
  });

  // cửa hàng (ủy quyền sự kiện)
  $('#tab-shop').addEventListener('click', e => {
    const btn = e.target.closest('[data-buy]');
    if (!btn) return;
    const { buy, id } = btn.dataset;
    let ok = false, name = '';
    if (buy === 'cp') { ok = Game.buyCongPhap(id); name = CONG_PHAP.find(c => c.id === id).name; }
    if (buy === 'pb') { ok = Game.buyPhapBao(id); name = PHAP_BAO.find(p => p.id === id).name; }
    if (buy === 'dan') { ok = Game.buyDan(id); name = DAN_DUOC.find(d => d.id === id).name; }
    if (ok) {
      toast(`Đã thu được ${name}!`, 'good');
      Game.save();
      renderTop(); renderShop();
    } else toast('Linh thạch không đủ hoặc đã sở hữu.', 'bad');
  });

  // bí cảnh
  $('#tab-bicanh').addEventListener('click', e => {
    const btn = e.target.closest('[data-fight]');
    if (!btn) return;
    const d = BI_CANH.find(x => x.id === btn.dataset.fight);
    const result = Game.fight(d.id);
    if (!result) return;
    Game.save();
    runBattle(d, result);
  });

  function runBattle(d, result) {
    openModal(`⚔ ${d.name}`, `<div class="battle-log" id="battleLog"></div>`, []);
    const log = $('#battleLog');
    const myPow = Game.power;
    const lines = [];
    const rounds = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < rounds; i++) {
      lines.push({ cls: 'me-hit', html: `Bạn thi triển pháp quyết, gây <b>${fmt(Math.floor(myPow * (0.6 + Math.random() * 0.8)))}</b> sát thương lên ${d.mob}!` });
      lines.push({ cls: 'mob-hit', html: `${d.mob} phản kích, gây <b>${fmt(Math.floor(d.pow * (0.5 + Math.random() * 0.7)))}</b> sát thương!` });
    }
    lines.push(result.win
      ? { cls: 'result', html: `🎉 <span class="jade">CHIẾN THẮNG!</span> Nhận ◆ ${fmt(result.reward)} linh thạch` }
      : { cls: 'result', html: `💀 <span class="red">THẤT BẠI...</span> Nhặt được ◆ ${fmt(result.reward)} linh thạch rơi vãi` });

    let i = 0;
    const timer = setInterval(() => {
      if (i >= lines.length) {
        clearInterval(timer);
        if (result.win) burstAt(innerWidth / 2, innerHeight / 2, '#5fe0a8', 40);
        else shake();
        $('#modalActions').innerHTML = '';
        const b = document.createElement('button');
        b.textContent = 'Rời bí cảnh';
        b.addEventListener('click', () => { closeModal(); renderTop(); renderBiCanh(); });
        $('#modalActions').appendChild(b);
        return;
      }
      const p = document.createElement('p');
      p.className = lines[i].cls;
      p.innerHTML = lines[i].html;
      log.appendChild(p);
      log.scrollTop = log.scrollHeight;
      i++;
    }, 380);
  }

  // cài đặt
  $('#btnSettings').addEventListener('click', () => {
    openModal('⚙ Cài đặt',
      `<p>Game tự lưu mỗi 10 giây vào trình duyệt. Dùng mã bên dưới để chuyển tiến trình sang máy khác.</p>
       <textarea id="saveArea" class="save-area" spellcheck="false">${Game.exportSave()}</textarea>`,
      [
        { label: 'Nhập mã save', fn: () => {
          const code = document.getElementById('saveArea')?.value || prompt('Dán mã save:') || '';
          if (Game.importSave(code)) { toast('Nhập save thành công!', 'good'); renderTop(); renderActiveTab(); }
          else toast('Mã save không hợp lệ.', 'bad');
        }},
        { label: 'Xóa hết & tu lại', cls: 'warn', fn: () => {
          openModal('⚠ Xác nhận', '<p>Toàn bộ tiến trình (kể cả đạo vận) sẽ bị xóa vĩnh viễn. Chắc chắn chứ?</p>', [
            { label: 'Xóa vĩnh viễn', cls: 'warn', fn: () => { Game.hardReset(); renderTop(); renderActiveTab(); toast('Đã bắt đầu lại từ Phàm Nhân.'); } },
            { label: 'Hủy', cls: 'plain' }
          ]);
        }},
        { label: 'Đóng', cls: 'plain' }
      ]);
    // chọn nhanh mã save khi bấm vào
    setTimeout(() => {
      const ta = document.getElementById('saveArea');
      ta && ta.addEventListener('focus', () => ta.select());
    }, 50);
  });

  /* ============ Khởi động ============ */

  const hadSave = Game.load();
  if (!hadSave) {
    openModal('🌸 Bước vào con đường tu tiên',
      `<p>Chào đạo hữu! Ngươi mang <b class="jade">${LINH_CAN[Game.state.linhCan].name}</b>.</p>
       <p>Chạm vào <b>đạo châu</b> để đả tọa hấp thu linh khí, tích lũy tu vi rồi <b class="gold">đột phá</b> cảnh giới.
       Linh thạch kiếm được dùng mua công pháp, pháp bảo trong <b>Tàng Bảo Các</b>, hoặc thử vận may nơi <b>Bí Cảnh</b>.</p>
       <p class="big gold">Con đường thành tiên bắt đầu từ hôm nay!</p>`,
      [{ label: 'Bắt đầu tu luyện' }]);
  } else {
    const off = Game.computeOffline();
    if (off) {
      openModal('🌙 Thu hoạch ngoại tuyến',
        `<p class="big">Trong lúc vắng mặt ${fmtTime(off.seconds)}, đạo hữu vẫn vận công không ngừng:</p>
         <p class="big jade">+${fmt(off.gain)} tu vi</p>`,
        [{ label: 'Tiếp tục tu luyện' }]);
    }
  }

  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    Game.tick((now - last) / 1000);
    last = now;
    renderTop();
    renderActiveTab();
  }, 250);

  setInterval(() => Game.save(), 10000);
  addEventListener('beforeunload', () => Game.save());

  function raf(t) {
    drawSky(t);
    drawOrb(t);
    drawFx();
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
})();
