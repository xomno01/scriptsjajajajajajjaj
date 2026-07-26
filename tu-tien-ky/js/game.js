/* game.js — trạng thái, vòng lặp, lưu/tải, hành động của người chơi */

const SAVE_KEY = 'tu-tien-ky-save';
const OFFLINE_CAP = 8 * 3600;      // tối đa 8 giờ
const OFFLINE_RATE = 0.5;          // hiệu suất tu luyện ngoại tuyến

const Game = {
  state: null,

  newState() {
    return {
      qi: 0,
      linhThach: 0,
      realm: 0,
      tier: 0,
      linhCan: this.rollLinhCan(0),
      congPhap: {},              // id -> true
      phapBao: {},               // id -> level
      buffs: [],                 // {mult, until}
      breakBonus: 0,             // từ Phá Cảnh Đan
      daoVan: 0,
      luanHoi: 0,
      fights: {},                // dungeonId -> timestamp sẵn sàng
      lastSeen: Date.now(),
      won: false
    };
  },

  rollLinhCan(luck) {
    // luck (số lần luân hồi) dồn trọng số về linh căn hiếm
    const pool = LINH_CAN.map((lc, i) => ({ i, w: lc.weight * (1 + luck * i * 0.6) }));
    const total = pool.reduce((s, p) => s + p.w, 0);
    let r = Math.random() * total;
    for (const p of pool) { r -= p.w; if (r <= 0) return p.i; }
    return 0;
  },

  /* ----- các đại lượng dẫn xuất ----- */

  reqFor(realm, tier) {
    return Math.floor(REALMS[realm].baseReq * Math.pow(TIER_GROWTH, tier));
  },

  get req() { return this.reqFor(this.state.realm, this.state.tier); },

  get qiRate() {
    const s = this.state;
    let m = LINH_CAN[s.linhCan].mult;
    m *= Math.pow(REALM_RATE_MULT, s.realm);
    for (const cp of CONG_PHAP) if (s.congPhap[cp.id]) m *= cp.mult;
    for (const pb of PHAP_BAO) m *= 1 + pb.inc * (s.phapBao[pb.id] || 0);
    m *= 1 + 0.2 * s.daoVan;
    const now = Date.now();
    for (const b of s.buffs) if (b.until > now) m *= b.mult;
    return m;
  },

  get power() {
    const s = this.state;
    const pbLevels = PHAP_BAO.reduce((t, pb) => t + (s.phapBao[pb.id] || 0), 0);
    return Math.floor(
      5 +
      s.realm * s.realm * 20 +
      s.tier * (s.realm + 1) * 5 +
      pbLevels * 8 +
      s.daoVan * 15
    );
  },

  get realmLabel() {
    const s = this.state;
    const r = REALMS[s.realm];
    return r.tiers === 1 ? r.name : `${r.name} · Tầng ${s.tier + 1}`;
  },

  get isLastTier() { return this.state.tier === REALMS[this.state.realm].tiers - 1; },

  get atMaxRealm() { return this.state.realm === REALMS.length - 1; },

  // đại đột phá (sang cảnh giới mới) có tỉ lệ; tiểu đột phá luôn thành công
  get breakChance() {
    if (!this.isLastTier) return 1;
    return Math.min(1, Math.max(0.5, 0.9 - this.state.realm * 0.04) + this.state.breakBonus);
  },

  /* ----- hành động ----- */

  tap() {
    const gain = Math.max(1, this.qiRate * 0.6);
    this.state.qi += gain;
    return gain;
  },

  tryBreak() {
    const s = this.state;
    if (this.atMaxRealm || s.qi < this.req) return null;

    if (!this.isLastTier) {
      s.qi -= this.req;
      s.tier++;
      const reward = 10 * (s.realm + 1);
      s.linhThach += reward;
      return { ok: true, major: false, reward };
    }

    // đại đột phá
    const chance = this.breakChance;
    s.breakBonus = 0;
    if (Math.random() > chance) {
      s.qi = Math.floor(s.qi * 0.7); // thất bại: tổn thương đạo cơ, mất 30% tu vi
      return { ok: false, major: true };
    }
    s.qi -= this.req;
    s.realm++;
    s.tier = 0;
    const reward = 50 * Math.pow(3, s.realm - 1);
    s.linhThach += Math.floor(reward);
    if (this.atMaxRealm) s.won = true;
    return { ok: true, major: true, reward: Math.floor(reward), newRealm: REALMS[s.realm].name };
  },

  buyCongPhap(id) {
    const cp = CONG_PHAP.find(c => c.id === id);
    const s = this.state;
    if (!cp || s.congPhap[id] || s.linhThach < cp.cost) return false;
    s.linhThach -= cp.cost;
    s.congPhap[id] = true;
    return true;
  },

  phapBaoCost(id) {
    const pb = PHAP_BAO.find(p => p.id === id);
    const lv = this.state.phapBao[id] || 0;
    return Math.floor(pb.base * Math.pow(1.7, lv));
  },

  buyPhapBao(id) {
    const cost = this.phapBaoCost(id);
    const s = this.state;
    if (s.linhThach < cost) return false;
    s.linhThach -= cost;
    s.phapBao[id] = (s.phapBao[id] || 0) + 1;
    return true;
  },

  buyDan(id) {
    const d = DAN_DUOC.find(x => x.id === id);
    const s = this.state;
    if (!d || s.linhThach < d.cost) return false;
    if (d.effect.type === 'break' && s.breakBonus > 0) return false; // đã có sẵn
    s.linhThach -= d.cost;
    if (d.effect.type === 'qi') {
      s.buffs.push({ name: d.name, mult: d.effect.mult, until: Date.now() + d.effect.dur * 1000 });
    } else if (d.effect.type === 'break') {
      s.breakBonus = d.effect.bonus;
    }
    return true;
  },

  fightChance(dungeon) {
    return Math.min(0.95, Math.max(0.05, (this.power / dungeon.pow) * 0.75));
  },

  fightReady(id) {
    return Date.now() >= (this.state.fights[id] || 0);
  },

  fight(id) {
    const d = BI_CANH.find(x => x.id === id);
    if (!d || !this.fightReady(id)) return null;
    this.state.fights[id] = Date.now() + FIGHT_COOLDOWN * 1000;
    const win = Math.random() < this.fightChance(d);
    const reward = win ? d.reward : Math.floor(d.reward * 0.1);
    this.state.linhThach += reward;
    return { win, reward, dungeon: d };
  },

  get canLuanHoi() { return this.state.realm >= 5; }, // từ Hóa Thần

  get luanHoiGain() {
    const s = this.state;
    if (!this.canLuanHoi) return 0;
    return Math.floor(Math.pow(s.realm - 4, 2) * 3 + s.tier / 2);
  },

  luanHoi() {
    if (!this.canLuanHoi) return false;
    const gain = this.luanHoiGain;
    const keep = {
      daoVan: this.state.daoVan + gain,
      luanHoi: this.state.luanHoi + 1
    };
    this.state = this.newState();
    this.state.daoVan = keep.daoVan;
    this.state.luanHoi = keep.luanHoi;
    this.state.linhCan = this.rollLinhCan(keep.luanHoi);
    this.save();
    return gain;
  },

  /* ----- vòng lặp & lưu ----- */

  tick(dt) {
    const s = this.state;
    s.qi += this.qiRate * dt;
    const now = Date.now();
    s.buffs = s.buffs.filter(b => b.until > now);
  },

  computeOffline() {
    const s = this.state;
    const dt = Math.min(OFFLINE_CAP, (Date.now() - s.lastSeen) / 1000);
    if (dt < 60) return null;
    const gain = this.qiRate * dt * OFFLINE_RATE;
    s.qi += gain;
    return { seconds: dt, gain };
  },

  save() {
    this.state.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch {}
  },

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        this.state = Object.assign(this.newState(), JSON.parse(raw));
        return true;
      }
    } catch {}
    this.state = this.newState();
    return false;
  },

  exportSave() {
    this.save();
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.state))));
  },

  importSave(code) {
    try {
      const obj = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (typeof obj.qi !== 'number' || typeof obj.realm !== 'number') return false;
      this.state = Object.assign(this.newState(), obj);
      this.save();
      return true;
    } catch { return false; }
  },

  hardReset() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    this.state = this.newState();
  }
};

/* ----- định dạng số kiểu Việt ----- */

function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return Math.floor(n).toString();
  const units = ['K', 'Tr', 'Tỷ', 'K.Tỷ', 'Tr.Tỷ', 'Tỷ.Tỷ'];
  let u = -1;
  while (n >= 1000 && u < units.length - 1) { n /= 1000; u++; }
  return (n >= 100 ? Math.floor(n) : n.toFixed(1).replace('.0', '')) + units[u];
}

function fmtTime(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h}g ${m}p`;
  if (m) return `${m}p ${s}s`;
  return `${s}s`;
}
