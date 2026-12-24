// 숭숭 월드 - 필드/전투 씬
const { K: KS, MAP_W, REGIONS, MOBS, BOSSES, EXP, SKILLS, CHATTER } = window.DATA;
const ARX = MAP_W - 960;            // 보스 구역 시작 x
const JUMP_V = 600;
const FR = {
  slime: { fw: 44, fh: 40, oy: 38 }, bslime: { fw: 46, fh: 42, oy: 40 }, sslime: { fw: 48, fh: 44, oy: 42 }, hslime: { fw: 50, fh: 46, oy: 44 },
  soong: { fw: 72, fh: 64, oy: 62 }, bsoong: { fw: 72, fh: 64, oy: 62 }, psoong: { fw: 72, fh: 64, oy: 62 }, dsoong: { fw: 72, fh: 64, oy: 62 },
  wisp: { fw: 36, fh: 40, oy: 20 },
};
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const brect = (body, shrink) => { const s = shrink || 0; return { x: body.x + s, y: body.y + s, w: body.width - 2 * s, h: body.height - 2 * s }; };

class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'Game' }); }
  init(d) { this.regionKey = d.region || 'forest'; this.phase = d.phase || 'intro'; }

  create() {
    const R = this.R = REGIONS[this.regionKey];
    if (!G.state) G.newGame();
    const S = G.state; S.region = R.key; S.phase = this.phase;
    this.ui = this.scene.get('UI'); this.ui.setMode('game'); this.ui.attach(this); this.scene.bringToTop('UI');
    this.ui.setRegion(R.name + '  ' + R.lv, '');
    // 상태
    this.frozen = false; this.cut = false; this.dead = false; this.ulting = false;
    this.leaving = false; this.finale = false; this.climb = null; this.posing = false; this.wasGround = false; this.tutKills = 0; this.tutExpShown = false;
    this.arrowShown = false; this.supportEv = null; this.qT = 0; this.guardUntil = 0; this.bananaTalk = 0; this.spawnEv = null; this.lastMv = 0;
    this.mobs = []; this.shots = []; this.hazards = []; this.items = []; this.warns = []; this.bwaits = []; this.bubbles = [];
    this.cd = {}; this.ult = 0; this.combo = 0; this.comboT = 0; this.dir = 1; this.moveT = 0; this.lastHurt = 0; this.invulnUntil = 0;
    this.huntOn = false; this.bossActive = false; this.boss = null; this.portal = null; this.tutStep = 0; this.chatT = this.time.now + 20000;
    this.hp = G.maxHp(S.level);
    if (S.level >= 2 && (R.key !== 'forest' || S.flags.q || this.phase !== 'intro') && !S.unlocked.includes('q')) S.unlocked.push('q');
    SKILLS.forEach((s) => { if (!['atk', 'q', 'a'].includes(s.id) && S.level >= s.lv && !S.unlocked.includes(s.id)) S.unlocked.push(s.id); });
    // 배경 3장 이어 붙이기 (가운데는 좌우 반전)
    for (let i = 0; i < 3; i++) this.add.image(i * DATA.SEG, 0, R.bg).setOrigin(0).setFlipX(i === 1).setDepth(-10);
    // 충돌체
    this.physics.world.setBounds(0, -600, MAP_W, 540 + 600);
    this.solids = [];
    const gz = this.add.zone(MAP_W / 2, R.ground + 40, MAP_W, 80); this.physics.add.existing(gz, true); gz.isPlat = true; gz.isGround = true; this.solids.push(gz);
    R.platforms.forEach((p) => {
      const z = this.add.zone((p.x0 + p.x1) / 2, p.y + 6, p.x1 - p.x0, 12); this.physics.add.existing(z, true);
      z.body.checkCollision.down = false; z.body.checkCollision.left = false; z.body.checkCollision.right = false; z.isPlat = true; z.p = p; this.solids.push(z);
    });
    this.surfaces = [{ x0: 60, x1: MAP_W - 60, y: R.ground, ground: true }].concat(R.platforms);
    // 로프
    R.ropes.forEach((r) => {
      this.add.tileSprite(r.x, r.top - 4, 12, r.bottom - r.top + 4, 'rope').setOrigin(0.5, 0).setDepth(-2);
      const knot = this.add.graphics().setDepth(-2); knot.fillStyle(0x4a3018, 1); knot.fillRect(r.x - 8, r.top - 6, 16, 6); knot.fillStyle(0xc79a5a, 1); knot.fillRect(r.x - 6, r.top - 5, 12, 3);
    });
    this.shadowG = this.add.graphics().setDepth(1);
    this.warnG = this.add.graphics().setDepth(3);
    this.hpG = this.add.graphics().setDepth(20);
    // 플레이어
    const startX = this.phase === 'boss' ? ARX + 160 : 260;
    const p = this.player = this.physics.add.sprite(startX, R.ground - 2, 'yuna', 0).setOrigin(0.5, 82 / 84).setDepth(6);
    p.body.setSize(22, 52).setOffset(45, 30); p.setCollideWorldBounds(true); p.body.setMaxVelocityY(900);
    p.play('yuna_idle');
    this.physics.add.collider(p, this.solids, null, this.oneWay, this);
    // 숭숭이 동료 4마리
    this.hist = [];
    this.F = [1, 2, 3, 4].map((n, i) => {
      const s = this.add.sprite(startX - 34 - i * 26, R.ground, 'soong', 0).setOrigin(0.5, 62 / 64).setDepth(5).play('soong_idle');
      const lb = txt(this, s.x, s.y - 52, String(n), 13, '#ffe14a', { fontFamily: FONTB, strokeThickness: 4 }).setOrigin(0.5).setDepth(5);
      return { spr: s, lb, n, busy: false };
    });
    for (let i = 0; i < 60; i++) this.hist.push({ x: startX - i * 3, y: R.ground });
    // 몬스터
    this.mobGroup = this.physics.add.group();
    this.physics.add.collider(this.mobGroup, this.solids, null, this.oneWay, this);
    // 파티클
    const mkP = (tex, cfg) => this.add.particles(0, 0, tex, Object.assign({ emitting: false, lifespan: 500, speed: { min: 60, max: 200 }, scale: { start: 1, end: 0 } }, cfg)).setDepth(8);
    this.pGold = mkP('px', { tint: [0xffe14a, 0xffb02e, 0xffffff], lifespan: 600 });
    this.pPurple = mkP('px', { tint: [0xc07aff, 0x8a3ad8, 0xffd0ff], lifespan: 600 });
    this.pDust = mkP('px', { tint: [0xe6dcd0, 0xbfae9a], speed: { min: 20, max: 90 }, angle: { min: 180, max: 360 }, lifespan: 400, gravityY: 200 });
    this.pHit = mkP('px2', { tint: [0xffffff, 0xffe14a], speed: { min: 80, max: 260 }, lifespan: 260 });
    this.pBanana = mkP('px', { tint: [0xffd93a, 0xfff4a8, 0x6b4a1e], lifespan: 500, gravityY: 400 });
    this.pDark = mkP('px', { tint: [0x2a1040, 0x5a2a8a, 0x8a4ad0], lifespan: 800, speed: { min: 10, max: 50 }, angle: { min: 250, max: 290 } });
    // 카메라
    const cam = this.cameras.main;
    cam.setBounds(0, 0, MAP_W, 540); cam.startFollow(p, true, 0.12, 0.12, 0, 0); cam.setRoundPixels(true);
    Sound.bgm(R.bgm);
    this.events.once('shutdown', () => { this.tweens.killAll(); });
    // 시작 흐름
    if (this.phase === 'boss') { cam.fadeIn(500); this.startBoss(true); }
    else if (this.phase === 'intro') this.intro();
    else { cam.fadeIn(500); this.ui.banner('chapter', 'CHAPTER ' + R.chapter, R.name); this.startHunt(); }
  }

  // ========================================================== 기본 유틸
  oneWay(a, b) {
    const spr = a.isPlat ? b : a; const z = a.isPlat ? a : b;
    if (z.isGround) return true;
    if (spr.climbing) return false;
    if (spr.mob && spr.mob.def.kind === 'wisp') return false;
    if (spr.dropUntil && spr.dropUntil > this.time.now) return false;
    return spr.body.velocity.y >= 0 && spr.body.prev.y + spr.body.height <= z.body.y + 8;
  }
  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
  bwait(ms) { return new Promise((r) => this.bwaits.push({ left: ms, r })); }   // 대화/궁극기 중에는 멈추는 대기
  async say(lines) {
    const pf = this.frozen, pc = this.cut; this.frozen = true; this.cut = true;
    this.player.setVelocityX(0);
    await this.ui.say(lines, this);
    this.frozen = pf; this.cut = pc; IN.clear();
  }
  onSpeak(who) {
    const hop = (f) => { if (f.busy && !f.cutHop) return; this.tweens.add({ targets: f.spr, y: f.spr.y - 14, duration: 120, yoyo: true }); };
    if (/^s[1-4]$/.test(who)) hop(this.F[+who[1] - 1]);
    if (who === 'all') this.F.forEach(hop);
  }
  isUnlocked(id) { if (id === 'atk') return true; if (id === 'a') return !!G.state.ultUnlocked; return G.state.unlocked.includes(id); }
  cdLeft(id) { return Math.max(0, (this.cd[id] || 0) - this.time.now); }
  stats() { const L = G.state.level; const a = G.atk(L); return { atk: a, skill: a * (1 + 0.03 * (L - 1)) }; }
  onGround(spr) { return spr.body.blocked.down || spr.body.touching.down; }
  surfaceUnder(x, y) {
    for (const s of this.surfaces) if (x >= s.x0 - 2 && x <= s.x1 + 2 && Math.abs(y - s.y) < 4) return s;
    return null;
  }
  poof(x, y, sc) { const s = this.add.sprite(x, y, 'poof').setScale(sc || 2).setDepth(9).play('poof'); s.once('animationcomplete', () => s.destroy()); }
  spark(x, y, sc, tint) { const s = this.add.sprite(x, y, 'spark').setScale(sc || 1.4).setDepth(9).play('spark'); if (tint) s.setTint(tint); s.once('animationcomplete', () => s.destroy()); }
  after(spr, tint, life) {
    const g = this.add.image(spr.x, spr.y, spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY).setFlipX(spr.flipX).setScale(spr.scaleX, spr.scaleY).setDepth(spr.depth - 0.1).setAlpha(0.7).setTintFill(tint || 0xffd94a);
    this.tweens.add({ targets: g, alpha: 0, duration: life || 260, onComplete: () => g.destroy() });
  }
  floatText(x, y, s, color, size) {
    const t = txt(this, x, y, s, size || 13, color || '#ffffff', { fontFamily: FONTB, strokeThickness: 4 }).setOrigin(0.5).setDepth(31);
    this.tweens.add({ targets: t, y: y - 34, alpha: { from: 1, to: 0 }, duration: 1000, ease: 'Quad.out', onComplete: () => t.destroy() });
  }
  bubble(f, a, b) {
    if (f.bub) f.bub.destroy();
    const c = this.add.container(f.spr.x, f.spr.y - 70).setDepth(25);
    const t1 = txt(this, 0, -8, a, 13, '#3a2010', { fontFamily: FONTB, strokeThickness: 0 }).setOrigin(0.5);
    const t2 = txt(this, 0, 9, b ? '(' + b + ')' : '', 11, '#6a4a8a', { strokeThickness: 0 }).setOrigin(0.5);
    const w = Math.max(t1.width, t2.width) + 16; const h = b ? 40 : 26;
    const g = this.add.graphics(); g.fillStyle(0x3a2010, 1); g.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4); g.fillStyle(0xfff8e8, 1); g.fillRect(-w / 2, -h / 2, w, h);
    g.fillTriangle(-4, h / 2, 4, h / 2, 0, h / 2 + 6);
    if (!b) t1.y = 0;
    c.add([g, t1, t2]); f.bub = c; c.f = f; c.setScale(0.5); this.tweens.add({ targets: c, scale: 1, duration: 140, ease: 'Back.out' });
    Sound.soongLine('s' + f.n, a);
    this.time.delayedCall(2600, () => { if (f.bub === c) { c.destroy(); f.bub = null; } });
  }

  // ========================================================== 업데이트
  update(t, dt) {
    dt = Math.min(dt, 50);
    if (G.state) G.state.playMs += dt;
    if (!this.frozen) {
      for (let i = this.bwaits.length - 1; i >= 0; i--) { const w = this.bwaits[i]; w.left -= dt; if (w.left <= 0) { this.bwaits.splice(i, 1); w.r(); } }
    }
    this.updatePlayer(t, dt);
    this.updateFollowers(t, dt);
    this.updateShots(t, dt);
    this.mobs.forEach((m) => this.updateMob(m, t, dt));
    if (this.boss && this.boss.alive) this.updateBoss(t, dt);
    this.updateHazards(t, dt);
    this.updateItems(t, dt);
    this.drawOverlays(t, dt);
    this.checkProgress(t);
    // 체력 자연 회복
    if (!this.dead && t - this.lastHurt > 5000) this.hp = Math.min(G.maxHp(G.state.level), this.hp + G.maxHp(G.state.level) * 0.012 * dt / 1000);
    if (t > this.comboT) this.combo = 0;
    this.F.forEach((f) => { if (f.bub) f.bub.setPosition(f.spr.x, f.spr.y - 70); });
  }

  // ========================================================== 플레이어
  canAct() { return !this.cut && !this.dead && !this.ulting; }
  updatePlayer(t, dt) {
    const p = this.player; const b = p.body; const can = this.canAct();
    const ground = this.onGround(p);
    if (this.climb) { this.updateClimb(t, dt, can); return; }
    let mv = 0;
    if (can) { if (IN.isDown('left')) mv -= 1; if (IN.isDown('right')) mv += 1; }
    if (t < (p.hurtUntil || 0)) { /* 넉백 중 */ }
    else {
      if (mv) { if (mv !== this.lastMv) this.moveT = 0; this.moveT += dt; this.dir = mv; } else this.moveT = 0;
      this.lastMv = mv;
      const sp = this.moveT > 380 ? 228 : 172;
      p.setVelocityX(mv * sp);
    }
    p.setFlipX(this.dir < 0);
    if (can && IN.take('jump')) {
      if (ground) {
        const sf = this.surfaceUnder(p.x, p.y);
        if (IN.isDown('down') && sf && !sf.ground) { p.dropUntil = t + 280; p.setVelocityY(60); }
        else { p.setVelocityY(-JUMP_V); Sound.sfx('jump'); this.pDust.explode(6, p.x, p.y); p.jumpT = t; }
      }
    }
    // 로프
    if (can && (IN.isDown('up') || IN.isDown('down')) && !(IN.isDown('up') && this.portalNear())) {
      const r = this.ropeAt(IN.isDown('up') ? 'up' : 'down');
      if (r) { this.startClimb(r); return; }
    }
    // 포털
    if (can && this.portal && this.portalNear() && IN.take('up')) { this.usePortal(); return; }
    // 공격
    if (can && IN.isDown('atk') && t >= (this.cd.atk || 0)) this.fire();
    if (can) ['q', 'w', 'e', 'r', 'f', 'a'].forEach((id) => { if (IN.take(id)) this.useSkill(id); });
    else ['q', 'w', 'e', 'r', 'f', 'a', 'jump', 'up'].forEach((k) => IN.take(k));
    // 착지
    if (ground && !this.wasGround && t - (p.jumpT || 0) > 120) { this.pDust.explode(5, p.x, p.y); Sound.sfx('land'); p.landT = t; }
    this.wasGround = ground;
    this.animPlayer(t, ground, mv);
    if (t < this.invulnUntil && !this.ulting) p.setAlpha((t / 70 | 0) % 2 ? 0.35 : 1); else p.setAlpha(1);
  }
  animPlayer(t, ground, mv) {
    const p = this.player;
    if (this.dead || this.posing) return;
    if (t < (p.hurtUntil || 0)) { if (p.anims.currentAnim?.key !== 'yuna_hurt') p.play('yuna_hurt'); return; }
    if (t < (p.castUntil || 0)) { p.anims.stop(); p.setFrame(p.castFrame || 13); return; }
    if (t < (p.atkUntil || 0)) { if (p.anims.currentAnim?.key !== 'yuna_attack') p.play('yuna_attack'); return; }
    if (!ground) { p.anims.stop(); p.setFrame(t - (p.jumpT || 0) < 70 ? 9 : 10); return; }
    if (t - (p.landT || 0) < 90) { p.anims.stop(); p.setFrame(11); return; }
    if (mv) p.play(this.moveT > 380 ? 'yuna_run' : 'yuna_walk', true); else p.play('yuna_idle', true);
  }
  ropeAt(dir) {
    const p = this.player;
    for (const r of this.R.ropes) {
      if (Math.abs(p.x - r.x) > 16) continue;
      if (dir === 'up' && p.y > r.top + 8 && p.y <= r.bottom + 4) return r;
      if (dir === 'down' && Math.abs(p.y - r.top) < 6 && this.onGround(p)) return r;
    }
    return null;
  }
  startClimb(r) {
    const p = this.player; this.climb = r; p.climbing = true; p.body.setAllowGravity(false); p.setVelocity(0, 0); p.x = r.x;
    if (p.y <= r.top + 2) p.y = r.top + 8;
    p.anims.stop(); p.setFrame(19);
  }
  endClimb(vy, vx) {
    const p = this.player; this.climb = null; p.climbing = false; p.body.setAllowGravity(true); p.setVelocity(vx || 0, vy || 0);
  }
  updateClimb(t, dt, can) {
    const p = this.player; const r = this.climb;
    p.setVelocityX(0); p.x = r.x;
    let v = 0; if (can) { if (IN.isDown('up')) v = -1; if (IN.isDown('down')) v = 1; }
    p.setVelocityY(v * 140);
    p.anims.stop(); p.setFrame(19); if (v) p.setFlipX((t / 180 | 0) % 2 === 0);
    this.wasGround = false;
    if (p.y <= r.top + 2 && v < 0) { this.endClimb(0); p.body.reset(r.x, r.top - 1); p.landT = t; return; }
    if (p.y >= r.bottom - 1 && v > 0) { this.endClimb(0); return; }
    if (can && IN.take('jump') && (IN.isDown('left') || IN.isDown('right'))) { const d = IN.isDown('left') ? -1 : 1; this.dir = d; this.endClimb(-340, d * 170); p.jumpT = t; Sound.sfx('jump'); }
    if (this.cut) { /* 대화 중엔 로프에 매달려 정지 */ }
  }

  // ========================================================== 동료 숭숭이
  updateFollowers(t, dt) {
    const p = this.player;
    const last = this.hist[0];
    if (!last || Math.abs(last.x - p.x) + Math.abs(last.y - p.y) > 2) { this.hist.unshift({ x: p.x, y: p.y }); if (this.hist.length > 80) this.hist.pop(); }
    const k = dt / 1000;
    this.F.forEach((f, i) => {
      const s = f.spr;
      if (!f.busy) {
        const tg = this.hist[Math.min(this.hist.length - 1, 10 + i * 11)];
        const dx = tg.x - s.x;
        // 가로: 따라가기
        const sp = Math.abs(dx) > 260 ? Math.abs(dx) * 0.3 : Math.min(Math.abs(dx) * 0.22, 6.5) ;
        if (Math.abs(dx) > 1) s.x += Math.sign(dx) * sp * dt / 16.7;
        if (Math.abs(dx) > 500) { s.x = tg.x; s.y = tg.y; f.vy = 0; }
        // 세로: 자체 중력 + 발판 착지
        f.vy = (f.vy || 0);
        const sf = this.surfaceUnder(s.x, s.y);
        const grounded = sf && f.vy >= 0 && !(f.dropT > this.time.now);
        if (grounded) {
          s.y = sf.y; f.vy = 0;
          if (tg.y < s.y - 24 && Math.abs(dx) < 90 && this.surfaceUnder(tg.x, tg.y)) { f.vy = -Math.sqrt(2 * 1400 * (s.y - tg.y + 24)); }
          else if (tg.y > s.y + 24 && !sf.ground && Math.abs(dx) < 120) { f.dropT = this.time.now + 200; f.vy = 40; }
        }
        if (!grounded || f.vy < 0) {
          const oy = s.y; f.vy = Math.min(900, f.vy + 1400 * k); s.y += f.vy * k;
          if (f.vy > 0 && !(f.dropT > this.time.now)) {
            for (const q of this.surfaces) { if (s.x >= q.x0 - 2 && s.x <= q.x1 + 2 && oy <= q.y + 1 && s.y >= q.y) { s.y = q.y; f.vy = 0; break; } }
          }
          if (s.y > this.R.ground) { s.y = this.R.ground; f.vy = 0; }
        }
        const air = f.vy !== 0;
        if (air) { s.anims.stop(); s.setFrame(f.vy < 0 ? 10 : 11); }
        else if (Math.abs(dx) > 3) s.play(sp > 4 ? 'soong_run' : 'soong_walk', true);
        else s.play('soong_idle', true);
        if (Math.abs(dx) > 3) s.setFlipX(dx < 0); else if (Math.abs(p.x - s.x) > 6) s.setFlipX(p.x < s.x);
        s.setAlpha(1);
      }
      f.lb.setPosition(s.x, s.y - 56 * s.scaleY).setVisible(s.visible && s.alpha > 0.3);
    });
  }
  takeF(i) { const f = this.F[i]; f.busy = true; if (f.spr.visible) this.poof(f.spr.x, f.spr.y - 20, 1.6); return f; }
  freeF(f, delay) {
    this.time.delayedCall(delay || 0, () => {
      if (!f.spr.active) return;
      this.poof(f.spr.x, f.spr.y - 20, 1.6);
      const tg = this.hist[Math.min(this.hist.length - 1, 10 + (f.n - 1) * 11)];
      f.spr.setPosition(tg.x, tg.y).setScale(1).setAlpha(1).setAngle(0).setVisible(true); f.busy = false; f.vy = 0; f.spr.play('soong_idle');
      if (!this.cut && !this.ulting) Sound.goodJob();
    });
  }

  // ========================================================== 공격 / 스킬
  fire() {
    const p = this.player; const t = this.time.now;
    this.cd.atk = t + 400; p.atkUntil = t + 210; p.play('yuna_attack', true);
    const d = this.dir; const sx = p.x + d * 26; const sy = p.y - 36;
    const spr = this.add.image(sx, sy, 'crescent').setDepth(7).setFlipX(d < 0).setScale(1.2);
    this.shots.push({ spr, vx: d * 560, dist: 0, max: 380 });
    Sound.sfx('shot');
  }
  updateShots(t, dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; const dx = s.vx * dt / 1000; s.spr.x += dx; s.dist += Math.abs(dx);
      if ((t / 30 | 0) % 2) this.pPurple.explode(1, s.spr.x - Math.sign(s.vx) * 10, s.spr.y + rnd(-5, 5));
      const r = { x: s.spr.x - 14, y: s.spr.y - 16, w: 28, h: 32 };
      let hitT = null;
      for (const m of this.targets()) { if (overlap(r, brect(m.spr.body))) { hitT = m; break; } }
      if (hitT || s.dist > s.max) {
        if (hitT) { this.damage(hitT, 1, { dir: Math.sign(s.vx), kb: 90 }); this.spark(s.spr.x + Math.sign(s.vx) * 6, s.spr.y, 1.2, 0xe0b0ff); }
        else { this.tweens.add({ targets: s.spr, alpha: 0, scale: 0.4, duration: 120, onComplete: () => s.spr.destroy() }); this.shots.splice(i, 1); continue; }
        s.spr.destroy(); this.shots.splice(i, 1);
      }
    }
  }
  targets() { const a = this.mobs.filter((m) => m.alive && !m.spawning); if (this.boss && this.boss.alive && this.boss.hittable) a.push(this.boss); return a; }
  hitRect(r, mult, opts) {
    let n = 0;
    for (const m of this.targets()) {
      if (opts && opts.once) { if (opts.once.has(m)) continue; }
      if (overlap(r, brect(m.spr.body))) { this.damage(m, mult, opts || {}); n++; if (opts && opts.once) opts.once.add(m); }
    }
    return n;
  }
  damage(m, mult, o) {
    if (!m.alive) return;
    const st = this.stats();
    let dmg = st.skill * mult * rnd(0.9, 1.1);
    const crit = Math.random() < (o.critRate || 0.15); if (crit) dmg *= 1.6;
    if (m.isBoss && m.vuln) dmg *= 1.5;
    dmg = Math.max(1, Math.round(dmg));
    if (m.isBoss && m.finaleLock && !o.ult) return;
    if (m.isBoss && m.def === BOSSES.dark && !this.finale) dmg = Math.min(dmg, Math.max(1, Math.ceil(m.hp - m.maxHp * 0.1)));
    m.hp -= dmg;
    // 데미지 숫자 (다단히트는 위로 쌓임)
    const t = this.time.now;
    if (t > (m.stackT || 0)) m.stack = 0; m.stackT = t + 260;
    const top = m.spr.body.y - 8 - (m.stack++ % 8) * 26;
    const dt2 = txt(this, m.spr.x + rnd(-6, 6), top, String(dmg), crit ? 33 : 26, crit ? '#ff5ac8' : '#ffb02e', { fontFamily: FONTB, stroke: crit ? '#3a0030' : '#4a1600', strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(30);
    if (crit) { const cs = this.add.image(dt2.x - dt2.width / 2 - 8, top - 18, 'star').setDepth(30); this.tweens.add({ targets: cs, y: cs.y - 40, alpha: 0, duration: 900, onComplete: () => cs.destroy() }); }
    dt2.setScale(1.3); this.tweens.add({ targets: dt2, scale: 1, duration: 90 });
    this.tweens.add({ targets: dt2, y: top - 40, alpha: { from: 1, to: 0 }, duration: 900, delay: 220, ease: 'Quad.in', onComplete: () => dt2.destroy() });
    Sound.sfx(crit ? 'crit' : 'hit');
    this.pHit.explode(crit ? 10 : 5, m.spr.x, m.spr.body.center.y);
    // 피격 연출
    m.spr.setTintFill(0xffffff); this.time.delayedCall(70, () => { if (m.spr.active) { m.spr.clearTint(); if (m.tint) m.spr.setTint(m.tint); } });
    if (!m.isBoss && o.kb !== 0) { m.hurtT = 260; m.spr.setVelocityX((o.dir || this.dir) * (o.kb || 110)); if (o.up) m.spr.setVelocityY(-o.up); m.state = 'walk'; }
    if (crit || o.shake) this.cameras.main.shake(60, 0.003);
    this.combo++; this.comboT = t + 2000;
    if (this.isUnlocked('a') || G.state.level >= 16) this.ult = Math.min(100, this.ult + (m.isBoss ? 0.9 : 1.4));
    m.dmgShowT = t + 3000;
    if (m.hp <= 0) { if (m.isBoss) this.bossDie(); else this.killMob(m); }
    else if (m.isBoss) this.bossHpCheck();
  }
  useSkill(id) {
    const s = SKILLS.find((x) => x.id === id); const t = this.time.now;
    if (!this.isUnlocked(id)) { this.ui.banner('toast', id === 'a' ? T('궁극기는 Lv.18 이후 이벤트로 해금됩니다', 'The ultimate unlocks in an event after Lv.18') : s.name + T(' : Lv.' + s.lv + '에 해금됩니다', ': unlocks at Lv.' + s.lv)); return; }
    if (id === 'a') { if (this.ult < 100) { this.ui.banner('toast', T('궁극기 게이지가 부족합니다 (', 'Ultimate gauge not full yet (') + Math.floor(this.ult) + '%)'); return; } }
    else if (t < (this.cd[id] || 0)) return;
    if (id === 'r' && this.F.some((f) => f.busy)) { /* 다른 분신술 중에도 사용 가능하도록 강제 회수 */ }
    this.cd[id] = t + s.cd; G.state.skillsUsed++; Sound.yunaCall(id);
    if (id !== 'a' && (this.isUnlocked('a') || G.state.level >= 16)) this.ult = Math.min(100, this.ult + 4);
    const p = this.player; p.castUntil = t + 260; p.castFrame = 13;
    this['sk_' + id]();
    if (this.tutStep === 50 && id === 'q') { this.tutStep = 60; this.ui.tutorial(null); }
  }
  // Q 숭숭 러시
  sk_q() { this.rush(0, 300, 3, 1.4, 0xffd94a, 380); Sound.sfx('rush'); }
  rush(i, dist, hits, mult, tint, ms, delay) {
    const p = this.player; const d = this.dir; const y = p.y; const sx = p.x + d * 10;
    this.time.delayedCall(delay || 0, () => {
      const f = this.takeF(i); const s = f.spr;
      s.setPosition(sx, y).setFlipX(d < 0).setVisible(true); s.play('soong_run');
      this.poof(sx, y - 20, 1.6);
      const once = new Set(); let tick = 0; const step = ms / hits;
      const ev = this.time.addEvent({ delay: step, repeat: hits - 1, callback: () => {
        tick++; once.clear();
        const x0 = Math.min(sx, s.x) - 26, x1 = Math.max(sx, s.x) + 26;
        this.hitRect({ x: x0, y: y - 64, w: x1 - x0, h: 70 }, mult, { dir: d, kb: 70, once });
      } });
      let k = 0;
      this.tweens.add({ targets: s, x: sx + d * dist, duration: ms, ease: 'Quad.out', onUpdate: () => { if (k++ % 2 === 0) this.after(s, tint); }, onComplete: () => { s.play('soong_attack'); this.freeF(f, 220); } });
    });
  }
  // W 숭숭 스매시
  sk_w() {
    const p = this.player; const d = this.dir; const tx = p.x + d * 74; const sf = this.surfaceUnder(p.x, p.y); const gy = this.onGround(p) ? p.y : (sf ? sf.y : p.y);
    const f = this.takeF(2); const s = f.spr;
    s.setPosition(tx, gy - 150).setFlipX(d < 0).setScale(1.3); s.anims.stop(); s.setFrame(10); this.poof(tx, gy - 170, 2);
    this.tweens.add({ targets: s, y: gy, duration: 260, ease: 'Quad.in', onComplete: () => {
      s.play('soong_attack'); Sound.sfx('smash'); this.cameras.main.shake(200, 0.012);
      this.pDust.explode(30, tx, gy); this.pGold.explode(16, tx, gy - 10);
      [-1, 1].forEach((dd) => { const w = this.add.image(tx, gy, 'wave').setOrigin(0.5, 1).setDepth(7).setFlipX(dd < 0); this.tweens.add({ targets: w, x: tx + dd * 120, alpha: 0, duration: 380, onComplete: () => w.destroy() }); });
      for (const m of this.targets()) {
        const r = brect(m.spr.body);
        if (overlap({ x: tx - 150, y: gy - 110, w: 300, h: 124 }, r)) this.damage(m, 2.6, { dir: Math.sign(m.spr.x - tx) || d, kb: 230, up: 220, shake: true });
      }
      this.freeF(f, 380);
    } });
  }
  // E 바나나 레인
  sk_e() {
    const p = this.player; const d = this.dir; const cx = p.x + d * 200; const gy = p.y;
    const f = this.takeF(1); const s = f.spr; s.setPosition(p.x + d * 30, gy).setFlipX(d < 0); s.play('soong_attack');
    this.tweens.add({ targets: s, y: gy - 20, duration: 150, yoyo: true });
    this.bubble(f, T('숭숭!', 'Soong soong!'), T('바나나 받아라!', 'Catch this banana!'));
    const cam = this.cameras.main;
    const drop = this.time.addEvent({ delay: 55, repeat: 34, callback: () => {
      const bx = cx + rnd(-170, 170);
      const b = this.add.image(bx, cam.worldView.y - 20, 'banana').setDepth(7).setAngle(rnd(0, 360));
      this.tweens.add({ targets: b, y: gy - 6, angle: b.angle + 540, duration: rnd(320, 460), ease: 'Quad.in', onComplete: () => { this.pBanana.explode(4, b.x, b.y); b.destroy(); } });
      if (Math.random() < 0.3) Sound.sfx('banana');
    } });
    let n = 0;
    this.time.addEvent({ delay: 250, repeat: 7, callback: () => { n++; this.hitRect({ x: cx - 180, y: gy - 300, w: 360, h: 316 }, 0.85, { dir: d, kb: 30 }); } });
    this.freeF(f, 900);
  }
  // R 유나를 지켜라!
  sk_r() {
    const p = this.player; const t = this.time.now; this.guardUntil = t + 3000;
    // 유나를 지켜라: 체력 12% 회복
    const mh = G.maxHp(G.state.level); const hv = Math.round(mh * 0.12); this.hp = Math.min(mh, this.hp + hv);
    this.floatText(p.x, p.y - 86, '+' + hv + ' HP', '#8aff9a', 16);
    Sound.sfx('guard');
    const fs = this.F.map((f, i) => { if (!f.busy) { f.busy = true; this.poof(f.spr.x, f.spr.y - 20, 1.4); } return f; });
    const sh = this.add.image(p.x, p.y - 30, 'shield').setDepth(7).setAlpha(0.85).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3);
    this.tweens.add({ targets: sh, scale: 1.25, duration: 220, ease: 'Back.out' });
    this.tweens.add({ targets: sh, alpha: 0.45, duration: 300, yoyo: true, repeat: -1 });
    const start = t;
    const orbit = this.time.addEvent({ delay: 16, loop: true, callback: () => {
      const tt = this.time.now - start; sh.setPosition(p.x, p.y - 30);
      fs.forEach((f, i) => { const a = tt / 300 + i * Math.PI / 2; f.spr.setPosition(p.x + Math.cos(a) * 52, p.y - 4 + Math.sin(a) * 12).setDepth(Math.sin(a) > 0 ? 7 : 5).setFlipX(Math.cos(a + Math.PI / 2) < 0); f.spr.play('soong_run', true); });
      if (tt > 3000) {
        orbit.remove(); sh.destroy(); fs.forEach((f, i) => { f.spr.setDepth(5); this.freeF(f, i * 60); });
      }
    } });
    this.time.addEvent({ delay: 500, repeat: 5, callback: () => { this.hitRect({ x: p.x - 100, y: p.y - 90, w: 200, h: 100 }, 1.0, { kb: 140, dir: 0 }); this.pGold.explode(8, p.x, p.y - 30); } });
  }
  // F 숭숭 대폭주
  sk_f() {
    const tints = [0xffd94a, 0xc07aff, 0xffd94a, 0xc07aff];
    for (let i = 0; i < 4; i++) this.rush(i, 420, 2, 1.6, tints[i], 420, i * 150);
    Sound.sfx('rush'); this.time.delayedCall(300, () => Sound.sfx('rush'));
    this.cameras.main.shake(500, 0.004);
  }
  // A 궁극기
  async sk_a() {
    const p = this.player; const t0 = this.time.now;
    this.ulting = true; this.frozen = true; this.ult = 0; this.invulnUntil = t0 + 4000; p.setVelocity(0, p.body.velocity.y);
    Sound.sfx('ult'); this.time.delayedCall(700, () => Sound.voice('m2', 1.05, 1, true));
    this.posing = true; p.anims.stop(); p.setFrame(18);
    this.ui.banner('shout', T('아가들아, 총집합!!!', 'Babies, assemble!!!'), 1800);
    const c = this.add.image(p.x, p.y - 4, 'circle').setDepth(2).setScale(0.2).setAlpha(0.95).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: c, scale: 3, duration: 600, ease: 'Back.out' });
    this.tweens.add({ targets: c, alpha: 0.5, duration: 200, yoyo: true, repeat: 8 });
    const pos = [[-110, 0], [-60, -70], [60, -70], [110, 0]];
    this.F.forEach((f, i) => { f.busy = true; this.time.delayedCall(i * 120, () => { this.poof(p.x + pos[i][0], p.y + pos[i][1] - 20, 2.2); f.spr.setPosition(p.x + pos[i][0], p.y + pos[i][1]).setFlipX(pos[i][0] > 0).setScale(1.3).setVisible(true); f.spr.play('soong_win'); Sound.sfx('poof'); }); });
    this.cameras.main.flash(400, 255, 220, 120);
    await this.wait(900);
    this.cameras.main.flash(300, 200, 120, 255);
    this.F.forEach((f) => f.spr.play('soong_attack'));
    const view = this.cameras.main.worldView;
    const tg = this.targets().filter((m) => m.spr.x > view.x - 20 && m.spr.x < view.right + 20);
    this.cameras.main.shake(1300, 0.014);
    for (let h = 0; h < 10; h++) {
      this.time.delayedCall(h * 110, () => {
        tg.forEach((m) => { if (!m.alive) return; const ex = m.spr.x + rnd(-30, 30), ey = m.spr.body.center.y + rnd(-30, 30); this.spark(ex, ey, 2.4, h % 2 ? 0xffd94a : 0xd070ff); (h % 2 ? this.pGold : this.pPurple).explode(8, ex, ey); this.damage(m, m.isBoss ? 2.6 : 3.4, { kb: 0, ult: true, critRate: 0.3 }); });
        if (h % 2 === 0) Sound.sfx('boom');
      });
    }
    await this.wait(1300);
    this.tweens.add({ targets: c, alpha: 0, duration: 300, onComplete: () => c.destroy() });
    this.posing = false; this.ulting = false;
    this.F.forEach((f, i) => { f.spr.setScale(1); this.freeF(f, i * 80); });
    if (!this.finale) this.frozen = false;
    if (this.finale && this.boss && this.boss.alive) { this.boss.finaleLock = false; this.boss.hp = 0; this.bossDie(); }
  }

  // ========================================================== 피격 / 사망
  hurtPlayer(amount, srcX) {
    const t = this.time.now;
    if (this.dead || this.ulting || t < this.invulnUntil || this.cut) return;
    let dmg = amount * rnd(0.9, 1.1);
    const guard = t < (this.guardUntil || 0);
    if (guard) { dmg *= 0.4; this.pGold.explode(12, this.player.x, this.player.y - 30); }
    dmg = Math.max(1, Math.round(dmg));
    this.hp -= dmg; this.lastHurt = t; this.invulnUntil = t + 1000;
    const p = this.player; const d = Math.sign(p.x - srcX) || -this.dir;
    if (!this.climb) { p.setVelocity(d * 200, -230); p.hurtUntil = t + 380; } else { p.hurtUntil = t + 200; }
    const n = txt(this, p.x, p.y - 74, String(dmg), 26, guard ? '#ffe9a0' : '#b06cff', { fontFamily: FONTB, stroke: '#1a0030', strokeThickness: 6 }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: n, y: n.y - 40, alpha: 0, duration: 900, delay: 200, onComplete: () => n.destroy() });
    Sound.sfx('hurt'); this.cameras.main.shake(120, 0.006);
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = true; this.hp = 0; this.frozen = true; const p = this.player;
    if (this.climb) this.endClimb(0);
    p.play('yuna_hurt'); this.time.delayedCall(260, () => { p.anims.stop(); p.setFrame(17); });
    Sound.sfx('die');
    this.F.forEach((f) => { if (!f.busy) { f.spr.play('soong_hurt'); } });
    G.save();
    this.time.delayedCall(1300, () => this.ui.death(() => this.retry(), () => { this.scene.stop(); this.scene.start('Title'); }));
  }
  retry() {
    const ph = G.state.region === this.R.key ? (G.state.phase || 'hunt') : 'hunt';
    this.cameras.main.fadeOut(300);
    this.time.delayedCall(320, () => this.scene.restart({ region: this.R.key, phase: ph }));
  }

  // ========================================================== 경험치 / 레벨
  addExp(n) {
    const S = G.state; if (S.level >= 20 || n <= 0) return;
    S.exp += n;
    while (S.level < 20 && S.exp >= EXP[S.level]) { S.exp -= EXP[S.level]; S.level++; this.levelUp(); }
    if (S.level >= 20) S.exp = 0;
  }
  levelUp() {
    const S = G.state; const p = this.player;
    this.hp = Math.min(G.maxHp(S.level), this.hp + G.maxHp(S.level) * 0.3 + 24);
    Sound.sfx('levelup'); this.ui.banner('levelup', S.level);
    this.pGold.explode(40, p.x, p.y - 30);
    const ring = this.add.ellipse(p.x, p.y - 2, 30, 10).setStrokeStyle(3, 0xffe14a).setDepth(7);
    this.tweens.add({ targets: ring, scaleX: 4, scaleY: 4, alpha: 0, duration: 700, onComplete: () => ring.destroy() });
    const col = this.add.rectangle(p.x, p.y - 60, 40, 120, 0xffe14a, 0.4).setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: col, scaleX: 0, alpha: 0, duration: 800, onComplete: () => col.destroy() });
    let delay = 900;
    SKILLS.forEach((s) => {
      if (['atk', 'q', 'a'].includes(s.id)) return;
      if (S.level >= s.lv && !S.unlocked.includes(s.id)) { S.unlocked.push(s.id); this.time.delayedCall(delay, () => this.ui.banner('unlock', s)); delay += 3300; }
    });
    if (S.level >= 2 && !S.unlocked.includes('q') && !(this.R.key === 'forest' && !S.flags.q)) S.unlocked.push('q');
    G.save();
  }

  // ========================================================== 몬스터
  spawnMob(key, x, surf, opts) {
    const def = MOBS[key]; const fr = FR[def.tex]; opts = opts || {};
    const wisp = def.kind === 'wisp';
    const y = wisp ? surf.y - rnd(60, 120) : surf.y - 1;
    const s = this.physics.add.sprite(x, y, def.tex, 0).setDepth(4);
    this.mobGroup.add(s);
    s.setOrigin(0.5, fr.oy / fr.fh); s.body.setSize(def.bw, def.bh).setOffset((fr.fw - def.bw) / 2, fr.oy - def.bh);
    if (wisp) { s.setOrigin(0.5, 0.5); s.body.setOffset((fr.fw - def.bw) / 2, (fr.fh - def.bh) / 2); s.body.setAllowGravity(false); s.play('wisp_fly'); }
    else if (def.kind === 'slime') s.play(def.tex + '_idle');
    else s.play(def.tex + '_idle');
    s.setCollideWorldBounds(true); s.body.setMaxVelocityY(900);
    const bound = opts.bounds || (surf.ground ? { x0: Math.max(80, x - 420), x1: Math.min(ARX - 40, x + 420) } : { x0: surf.x0 + 12, x1: surf.x1 - 12 });
    const m = { spr: s, def, key, hp: def.hp, maxHp: def.hp, alive: true, dir: Math.random() < 0.5 ? -1 : 1, x0: bound.x0, x1: bound.x1, surf, state: 'walk',
      hopT: rnd(300, 1400), atkCd: rnd(500, 1500), wt: 0, idle: false, hurtT: 0, baseY: y, passive: !!opts.passive, exp: opts.exp != null ? opts.exp : def.exp, tut: !!opts.tut, mini: !!opts.mini };
    s.mob = m;
    // 등장 연출
    m.spawning = true; s.setAlpha(0); this.poof(x, (wisp ? y : y - 16), 1.6);
    this.tweens.add({ targets: s, alpha: 1, duration: 300, onComplete: () => { m.spawning = false; } });
    this.mobs.push(m);
    return m;
  }
  updateMob(m, t, dt) {
    if (!m.alive) return;
    const s = m.spr; const def = m.def; const p = this.player;
    if (this.frozen || m.spawning) { s.setVelocityX(0); if (def.kind === 'wisp') s.setVelocityY(0); return; }
    const dx = p.x - s.x; const dy = p.y - s.y;
    const aggro = !m.passive && !this.dead && Math.abs(dx) < 300 && Math.abs(dy) < 110;
    if (m.hurtT > 0) { m.hurtT -= dt; s.setVelocityX(s.body.velocity.x * 0.9); this.clampMob(m); this.contact(m); return; }
    if (def.kind === 'slime') {
      m.hopT -= dt; const og = this.onGround(s);
      if (og) {
        s.setVelocityX(0);
        if (!m.landed) { m.landed = true; s.play(def.tex + '_idle'); s.setFrame(1); }
        if (m.hopT <= 0) {
          if (aggro) m.dir = Math.sign(dx) || 1; else if (Math.random() < 0.3) m.dir *= -1;
          s.setVelocity(m.dir * def.speed * (aggro ? 2.2 : 1.5), aggro ? -300 : -220); m.landed = false; s.anims.stop(); s.setFrame(2);
          m.hopT = aggro ? rnd(600, 900) : rnd(1000, 2000);
        }
      }
    } else if (def.kind === 'soong') {
      m.atkCd -= dt;
      if (m.state === 'tele') {
        s.setVelocityX(0); m.st -= dt; s.anims.stop(); s.setFrame(12);
        s.x += Math.sin(t / 20) * 0.6;
        if (m.st <= 0) { m.state = 'dash'; m.st = 380; s.setFrame(14); }
      } else if (m.state === 'dash') {
        s.setVelocityX(m.dir * def.speed * 3.4); m.st -= dt; if ((t / 40 | 0) % 2) this.after(s, 0x8a4ad0, 180);
        if (m.st <= 0) { m.state = 'walk'; m.atkCd = rnd(1500, 2400); }
      } else {
        if (aggro) {
          m.dir = Math.sign(dx) || 1;
          if (Math.abs(dx) < 150 && m.atkCd <= 0 && Math.abs(dy) < 40) { m.state = 'tele'; m.st = 450; }
        } else { m.wt -= dt; if (m.wt <= 0) { m.wt = rnd(1500, 3000); m.idle = Math.random() < 0.35; if (Math.random() < 0.5) m.dir *= -1; } }
        const v = (!aggro && m.idle) ? 0 : m.dir * def.speed * (aggro ? 1.25 : 0.8);
        if (m.state === 'walk') { s.setVelocityX(v); s.play(def.tex + (v ? (aggro ? '_run' : '_walk') : '_idle'), true); }
      }
      s.setFlipX(m.dir < 0);
    } else if (def.kind === 'wisp') {
      m.atkCd -= dt;
      let vx = 0, vy = 0;
      if (aggro || (Math.abs(dx) < 420 && !m.passive && !this.dead)) {
        m.dir = Math.sign(dx) || 1;
        vx = Math.abs(dx) > 140 ? m.dir * def.speed : -m.dir * 20;
        const ty = Phaser.Math.Clamp(p.y - 80, 70, this.R.ground - 40); vy = Phaser.Math.Clamp((ty - s.y) * 1.5, -60, 60);
        if (m.atkCd <= 0 && Math.abs(dx) < 420) { m.atkCd = rnd(2400, 3400); this.wispShot(m); }
      } else { m.wt -= dt; if (m.wt <= 0) { m.wt = rnd(1500, 2500); m.dir *= -1; } vx = m.dir * def.speed * 0.5; vy = Math.sin(t / 400 + m.baseY) * 20; }
      s.setVelocity(vx, vy + Math.sin(t / 250 + s.x) * 18);
      s.setFlipX(m.dir < 0);
      if ((t / 90 | 0) % 3 === 0) this.pDark.explode(1, s.x + rnd(-6, 6), s.y + 14);
    }
    this.clampMob(m);
    this.contact(m);
  }
  clampMob(m) {
    const s = m.spr;
    if (m.def.kind === 'wisp') { if (s.x < 60) { s.x = 60; m.dir = 1; } if (s.x > ARX - 40 && !m.mini) { s.x = ARX - 40; m.dir = -1; } return; }
    if (s.x < m.x0) { s.x = m.x0; m.dir = 1; if (m.state === 'dash') m.st = 0; }
    if (s.x > m.x1) { s.x = m.x1; m.dir = -1; if (m.state === 'dash') m.st = 0; }
  }
  contact(m) {
    if (m.passive || this.dead) return;
    if (overlap(brect(m.spr.body, 3), brect(this.player.body, 2))) {
      this.hurtPlayer(m.def.atk * (m.state === 'dash' ? 1.4 : 1), m.spr.x);
      if (this.time.now < (this.guardUntil || 0)) this.damage(m, 0.8, { dir: Math.sign(m.spr.x - this.player.x), kb: 160 });
    }
  }
  wispShot(m) {
    const s = m.spr; const p = this.player;
    s.setTintFill(0xff9af0); this.time.delayedCall(140, () => s.active && s.clearTint());
    const a = Math.atan2(p.y - 30 - s.y, p.x - s.x);
    const o = this.add.sprite(s.x, s.y, 'orb').setDepth(7).play('orb');
    this.hazards.push({ spr: o, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, life: 2600, dmg: m.def.atk, w: 14, h: 14, kind: 'orb' });
    Sound.sfx('tele');
  }
  killMob(m) {
    m.alive = false; const s = m.spr; s.body.enable = false;
    G.state.kills++; if (!m.mini) G.state.regionKills[this.R.key]++;
    if (m.exp) { this.addExp(m.exp); this.floatText(s.x, s.y - 50, '+' + m.exp + ' EXP', '#fff3a0', 13); }
    Sound.sfx('kill');
    this.pHit.explode(10, s.x, s.y - 14); (m.def.tex.includes('soong') ? this.pDark : this.pBanana).explode(10, s.x, s.y - 14);
    s.anims.stop(); if (m.def.kind === 'soong') s.setFrame(17);
    this.tweens.add({ targets: s, alpha: 0, y: s.y - 12, duration: 420, onComplete: () => { this.poof(s.x, s.y - 14, 1.4); s.destroy(); } });
    this.mobs = this.mobs.filter((x) => x !== m);
    // 바나나 회복 아이템
    // 보스가 소환한 졸개도 바나나를 떨어뜨림 (보스전 회복 수단)
    const ch = m.mini ? (m.key === 'mini' ? 0.35 : m.key === 'fake2' ? 0.3 : 0.4) : (m.def.banana ? 0.1 : 0.08);
    if (Math.random() < ch) this.dropBanana(s.x, m.def.kind === 'wisp' ? this.R.ground : m.surf.y);
    if (m.tut) this.tutKills = (this.tutKills || 0) + 1;
    this.updateObjective();
  }
  // gold: 황금 바나나 (체력 30% 회복)
  dropBanana(x, y, gold, quiet) {
    const b = this.add.image(x, y - 30, 'banana').setOrigin(0.5, 1).setDepth(4).setScale(gold ? 1.5 : 0.9);
    if (gold) { b.setTint(0xffd23a); this.tweens.add({ targets: b, alpha: 0.6, duration: 260, yoyo: true, repeat: -1 }); this.pGold.explode(16, x, y - 20); }
    this.tweens.add({ targets: b, y: y - 1, duration: 360, ease: 'Bounce.out' });
    this.items.push({ spr: b, x, y, t: this.time.now + (gold ? 20000 : 15000), heal: gold ? 0.3 : 0.15, gold: !!gold });
    const f = this.F[1];
    if (!quiet && !f.busy && this.time.now > (this.bananaTalk || 0)) { this.bananaTalk = this.time.now + 12000; this.time.delayedCall(300, () => this.bubble(f, T('숭숭숭!!!', 'Soong soong soong!!!'), T('바나나다!!!', 'BANANAS!!!'))); }
  }
  // 최종 보스전: 숭숭 2호가 주기적으로 바나나를 던져 줌
  bananaSupport() {
    if (!this.boss || !this.boss.alive || this.boss.def !== BOSSES.dark || this.boss.finaleLock || this.frozen || this.dead) return;
    if (this.hp > G.maxHp(G.state.level) * 0.6) return;
    const p = this.player; const bx = this.boss.spr.x;
    let x = Phaser.Math.Clamp(p.x + (bx > p.x ? -1 : 1) * rnd(70, 150), ARX + 50, MAP_W - 50);
    if (Math.abs(x - bx) < 120) x = Phaser.Math.Clamp(p.x - Math.sign(bx - p.x || 1) * 160, ARX + 50, MAP_W - 50);
    const f = this.F[1];
    if (!f.busy) this.bubble(f, T('숭숭!', 'Soong soong!'), T('유나님 바나나 드세요!', 'Have a banana, Yuna!'));
    const lowHp = this.hp < G.maxHp(G.state.level) * 0.2;
    const gy = this.R.ground;
    const ban = this.add.image(f.spr.x, f.spr.y - 30, 'banana').setDepth(7).setScale(lowHp ? 1.5 : 1);
    if (lowHp) ban.setTint(0xffd23a);
    this.tweens.add({ targets: ban, x, duration: 600, ease: 'Linear' });
    this.tweens.add({ targets: ban, y: gy - 140, duration: 300, ease: 'Quad.out', yoyo: false, onComplete: () => {
      this.tweens.add({ targets: ban, y: gy - 10, angle: 360, duration: 300, ease: 'Quad.in', onComplete: () => { ban.destroy(); this.dropBanana(x, gy, lowHp, true); } });
    } });
  }
  updateItems(t, dt) {
    const p = this.player;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (t > it.t) { it.spr.destroy(); this.items.splice(i, 1); continue; }
      if (it.t - t < 3000) it.spr.setAlpha((t / 120 | 0) % 2 ? 0.3 : 1);
      if (!this.dead && Math.abs(p.x - it.x) < 26 && Math.abs(p.y - it.y) < 40) {
        const heal = Math.round(G.maxHp(G.state.level) * (it.heal || 0.15)); this.hp = Math.min(G.maxHp(G.state.level), this.hp + heal);
        this.floatText(p.x, p.y - 80, (it.gold ? T('황금 바나나! ', 'Golden banana! ') : '') + '+' + heal + ' HP', it.gold ? '#ffe14a' : '#8aff9a', it.gold ? 22 : 16); if (it.gold) this.pGold.explode(24, p.x, p.y - 30); Sound.sfx('heal'); this.pBanana.explode(8, it.x, it.y - 10);
        it.spr.destroy(); this.items.splice(i, 1);
      }
    }
  }
  updateHazards(t, dt) {
    const pr = brect(this.player.body, 3);
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (!this.frozen) { h.spr.x += h.vx * dt / 1000; h.spr.y += h.vy * dt / 1000; h.life -= dt; }
      const r = h.kind === 'wave' ? { x: h.spr.x - 24, y: h.spr.y - 26, w: 48, h: 26 } : { x: h.spr.x - h.w / 2, y: h.spr.y - h.h / 2, w: h.w, h: h.h };
      if (!h.hit && overlap(r, pr)) { this.hurtPlayer(h.dmg, h.spr.x); if (h.kind !== 'wave') h.life = 0; h.hit = true; }
      if (h.life <= 0 || h.spr.x < ARX - 1000 && this.bossActive) { h.spr.destroy(); this.hazards.splice(i, 1); }
    }
  }
  drawOverlays(t, dt) {
    // 그림자
    const sg = this.shadowG; sg.clear(); sg.fillStyle(0x000000, 0.22);
    const p = this.player;
    if (this.onGround(p) && !this.climb) sg.fillEllipse(p.x, p.y, 30, 7);
    this.F.forEach((f) => { if (f.spr.visible && this.surfaceUnder(f.spr.x, f.spr.y)) sg.fillEllipse(f.spr.x, f.spr.y, 24 * f.spr.scaleX, 6); });
    this.mobs.forEach((m) => { if (m.alive && m.def.kind !== 'wisp' && this.onGround(m.spr)) sg.fillEllipse(m.spr.x, m.spr.y, m.def.bw + 4, 6); });
    if (this.boss && this.boss.alive && this.onGround(this.boss.spr)) sg.fillEllipse(this.boss.spr.x, this.boss.spr.y, this.boss.spr.body.width * 1.1, 14);
    // 몬스터 체력바
    const g = this.hpG; g.clear();
    this.mobs.forEach((m) => {
      if (!m.alive || m.hp >= m.maxHp || t > (m.dmgShowT || 0)) return;
      const w = 36, x = m.spr.x - w / 2, y = m.spr.body.y - 10;
      g.fillStyle(0x1a1026, 1); g.fillRect(x - 1, y - 1, w + 2, 6); g.fillStyle(0x4a1a2a, 1); g.fillRect(x, y, w, 4); g.fillStyle(0xff4a6a, 1); g.fillRect(x, y, Math.round(w * m.hp / m.maxHp), 4);
    });
    // 경고 표시
    const wg = this.warnG; wg.clear();
    for (let i = this.warns.length - 1; i >= 0; i--) {
      const w = this.warns[i]; if (!this.frozen) w.left -= dt;
      if (w.left <= 0) { this.warns.splice(i, 1); continue; }
      const blink = (t / 90 | 0) % 2 ? 0.55 : 0.3;
      if (w.type === 'rect') { wg.fillStyle(0xff2a4a, blink * 0.8); wg.fillRect(w.x, w.y, w.w, w.h); wg.lineStyle(2, 0xff2a4a, 0.9); wg.strokeRect(w.x, w.y, w.w, w.h); }
      else if (w.type === 'circle') { wg.fillStyle(0xff2a4a, blink * 0.7); wg.fillEllipse(w.x, w.y, w.w, w.h); wg.lineStyle(2, 0xff5a7a, 1); wg.strokeEllipse(w.x, w.y, w.w, w.h); }
      else if (w.type === 'full') {
        wg.fillStyle(0xff1a3a, blink * 0.55); wg.fillRect(ARX, 0, w.sx - ARX, 540); wg.fillRect(w.sx + w.sw, 0, MAP_W - w.sx - w.sw, 540);
        wg.fillStyle(0x3aff8a, 0.28); wg.fillRect(w.sx, 0, w.sw, 540); wg.lineStyle(3, 0x8affb0, 1); wg.strokeRect(w.sx + 1, 1, w.sw - 2, 538);
      }
    }
  }

  // ========================================================== 사냥 진행
  startHunt() {
    this.huntOn = true; G.state.phase = 'hunt'; G.save();
    this.updateObjective();
    for (let i = 0; i < 6; i++) this.spawnRandom(true);
    this.spawnEv = this.time.addEvent({ delay: 1500, loop: true, callback: () => { if (this.huntOn && !this.frozen && this.mobs.filter((m) => !m.mini).length < this.R.maxMobs) this.spawnRandom(); } });
  }
  spawnRandom(initial) {
    const R = this.R; let r = Math.random(); let key = R.mobs[0][0];
    for (const [k, w] of R.mobs) { if (r < w) { key = k; break; } r -= w; }
    const p = this.player;
    for (let tries = 0; tries < 12; tries++) {
      const sf = Math.random() < 0.45 ? this.surfaces[0] : pick(this.surfaces.slice(1));
      if (sf.y < 150 * KS) continue;
      const x0 = Math.max(sf.x0 + 16, 320), x1 = Math.min(sf.x1 - 16, ARX - 80); if (x1 <= x0) continue;
      const x = rnd(x0, x1);
      if (Math.abs(x - p.x) < 240) continue;
      if (this.mobs.filter((m) => Math.abs(m.spr.x - x) < 60 && m.surf === sf).length) continue;
      this.spawnMob(key, x, sf);
      return;
    }
  }
  huntDone() { const S = G.state; return S.regionKills[this.R.key] >= this.R.quota && S.level >= this.R.levelReq; }
  updateObjective() {
    if (this.bossActive) return;
    if (!this.huntOn) { return; }
    const S = G.state; const k = Math.min(S.regionKills[this.R.key], this.R.quota);
    if (this.huntDone()) this.ui.setObjective(T('▶ 오른쪽 끝으로 이동해 보스를 찾으세요!', '▶ Head to the far right to find the boss!'));
    else this.ui.setObjective(T('몬스터 처치 ', 'Monsters ') + k + '/' + this.R.quota + (S.level < this.R.levelReq ? T('  ·  Lv.' + this.R.levelReq + ' 달성', '  ·  Reach Lv.' + this.R.levelReq) : T('  ·  레벨 달성 ✔', '  ·  Level reached ✔')));
  }
  checkProgress(t) {
    if (this.dead) return;
    const S = G.state; const p = this.player;
    // 튜토리얼
    if (this.tutStep === 1 && Math.abs(p.x - this.tutX) > 120) { this.tutStep = 2; this.ui.tutorial(this.ui.isTouch ? T('점프 버튼으로 발판 위로 올라가세요', 'Use the jump button to get onto a platform') : T('Space 키로 점프하여 발판 위로 올라가세요 (로프는 ' + KB.label('up') + ')', 'Press Space to jump onto a platform (ropes: ' + KB.label('up') + ')')); }
    if (this.tutStep === 2) { const sf = this.surfaceUnder(p.x, p.y); if (sf && !sf.ground && this.onGround(p)) { this.tutStep = 3; this.mobs.forEach((m) => { m.passive = false; }); this.ui.tutorial(this.ui.isTouch ? T('공격 버튼으로 몬스터를 처치하세요', 'Use the attack button to defeat monsters') : KB.label('atk') + T(' 키로 기본 공격! 몬스터를 처치하세요', ' to attack! Defeat the monsters')); } }
    if (this.tutStep >= 1 && this.tutStep <= 3 && this.tutKills >= 1 && !this.tutExpShown) { this.tutExpShown = true; this.ui.tutorial(T('몬스터를 처치하면 경험치를 획득합니다', 'Defeating monsters gives you EXP')); }
    if (this.tutStep >= 1 && this.tutStep < 50 && S.level >= 2 && !this.cut) { this.tutStep = 50; this.mobs.forEach((m) => { m.passive = false; }); this.skillEvent(); }
    if (this.tutStep === 60 || (this.tutStep === 50 && this.qT && t > this.qT)) { this.tutStep = 99; this.ui.tutorial(null); }
    // 마을 중간 대사
    if (this.R.key === 'village' && this.huntOn && !S.flags.c2mid && S.regionKills.village >= 20 && !this.cut) { S.flags.c2mid = true; this.say(D.c2mid); }
    // 궁극기 해금 이벤트
    if (this.R.key === 'castle' && !S.ultUnlocked && S.level >= 18 && !this.cut && !this.bossActive && this.huntOn) this.ultEvent();
    // 보스 등장
    if (this.huntOn && !this.bossActive && this.huntDone() && p.x > ARX + 120 && !this.cut) this.startBoss(false);
    if (this.huntOn && !this.bossActive && this.huntDone() && !this.arrowShown) { this.arrowShown = true; this.updateObjective(); this.ui.banner('toast', T('목표 달성! 오른쪽 끝에서 보스가 기다립니다 ▶', 'Goal complete! The boss awaits at the far right ▶')); }
    // 잡담
    if (this.huntOn && !this.cut && !this.bossActive && t > this.chatT) { this.chatT = t + rnd(22000, 32000); const c = pick(CHATTER); const f = this.F[c[0] - 1]; if (!f.busy) this.bubble(f, c[1], c[2]); }
  }

  // ========================================================== 스토리 흐름
  async intro() {
    const R = this.R; const S = G.state; const p = this.player; const cam = this.cameras.main;
    this.cut = true; this.frozen = true;
    if (R.key === 'forest') {
      if (!S.flags.woke) {
        p.anims.stop(); p.setFrame(17); p.x = 330; p.body.reset(330, R.ground - 1);
        const spots = [250, 290, 390, 430];
        this.F.forEach((f, i) => { f.busy = true; f.cutHop = true; f.spr.setPosition(spots[i], R.ground).setFlipX(spots[i] > 330); f.spr.play('soong_idle'); });
        cam.fadeIn(1400, 0, 0, 0);
        await this.wait(1500);
        await this.say(D.wake1);
        const f3 = this.F[2]; this.tweens.add({ targets: f3.spr, x: 360, y: R.ground - 18, duration: 200, yoyo: true });
        await this.wait(400);
        p.setFrame(16); await this.wait(300); p.setFrame(9);
        await this.say(D.wake2);
        p.play('yuna_idle');
        await this.say(D.wake3);
        this.F.forEach((f, i) => { f.spr.play('soong_win'); this.tweens.add({ targets: f.spr, y: R.ground - 26, duration: 200, yoyo: true, repeat: 2, delay: i * 90 }); });
        Sound.voice('m3', 1.05, 1, true) || Sound.sfx('soong');
        await this.wait(700);
        this.ui.banner('title');
        await this.wait(3700);
        this.F.forEach((f) => { f.busy = false; f.cutHop = false; });
        S.flags.woke = true; G.save();
      } else cam.fadeIn(600);
      this.ui.banner('chapter', 'CHAPTER 1', DATA.REGIONS.forest.name);
      await this.wait(2300);
      await this.say(D.c1a);
      // 숭숭 2호가 바나나를 향해 달려간다
      const bx = p.x + 400;
      const ban = this.add.image(bx, R.ground, 'banana').setOrigin(0.5, 1).setDepth(4).setScale(1.2);
      const f2 = this.F[1]; f2.busy = true; f2.spr.setFlipX(false); f2.spr.play('soong_run');
      this.tweens.add({ targets: f2.spr, x: bx - 24, duration: 900 });
      await this.wait(600);
      await this.say(D.c1b);
      const m0 = this.spawnMob('slime', bx + 60, this.surfaces[0], { passive: true, tut: true, exp: 7 });
      Sound.sfx('warn');
      await this.wait(600);
      f2.spr.setFlipX(true); f2.spr.play('soong_run'); f2.spr.setTint(0xffd0d0);
      this.tweens.add({ targets: f2.spr, x: p.x - 40, duration: 700, onComplete: () => { f2.spr.clearTint(); f2.busy = false; } });
      this.tweens.add({ targets: ban, alpha: 0, duration: 400, onComplete: () => ban.destroy() });
      await this.wait(500);
      await this.say(D.c1c);
      // 튜토리얼
      const P0 = R.platforms[0];
      this.spawnMob('slime', (P0.x0 + P0.x1) / 2, P0, { passive: true, tut: true, exp: 7 });
      this.spawnMob('slime', bx + 200, this.surfaces[0], { passive: true, tut: true, exp: 7 });
      this.tutKills = 0; this.tutX = p.x; this.tutStep = 1;
      this.ui.tutorial(this.ui.isTouch ? T('◀ ▶ 버튼으로 좌우로 이동하세요', 'Use the ◀ ▶ buttons to move') : T('← → 방향키로 좌우로 이동하세요', 'Use the ← → arrow keys to move'));
      this.ui.setObjective(T('튜토리얼 : 숭숭 숲에 적응하기', 'Tutorial: Getting used to the forest'));
      this.cut = false; this.frozen = false;
      G.state.phase = 'intro';
      return;
    }
    if (R.key === 'village') {
      cam.fadeIn(700);
      this.ui.banner('chapter', 'CHAPTER 2', DATA.REGIONS.village.name);
      await this.wait(2300);
      await this.say(D.c2a);
      cam.shake(300, 0.006); Sound.sfx('warn');
      for (let i = 0; i < 4; i++) { const x = p.x + 260 + i * 110; this.spawnMob('bsoong', x, this.surfaces[0], {}); await this.wait(180); }
      await this.wait(500);
      await this.say(D.c2b);
    }
    if (R.key === 'castle') {
      cam.fadeIn(900);
      this.ui.banner('chapter', 'CHAPTER 3', DATA.REGIONS.castle.name);
      await this.wait(2300);
      await this.say(D.c3a);
    }
    this.cut = false; this.frozen = false;
    this.startHunt();
  }
  async skillEvent() {
    this.ui.tutorial(T('레벨이 오르면 새로운 분신술을 사용할 수 있습니다', 'Level up to unlock new Clone Arts'));
    await this.wait(1800);
    await this.say(D.c1skill);
    const S = G.state; S.flags.q = true; if (!S.unlocked.includes('q')) S.unlocked.push('q');
    const f = this.F[0]; const p = this.player;
    this.cut = true;
    this.poof(f.spr.x, f.spr.y - 20, 2); this.pGold.explode(30, p.x, p.y - 30); this.cameras.main.flash(250, 255, 230, 150);
    this.ui.banner('unlock', SKILLS[1]);
    await this.wait(800); this.cut = false;
    await this.say(D.c1skill2);
    this.ui.tutorial(this.ui.isTouch ? T('Q 버튼으로 숭숭 러시를 사용해 보세요!', 'Try Soong Rush with the Q button!') : T(KB.label('q') + ' 키로 숭숭 러시를 사용해 보세요!', 'Press ' + KB.label('q') + ' to try Soong Rush!'));
    this.qT = this.time.now + 12000;
    if (!this.huntOn) this.startHunt();
  }
  async ultEvent() {
    const S = G.state; S.ultUnlocked = true; G.save();
    const p = this.player; this.cut = true; this.frozen = true; p.setVelocityX(0);
    this.F.forEach((f, i) => { f.busy = true; this.poof(f.spr.x, f.spr.y - 20, 1.4); f.spr.setPosition(p.x + [-70, -40, 40, 70][i], p.y).setFlipX(i >= 2); f.spr.play('soong_idle'); });
    await this.say(D.c3ult);
    Sound.sfx('ult');
    this.posing = true; p.anims.stop(); p.setFrame(18);
    const c = this.add.image(p.x, p.y - 4, 'circle').setDepth(2).setScale(0.2).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: c, scale: 2.4, angle: 0, duration: 700, ease: 'Back.out' });
    this.F.forEach((f) => f.spr.play('soong_win'));
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 160, () => { (i % 2 ? this.pGold : this.pPurple).explode(24, p.x + rnd(-60, 60), p.y - rnd(10, 80)); });
    this.cameras.main.flash(500, 255, 210, 120); this.cameras.main.shake(600, 0.008);
    this.ui.banner('ult');
    await this.wait(3000);
    this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() });
    this.posing = false; this.ult = 100;
    this.F.forEach((f, i) => this.freeF(f, i * 80));
    this.cut = false; this.frozen = false;
    this.ui.banner('toast', (this.ui.isTouch ? T('★ 버튼', '★ button') : KB.label('a') + T(' 키', ' key')) + T(' : 궁극기 (게이지 100%일 때)', ': Ultimate (when the gauge is 100%)'));
  }

  // ========================================================== 보스
  async startBoss(retry) {
    if (this.bossActive) return;
    this.bossActive = true; this.huntOn = false; G.state.phase = 'boss'; G.save();
    if (this.spawnEv) this.spawnEv.remove();
    this.mobs.forEach((m) => { if (m.alive) { m.alive = false; this.poof(m.spr.x, m.spr.y - 14, 1.4); m.spr.destroy(); } }); this.mobs = [];
    const cam = this.cameras.main; cam.setBounds(ARX, 0, 960, 540);
    this.physics.world.setBounds(ARX, -600, 960, 540 + 600);
    if (this.player.x < ARX + 40) this.player.x = ARX + 60;
    this.ui.setObjective(T('보스를 쓰러뜨리세요!', 'Defeat the boss!'));
    this.ui.tutorial(null);
    const R = this.R; const def = BOSSES[R.boss];
    this.cut = true; this.frozen = true; this.player.setVelocityX(0);
    Sound.bgm('boss');
    let dark = null;
    if (R.key === 'castle' && !retry) {
      dark = this.add.rectangle(ARX, 0, 960, 540, 0x05020a, 0).setOrigin(0).setDepth(15);
      this.tweens.add({ targets: dark, fillAlpha: 0.78, duration: 1200 });
      await this.wait(1200);
    }
    this.ui.banner('warning', def.name);
    await this.wait(1400);
    const b = this.makeBoss(def, ARX + 720);
    if (dark) { b.spr.setTintFill(0x000000); b.spr.setDepth(16); b.spr.setAlpha(0); this.tweens.add({ targets: b.spr, alpha: 1, duration: 1400 }); }
    await this.wait(1300);
    if (!retry) {
      if (R.key === 'forest') {
        await this.say(D.c1boss);
        const f = this.F[2]; f.busy = true; const s = f.spr; s.setFlipX(false); s.play('soong_run');
        await new Promise((r) => this.tweens.add({ targets: s, x: b.spr.x - 90, duration: 700, onComplete: r }));
        Sound.sfx('hit'); this.spark(s.x + 20, s.y - 20, 2); s.play('soong_hurt'); cam.shake(150, 0.008);
        await new Promise((r) => this.tweens.add({ targets: s, x: this.player.x + 30, duration: 650, ease: 'Quad.out', onUpdate: (tw) => { s.y = R.ground - Math.sin(tw.progress * Math.PI) * 90; s.angle = -tw.progress * 360; }, onComplete: r }));
        s.angle = 0; s.setFrame(17); await this.wait(500);
        await this.say(D.c1boss2);
        f.busy = false;
      } else if (R.key === 'village') {
        await this.say(D.c2boss);
      } else {
        await this.say(D.c3boss);
        this.tweens.add({ targets: dark, fillAlpha: 0, duration: 800, onComplete: () => dark.destroy() });
        b.spr.clearTint(); b.spr.setTint(b.tint); b.spr.setDepth(5);
        cam.flash(400, 160, 60, 220);
        await this.wait(600);
        const p = this.player;
        this.F.forEach((f, i) => { f.busy = true; this.poof(f.spr.x, f.spr.y - 20, 1.4); f.spr.setPosition(p.x + [-60, -30, 30, 60][i], p.y).setFlipX(false); f.spr.play('soong_idle'); });
        await this.say(D.c3boss2);
        this.F.forEach((f, i) => this.freeF(f, i * 70));
      }
    } else if (dark) dark.destroy();
    if (R.key === 'castle' && retry) { b.spr.clearTint(); b.spr.setTint(b.tint); }
    this.ui.bossShow(def.name);
    this.cut = false; this.frozen = false;
    b.hittable = true;
    this.bossLoop();
    if (def === BOSSES.dark) { this.supportEv = this.time.addEvent({ delay: 30000, loop: true, callback: () => this.bananaSupport() }); }
  }
  makeBoss(def, x) {
    const fr = FR[def.tex];
    const s = this.physics.add.sprite(x, -80, def.tex, 0).setDepth(5).setScale(def.scale);
    s.setOrigin(0.5, fr.oy / fr.fh); s.body.setSize(def.bw, def.bh).setOffset((fr.fw - def.bw) / 2, fr.oy - def.bh);
    s.setCollideWorldBounds(true); s.setFlipX(true);
    this.physics.add.collider(s, this.solids[0]);
    s.play(def.tex + '_idle');
    const tint = def === BOSSES.shadow ? 0xd8b0ff : def === BOSSES.dark ? 0xffffff : 0xffffff;
    const b = this.boss = { spr: s, def, hp: def.hp, maxHp: def.hp, alive: true, isBoss: true, state: 'idle', dir: -1, tint, phase: 1, hittable: false, vuln: false };
    s.setTint(tint);
    s.mob = b;
    if (def !== BOSSES.giant) { b.aura = this.add.particles(0, 0, 'px', { follow: s, followOffset: { x: 0, y: -60 }, speed: { min: 10, max: 40 }, angle: { min: 240, max: 300 }, lifespan: 900, scale: { start: 2, end: 0 }, alpha: { start: 0.7, end: 0 }, tint: def === BOSSES.dark ? [0x2a0a40, 0x8a2ad8, 0xff4ad8] : [0x3a1a5a, 0x8a5ad0], frequency: def === BOSSES.dark ? 40 : 80, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-50, -50, 100, 100) } }).setDepth(4); }
    this.time.delayedCall(300, () => { this.cameras.main.shake(250, 0.012); Sound.sfx('boom'); this.pDust.explode(30, s.x, this.R.ground); });
    return b;
  }
  updateBoss(t, dt) {
    const b = this.boss; const s = b.spr; const p = this.player;
    if (this.frozen) { s.setVelocityX(0); return; }
    if (b.state === 'idle' && !b.finaleLock) {
      const dx = p.x - s.x; b.dir = Math.sign(dx) || b.dir;
      const sp = b.def === BOSSES.giant ? 50 : b.def === BOSSES.shadow ? 80 : 90 * (b.phase === 3 ? 1.3 : 1);
      if (Math.abs(dx) > 120) s.setVelocityX(b.dir * sp); else s.setVelocityX(0);
      if (b.def.kind === 'soong') s.play(b.def.tex + (Math.abs(dx) > 120 ? '_walk' : '_idle'), true);
      s.setFlipX(b.dir < 0);
    }
    if (b.state === 'dash') { s.setVelocityX(b.dir * b.dashV); if ((t / 40 | 0) % 2) this.after(s, b.def === BOSSES.giant ? 0xffd94a : 0x8a4ad0, 220); if (s.x <= ARX + 70 || s.x >= MAP_W - 70) b.dashEnd = true; }
    if (b.state === 'stun') { s.setVelocityX(0); if (!b.stars || !b.stars.active) { b.stars = this.add.image(s.x, s.body.y - 10, 'star').setDepth(9); } b.stars.setPosition(s.x + Math.cos(t / 120) * 30, s.body.y - 14 + Math.sin(t / 120) * 6); }
    else if (b.stars) { b.stars.destroy(); b.stars = null; }
    if (b.def.kind === 'slime' && b.state === 'idle') { if (this.onGround(s)) { s.anims.stop(); s.setFrame((t / 300 | 0) % 2); } }
    // 접촉 피해
    if (b.state !== 'stun' && b.state !== 'down' && overlap(brect(s.body, 6), brect(p.body, 2))) this.hurtPlayer(b.def.atk * (b.state === 'dash' ? 1.3 : 0.9), s.x);
  }
  async bossLoop() {
    const b = this.boss;
    await this.bwait(900);
    while (b.alive) {
      if (this.dead) return;
      if (b.finaleLock) { await this.bwait(300); continue; }
      const k = b.def === BOSSES.giant ? pick(['dash', 'slam', 'slam', 'summon', 'dash']) : b.def === BOSSES.shadow ? pick(['sdash', 'sdash', 'boom', 'boom', 'fakes']) : this.darkPick();
      await this['bp_' + k]();
      if (!b.alive || this.dead) return;
      b.state = 'idle'; b.vuln = false;
      const cool = b.def === BOSSES.dark ? (b.phase === 3 ? rnd(450, 800) : rnd(800, 1300)) : rnd(1100, 1800);
      await this.bwait(cool);
      if (b.def === BOSSES.dark && b.phase === 3 && b.alive && !b.finaleLock && Math.random() < 0.5) { await this['bp_' + this.darkPick()](); b.state = 'idle'; await this.bwait(400); }
    }
  }
  darkPick() {
    const b = this.boss;
    const p1 = ['dash', 'slam', 'swipe']; const p2 = ['fakes2', 'bullets', 'boom', 'bullets']; const p3 = ['full'];
    let pool = p1.slice(); if (b.phase >= 2) pool = pool.concat(p2); if (b.phase >= 3) { pool = pool.concat(p2); if (Math.random() < 0.28 && this.time.now > (b.fullT || 0)) { b.fullT = this.time.now + 14000; return 'full'; } }
    return pick(pool);
  }
  warn(type, x, y, w, h, ms) { const o = { type, x, y, w, h, left: ms }; this.warns.push(o); Sound.sfx('tele'); return o; }
  // --- 공통 패턴
  async bp_dash() {
    const b = this.boss; const s = b.spr; const p = this.player; const gy = this.R.ground;
    b.state = 'tele'; s.setVelocityX(0); b.dir = Math.sign(p.x - s.x) || -1; s.setFlipX(b.dir < 0);
    const x0 = b.dir > 0 ? s.x : ARX + 20; const x1 = b.dir > 0 ? MAP_W - 20 : s.x;
    this.warn('rect', x0, gy - 70, x1 - x0, 70, 800);
    if (b.def.kind === 'soong') { s.anims.stop(); s.setFrame(12); } else this.tweens.add({ targets: s, scaleY: b.def.scale * 0.85, duration: 300, yoyo: true });
    await this.bwait(800); if (!b.alive) return;
    b.state = 'dash'; b.dashV = b.def === BOSSES.giant ? 560 : 640 * (b.phase === 3 ? 1.2 : 1); b.dashEnd = false;
    if (b.def.kind === 'soong') s.setFrame(14);
    Sound.sfx('rush');
    let tt = 0; while (b.alive && !b.dashEnd && tt < 1500) { await this.bwait(50); tt += 50; }
    s.setVelocityX(0); this.cameras.main.shake(150, 0.008); this.pDust.explode(20, s.x, gy);
    b.state = 'rec'; if (b.def.kind === 'soong') s.play(b.def.tex + '_idle');
    if (b.def === BOSSES.giant) { await this.groggy(1500); return; }
    await this.bwait(450);
  }
  // 거대 바나나 슬라임: 큰 공격 뒤 어지러워하는 공략 타이밍 (받는 피해 1.5배)
  async groggy(ms) {
    const b = this.boss; if (!b.alive) return;
    b.state = 'stun'; b.vuln = true; b.spr.setVelocityX(0);
    this.floatText(b.spr.x, b.spr.body.y - 30, T('어질어질~ 지금이 기회!', 'Dizzy~ Now\'s your chance!'), '#9fe8ff', 16);
    this.tweens.add({ targets: b.spr, angle: { from: -6, to: 6 }, duration: 180, yoyo: true, repeat: Math.floor(ms / 360) - 1, onComplete: () => b.spr.setAngle(0) });
    await this.bwait(ms); b.vuln = false; b.spr.setAngle(0);
  }
  async bp_slam() {
    const b = this.boss; const s = b.spr; const p = this.player; const gy = this.R.ground;
    b.state = 'tele'; s.setVelocityX(0);
    const tx = Phaser.Math.Clamp(p.x, ARX + 100, MAP_W - 100);
    this.warn('circle', tx, gy, 260, 34, 1100);
    if (b.def.kind === 'soong') { s.anims.stop(); s.setFrame(9); }
    await this.bwait(250); if (!b.alive) return;
    b.state = 'air';
    if (b.def.kind === 'soong') s.setFrame(10); else s.setFrame(2);
    const T = 0.9; s.setVelocity((tx - s.x) / T, -(1400 * T / 2));
    Sound.sfx('jump');
    await this.bwait(300);
    let tt = 0; while (b.alive && !this.onGround(s) && tt < 2000) { await this.bwait(30); tt += 30; }
    if (!b.alive) return;
    s.setVelocityX(0); if (b.def.kind === 'soong') s.setFrame(11); else s.setFrame(1);
    Sound.sfx('smash'); this.cameras.main.shake(300, 0.016); this.pDust.explode(40, s.x, gy);
    if (Math.abs(this.player.x - s.x) < 130 && this.onGround(this.player)) this.hurtPlayer(b.def.atk * 1.4, s.x);
    [-1, 1].forEach((d) => { const w = this.add.image(s.x + d * 50, gy, 'wave').setOrigin(0.5, 1).setDepth(7).setFlipX(d < 0).setScale(1.3, 1.6); this.hazards.push({ spr: w, vx: d * 330, vy: 0, life: 2200, dmg: b.def.atk, kind: 'wave' }); });
    b.state = 'rec';
    if (b.def === BOSSES.giant) { await this.bwait(300); await this.groggy(1300); return; }
    await this.bwait(600);
  }
  async bp_summon() {
    const b = this.boss; const s = b.spr;
    if (this.mobs.filter((m) => m.alive).length >= 4) return this.bp_slam();
    b.state = 'tele'; s.setVelocityX(0);
    this.tweens.add({ targets: s, scaleX: b.def.scale * 1.15, duration: 160, yoyo: true, repeat: 2 });
    await this.bwait(600); if (!b.alive) return;
    for (let i = 0; i < 3; i++) { const x = Phaser.Math.Clamp(s.x + (i - 1) * 140, ARX + 60, MAP_W - 60); this.spawnMob('mini', x, this.surfaces[0], { mini: true, exp: 0, bounds: { x0: ARX + 30, x1: MAP_W - 30 } }); }
    b.state = 'rec'; await this.bwait(400);
  }
  async bp_sdash() {
    const b = this.boss; await this.bp_dash(); if (!b.alive) return;
    b.state = 'stun'; b.vuln = true; b.spr.anims.stop(); b.spr.setFrame(16);
    this.floatText(b.spr.x, b.spr.body.y - 30, T('무방비! 지금이 기회!', 'Defenseless! Now\'s your chance!'), '#9fe8ff', 16);
    await this.bwait(1700); b.vuln = false;
  }
  async bp_boom() {
    const b = this.boss; const s = b.spr; const p = this.player; const gy = this.R.ground;
    b.state = 'tele'; s.setVelocityX(0); if (b.def.kind === 'soong') { s.anims.stop(); s.setFrame(18); }
    const n = b.def === BOSSES.dark ? 4 : 3; const xs = [];
    for (let i = 0; i < n; i++) xs.push(Phaser.Math.Clamp(p.x + (i - (n - 1) / 2) * 170 + rnd(-20, 20), ARX + 70, MAP_W - 70));
    xs.forEach((x) => this.warn('circle', x, gy - 70, 150, 150, 1000));
    await this.bwait(1000); if (!b.alive) return;
    Sound.sfx('boom'); this.cameras.main.shake(260, 0.012);
    xs.forEach((x) => {
      this.pPurple.explode(30, x, gy - 60); this.spark(x, gy - 60, 4, 0xc07aff);
      const c = this.add.circle(x, gy - 70, 20, 0xb05af0, 0.8).setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: c, radius: 80, alpha: 0, duration: 400, onComplete: () => c.destroy() });
      if (overlap({ x: x - 70, y: gy - 150, w: 140, h: 152 }, brect(p.body))) this.hurtPlayer(b.def.atk * 1.3, x);
    });
    if (b.def === BOSSES.shadow) { b.state = 'stun'; b.vuln = true; b.spr.setFrame(16); this.floatText(s.x, s.body.y - 30, T('무방비!', 'Defenseless!'), '#9fe8ff', 16); await this.bwait(1300); b.vuln = false; }
    else { b.state = 'rec'; await this.bwait(300); }
  }
  async bp_fakes() { return this.fakes('fake'); }
  async bp_fakes2() { return this.fakes('fake2'); }
  async fakes(key) {
    const b = this.boss; const s = b.spr;
    if (this.mobs.filter((m) => m.alive).length >= 3) return this.bp_boom();
    b.state = 'tele'; s.setVelocityX(0); s.anims.stop(); s.setFrame(18);
    this.floatText(s.x, s.body.y - 20, T('숭숭숭!!', 'Soong soong soong!!'), '#e0a8ff', 22);
    await this.bwait(700); if (!b.alive) return;
    for (let i = 0; i < 3; i++) { const x = Phaser.Math.Clamp(s.x + (i - 1) * 150, ARX + 60, MAP_W - 60); this.spawnMob(key, x, this.surfaces[0], { mini: true, exp: 0, bounds: { x0: ARX + 30, x1: MAP_W - 30 } }); }
    b.state = 'rec'; await this.bwait(500);
  }
  async bp_swipe() {
    const b = this.boss; const s = b.spr; const p = this.player; const gy = this.R.ground;
    if (Math.abs(p.x - s.x) > 260) return this.bp_dash();
    b.state = 'tele'; s.setVelocityX(0); b.dir = Math.sign(p.x - s.x) || -1; s.setFlipX(b.dir < 0); s.anims.stop(); s.setFrame(12);
    const x = b.dir > 0 ? s.x : s.x - 200;
    this.warn('rect', x, gy - 150, 200, 150, 550);
    await this.bwait(550); if (!b.alive) return;
    s.setFrame(14); Sound.sfx('smash'); this.cameras.main.shake(140, 0.01);
    this.spark(s.x + b.dir * 120, gy - 70, 3.5, 0xff6ad8);
    if (overlap({ x, y: gy - 150, w: 200, h: 152 }, brect(p.body))) this.hurtPlayer(b.def.atk * 1.2, s.x);
    b.state = 'rec'; await this.bwait(500);
  }
  async bp_bullets() {
    const b = this.boss; const s = b.spr; const p = this.player;
    b.state = 'tele'; s.setVelocityX(0); s.anims.stop(); s.setFrame(18);
    const vols = b.phase === 3 ? 3 : 2;
    for (let v = 0; v < vols; v++) {
      s.setTintFill(0xff8af0); await this.bwait(380); s.clearTint(); s.setTint(b.tint); if (!b.alive) return;
      const ox = s.x, oy = s.y - 110; const a0 = Math.atan2(p.y - 30 - oy, p.x - ox);
      for (let i = -2; i <= 2; i++) { const a = a0 + i * 0.22; const o = this.add.sprite(ox, oy, 'orb').setDepth(7).setScale(1.5).play('orb'); this.hazards.push({ spr: o, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 3000, dmg: b.def.atk, w: 20, h: 20, kind: 'orb' }); }
      Sound.sfx('shot');
      await this.bwait(300);
    }
    b.state = 'rec'; await this.bwait(400);
  }
  async bp_full() {
    const b = this.boss; const s = b.spr; const p = this.player;
    b.state = 'tele'; s.setVelocityX(0); s.anims.stop(); s.setFrame(18);
    this.ui.banner('phase', T('화면 전체 공격! 초록색 안전 구역으로!', 'Full-screen attack! Get to the green safe zone!'));
    const sw = 150; let sx = Phaser.Math.Clamp(p.x + pick([-1, 1]) * rnd(180, 320), ARX + 20, MAP_W - 20 - sw);
    const w = { type: 'full', sx, sw, left: 2000 }; this.warns.push(w); Sound.sfx('warn');
    await this.bwait(2000); if (!b.alive) return;
    this.cameras.main.flash(300, 255, 120, 220); this.cameras.main.shake(500, 0.02); Sound.sfx('boom');
    for (let i = 0; i < 10; i++) this.pPurple.explode(20, ARX + rnd(0, 960), rnd(100, 440));
    if (!(p.x > sx && p.x < sx + sw)) this.hurtPlayer(G.maxHp(G.state.level) * 0.45, s.x);
    b.state = 'rec'; await this.bwait(700);
  }
  // 페이즈가 바뀔 때 숭숭이들이 황금 바나나를 가져옴
  phaseGift() {
    this.time.delayedCall(900, () => {
      if (!this.boss || !this.boss.alive) return;
      const p = this.player; const x = Phaser.Math.Clamp(p.x + (this.boss.spr.x > p.x ? -110 : 110), ARX + 50, MAP_W - 50);
      this.dropBanana(x, this.R.ground, true, true);
      this.ui.banner('toast', T('숭숭이들이 황금 바나나를 가져왔어요! (체력 30% 회복)', 'The Soongs brought a golden banana! (30% HP restored)'));
      Sound.voice('m3', 1.05, 1, true);
    });
  }
  bossHpCheck() {
    const b = this.boss; if (!b || !b.alive || b.def !== BOSSES.dark) return;
    const r = b.hp / b.maxHp;
    if (b.phase === 1 && r <= 0.7) { b.phase = 2; this.ui.banner('phase', 'PHASE 2'); this.cameras.main.shake(400, 0.01); Sound.sfx('warn'); }
    if (b.phase === 2 && r <= 0.3) { b.phase = 3; this.ui.banner('phase', T('PHASE 3 — 분노!', 'PHASE 3 — RAGE!')); this.cameras.main.shake(500, 0.014); Sound.sfx('warn'); b.tint = 0xffb0d0; b.spr.setTint(b.tint); this.phaseGift(); }
    if (!b.finaleLock && !this.finale && r <= 0.1) this.finaleSeq();
  }
  async finaleSeq() {
    const b = this.boss; this.finale = true; b.finaleLock = true; b.hp = Math.max(1, Math.round(b.maxHp * 0.1));
    b.state = 'down'; b.spr.setVelocity(0, 0); b.spr.anims.stop(); b.spr.setFrame(17);
    this.warns = []; this.hazards.forEach((h) => h.spr.destroy()); this.hazards = [];
    this.mobs.forEach((m) => { if (m.alive) { m.alive = false; this.poof(m.spr.x, m.spr.y - 14); m.spr.destroy(); } }); this.mobs = [];
    if (!G.state.ultUnlocked) G.state.ultUnlocked = true;
    this.ult = 100;
    await this.wait(400);
    await this.say(D.c3final);
    this.frozen = true;
    this.ui.tutorial(this.ui.isTouch ? T('★ 궁극기 버튼을 눌러 끝내세요!', 'Press the ★ ultimate button to finish it!') : KB.label('a') + T(' 키 : 궁극기로 끝내세요!', ': finish it with your ultimate!'));
  }
  async bossDie() {
    const b = this.boss; if (!b.alive) return; b.alive = false; b.hittable = false;
    const s = b.spr; s.body.enable = false; this.frozen = true; this.cut = true; if (this.supportEv) { this.supportEv.remove(); this.supportEv = null; }
    this.ui.tutorial(null); this.ui.bossHide();
    this.warns = []; this.hazards.forEach((h) => h.spr.destroy()); this.hazards = [];
    this.mobs.forEach((m) => { if (m.alive) { m.alive = false; this.poof(m.spr.x, m.spr.y - 14); m.spr.destroy(); } }); this.mobs = [];
    if (b.stars) b.stars.destroy(); if (b.aura) b.aura.stop();
    Sound.stopBgm();
    this.player.setVelocityX(0);
    for (let i = 0; i < 8; i++) this.time.delayedCall(i * 160, () => { this.spark(s.x + rnd(-60, 60), s.y - rnd(20, 140), 3, i % 2 ? 0xffffff : 0xffd94a); Sound.sfx('boom'); this.cameras.main.shake(140, 0.01); s.setTintFill(i % 2 ? 0xffffff : 0xff8ad8); });
    await this.wait(1400);
    this.cameras.main.flash(500, 255, 255, 255);
    this.addExp(b.def.exp); this.floatText(s.x, s.y - 160, '+' + b.def.exp + ' EXP', '#fff3a0', 22);
    G.state.kills++;
    if (this.R.key === 'castle') { await this.endingSeq(); return; }
    this.pGold.explode(60, s.x, s.y - 60); this.pPurple.explode(40, s.x, s.y - 60);
    this.tweens.add({ targets: s, alpha: 0, scaleX: 0.2, scaleY: 0.2, duration: 700, onComplete: () => s.destroy() });
    await this.wait(800);
    Sound.bgm(this.R.bgm);
    // 결정 등장
    const cr = this.add.sprite(s.x, this.R.ground - 160, this.R.crystal).setDepth(9).setScale(0).play(this.R.crystal);
    Sound.sfx('crystal');
    this.tweens.add({ targets: cr, scale: 2, duration: 600, ease: 'Back.out' });
    this.tweens.add({ targets: cr, y: cr.y - 10, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const glow = this.add.circle(cr.x, cr.y, 40, 0xffffff, 0.25).setDepth(8).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, scale: 1.6, alpha: 0.05, duration: 700, yoyo: true, repeat: -1 });
    this.player.anims.stop(); this.player.setFrame(18); this.posing = true;
    this.F.forEach((f) => { if (!f.busy) f.spr.play('soong_win'); }); Sound.voice('m3', 1.05, 1, true);
    if (this.R.key === 'village') { this.cameras.main.flash(800, 255, 220, 160); }
    await this.say(this.R.key === 'forest' ? D.c1clear : D.c2clear);
    // 획득
    this.tweens.killTweensOf(cr); glow.destroy();
    await new Promise((r) => this.tweens.add({ targets: cr, x: this.player.x, y: this.player.y - 40, scale: 0.6, duration: 600, ease: 'Quad.in', onComplete: r }));
    cr.destroy(); this.pGold.explode(30, this.player.x, this.player.y - 40);
    G.state.crystals = Math.max(G.state.crystals, this.R.chapter);
    await this.say(this.R.key === 'forest' ? D.c1clear2 : D.c2clear2);
    this.posing = false;
    G.state.region = this.R.next; G.state.phase = 'intro'; G.save();
    // 포털 활성화
    const px = MAP_W - 110;
    this.portal = this.add.sprite(px, this.R.ground + 2, 'portal').setOrigin(0.5, 1).setDepth(3).setScale(0).play('portal');
    this.tweens.add({ targets: this.portal, scale: 1.6, duration: 600, ease: 'Back.out' });
    Sound.sfx('portal');
    this.ui.setObjective(this.ui.isTouch ? T('포털로 이동 후 ▲ 버튼을 누르세요', 'Go to the portal and press ▲') : T('포털로 이동 후 ' + KB.label('up') + ' 키를 누르세요', 'Go to the portal and press ' + KB.label('up')));
    this.ui.banner('toast', T('다음 지역 포털 활성화!', 'Portal to the next area is open!'));
    this.frozen = false; this.cut = false;
  }
  portalNear() { return this.portal && Math.abs(this.player.x - this.portal.x) < 44 && Math.abs(this.player.y - this.portal.y) < 30; }
  usePortal() {
    if (this.leaving) return; this.leaving = true; this.cut = true; this.frozen = true;
    Sound.sfx('portal'); this.player.setVelocity(0, 0);
    this.tweens.add({ targets: this.player, alpha: 0, scale: 0.4, duration: 600 });
    this.F.forEach((f) => this.tweens.add({ targets: f.spr, alpha: 0, x: this.portal.x, duration: 500 }));
    this.cameras.main.fadeOut(800, 255, 255, 255);
    this.time.delayedCall(850, () => this.scene.restart({ region: this.R.next, phase: 'intro' }));
  }
  async endingSeq() {
    const b = this.boss; const s = b.spr; const p = this.player; const gy = this.R.ground;
    this.pPurple.explode(80, s.x, s.y - 80); this.pDark.explode(60, s.x, s.y - 80);
    if (b.aura) b.aura.destroy();
    Sound.bgm('ending');
    await new Promise((r) => this.tweens.add({ targets: s, scaleX: 1.2, scaleY: 1.2, alpha: 0.3, duration: 1000, onComplete: r }));
    s.destroy();
    this.cameras.main.flash(600, 255, 255, 255);
    const gx = Math.min(s.x, MAP_W - 260);
    const gd = this.add.sprite(gx, gy, 'soong', 0).setOrigin(0.5, 62 / 64).setDepth(5).setScale(1.2).play('soong_idle').setFlipX(true);
    const crown = this.add.image(gx, gy - 66, 'crown').setDepth(6);
    this.tweens.add({ targets: crown, y: gy - 70, duration: 600, yoyo: true, repeat: -1 });
    p.anims.stop(); p.setFrame(0); this.posing = true; p.setFlipX(gx < p.x);
    await this.wait(900);
    await this.say(D.end1);
    // 마지막 결정
    const cr = this.add.sprite(gx, gy - 120, 'crystal_p').setDepth(9).setScale(0).play('crystal_p');
    this.tweens.add({ targets: cr, scale: 2, duration: 500, ease: 'Back.out' }); Sound.sfx('crystal');
    await this.wait(900);
    await new Promise((r) => this.tweens.add({ targets: cr, x: p.x, y: p.y - 40, scale: 0.6, duration: 600, ease: 'Quad.in', onComplete: r }));
    cr.destroy(); G.state.crystals = 3; this.pGold.explode(30, p.x, p.y - 40);
    await this.say(D.end2);
    // 세 개의 결정이 빛나며 차원의 문이 열린다
    const portX = 2 * DATA.SEG + 1965 * KS, portY = 390 * KS;
    const cs = ['crystal_g', 'crystal_o', 'crystal_p'].map((k) => this.add.sprite(p.x, p.y - 60, k).setDepth(9).setScale(1.6).play(k));
    const st = this.time.now;
    const orbit = this.time.addEvent({ delay: 16, loop: true, callback: () => { const tt = (this.time.now - st) / 1000; const cx = Phaser.Math.Linear(p.x, portX, Math.min(1, tt / 2)); const cy = Phaser.Math.Linear(p.y - 60, portY, Math.min(1, tt / 2)); cs.forEach((c, i) => c.setPosition(cx + Math.cos(tt * 3 + i * 2.09) * 70, cy + Math.sin(tt * 3 + i * 2.09) * 70)); } });
    await this.wait(2200);
    const pg = this.add.ellipse(portX, portY, 60, 80, 0xe8c0ff, 0).setDepth(2).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: pg, width: 230, height: 290, fillAlpha: 0.55, duration: 900, ease: 'Back.out' });
    this.tweens.add({ targets: pg, fillAlpha: 0.25, duration: 500, yoyo: true, repeat: -1, delay: 900 });
    const rays = this.time.addEvent({ delay: 120, loop: true, callback: () => { this.pPurple.explode(6, portX + rnd(-100, 100), portY + rnd(-130, 130)); this.pGold.explode(2, portX + rnd(-90, 90), portY + rnd(-120, 120)); } });
    this.events.once('shutdown', () => rays.remove());
    Sound.sfx('portal'); this.cameras.main.flash(500, 220, 170, 255); this.cameras.main.shake(500, 0.006);
    await this.wait(1200);
    orbit.remove(); cs.forEach((c) => this.tweens.add({ targets: c, alpha: 0, scale: 0, duration: 500, onComplete: () => c.destroy() }));
    this.F.forEach((f) => { f.busy = true; f.spr.play('soong_idle'); });
    await this.say(D.end3);
    this.F.forEach((f, i) => { f.spr.play('soong_win'); f.spr.setFlipX(true); this.tweens.add({ targets: f.spr, y: f.spr.y - 16, duration: 260, yoyo: true, repeat: -1, delay: i * 100 }); }); Sound.voice('m4', 1, 1, true);
    gd.play('soong_win');
    // 유나가 차원의 문으로 들어간다
    p.setFlipX(false); p.play('yuna_walk'); this.posing = true;
    this.cameras.main.stopFollow();
    await new Promise((r) => this.tweens.add({ targets: p, x: portX, duration: Math.max(400, (portX - p.x) * 6), onComplete: r }));
    p.anims.stop(); p.setFrame(19);
    this.tweens.add({ targets: p, alpha: 0, scale: 0.3, y: p.y - 40, duration: 900 });
    Sound.sfx('portal');
    await this.wait(700);
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    await this.wait(1300);
    G.state.region = 'ending'; G.save();
    this.scene.start('Story', { mode: 'epilogue' });
  }
}
