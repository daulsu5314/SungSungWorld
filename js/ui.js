// 숭숭 월드 - UI 씬 (HUD, 대화창, 스킬바, 모바일 조작, 메뉴)
class UIScene extends Phaser.Scene {
  constructor() { super({ key: 'UI' }); }
  create() {
    this.gs = null; this.mode = 'title'; this.paused = false; this.modalOpen = false; this.dialogOpen = false;
    this.isTouch = this.sys.game.device.input.touch && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
    this.input.addPointer(4);
    this.buildHud();
    this.buildSkillBar();
    this.buildMobile();
    this.buildDialog();
    this.buildPauseBtn();
    this.fx = this.add.container(0, 0).setDepth(50); // 배너 등
    this.setupKeys();
    this.setMode('title');
    window.addEventListener('blur', () => IN.clear());
  }

  // ------------------------------------------------ 모드 전환
  setMode(m) {
    this.mode = m;
    const game = m === 'game';
    this.hud.setVisible(game); this.pauseBtn.setVisible(game);
    this.skillBar.setVisible(game && !this.isTouch);
    this.mobile.setVisible(game && this.isTouch);
    this.bossBox.setVisible(false); this.tutBox.setVisible(false);
    this.closeDialog(); this.closeModal(); this.paused = false;
    this.fx.removeAll(true);
    if (this.deathBox) { this.deathBox.destroy(); this.deathBox = null; }
  }
  attach(scene) { this.gs = scene; }

  // ------------------------------------------------ 키보드
  setupKeys() {
    const kb = this.input.keyboard;
    kb.addCapture('LEFT,RIGHT,UP,DOWN,SPACE,TAB');
    kb.on('keydown', (e) => {
      Sound.unlock();
      const c = e.code; const wasd = KB.layout === 'wasd';
      const up = c === 'ArrowUp' || (wasd && c === 'KeyW'); const down = c === 'ArrowDown' || (wasd && c === 'KeyS');
      if (this.modalOpen) {
        if (up) this.events.emit('mnav', -1); else if (down) this.events.emit('mnav', 1);
        else if (c === 'Enter' || c === 'Space' || c === 'KeyX' || (wasd && c === 'KeyJ')) this.events.emit('mok'); else if (c === 'Escape') this.closeModal();
        return;
      }
      if (this.dialogOpen && !this.paused) {
        if (c === 'Enter' || c === 'Space' || c === 'KeyX' || c === 'KeyZ' || c === 'KeyA') this.advance();
        else if (c === 'Escape' || c === 'Tab') this.skipDialog();
        return;
      }
      if (this.deathBox) { if (c === 'Enter' || c === 'Space') this.deathBox.retry(); return; }
      if (up) this.events.emit('nav', 'up');
      if (down) this.events.emit('nav', 'down');
      if (c === 'Enter' || (this.mode !== 'game' && c === 'Space')) this.events.emit('nav', 'ok');
      if (c === 'Escape' && this.mode === 'game') { this.togglePause(); return; }
      const k = KB.map()[c]; if (k) IN.press(k);
    });
    kb.on('keyup', (e) => { const k = KB.map()[e.code]; if (k) IN.release(k); });
    this.input.on('pointerdown', () => Sound.unlock());
  }

  // ------------------------------------------------ HUD
  buildHud() {
    const c = this.hud = this.add.container(0, 0).setDepth(10);
    const g = this.add.graphics(); c.add(g);
    panel(g, 6, 6, 262, 92, 0x221636, 0.82);
    // 초상화 프레임
    g.fillStyle(0x1a1026, 1); g.fillRect(12, 12, 58, 58); g.fillStyle(0xf6d7e4, 1); g.fillRect(14, 14, 54, 54);
    const port = this.add.image(41, 14, 'p_yuna').setOrigin(0.5, 0).setCrop(0, 0, 65, 54);
    port.setScale(0.83); c.add(port);
    this.lvText = txt(this, 78, 12, T('유나', 'Yuna') + '  Lv.1', 16, '#ffffff', { fontFamily: FONTB }); c.add(this.lvText);
    this.bars = this.add.graphics(); c.add(this.bars);
    this.hpText = txt(this, 170, 34, '', 11, '#ffffff', { strokeThickness: 3 }).setOrigin(0.5, 0); c.add(this.hpText);
    this.expText = txt(this, 170, 52, '', 11, '#ffffff', { strokeThickness: 3 }).setOrigin(0.5, 0); c.add(this.expText);
    this.ultLbl = txt(this, 14, 76, T('궁극기', 'ULT'), 11, '#ffe14a', { strokeThickness: 3 }); c.add(this.ultLbl);
    // 상단 중앙
    const g2 = this.add.graphics(); c.add(g2);
    g2.fillStyle(0x120a1c, 0.62); g2.fillRect(W / 2 - 170, 6, 340, 50);
    this.regionText = txt(this, W / 2, 10, '', 16, '#ffe14a', { fontFamily: FONTB }).setOrigin(0.5, 0); c.add(this.regionText);
    this.objText = txt(this, W / 2, 33, '', 13, '#ffffff', { strokeThickness: 3 }).setOrigin(0.5, 0); c.add(this.objText);
    // 상단 오른쪽 : 결정
    const g3 = this.add.graphics(); c.add(g3);
    panel(g3, W - 214, 6, 160, 42, 0x221636, 0.82);
    this.crys = ['crystal_g', 'crystal_o', 'crystal_p'].map((k, i) => { const s = this.add.sprite(W - 196 + i * 30, 27, k, 0).setScale(0.85); c.add(s); return s; });
    this.crysText = txt(this, W - 72, 27, '0/3', 16, '#ffffff', { fontFamily: FONTB }).setOrigin(1, 0.5); c.add(this.crysText);
    // 콤보
    this.comboText = txt(this, W - 30, 170, '', 33, '#ffd94a', { fontFamily: FONTB, stroke: '#5a1e00', strokeThickness: 7 }).setOrigin(1, 0.5).setDepth(12);
    this.comboSub = txt(this, W - 30, 200, 'COMBO', 16, '#ffffff', { fontFamily: FONTB }).setOrigin(1, 0.5).setDepth(12);
    this.comboText.setVisible(false); this.comboSub.setVisible(false);
    // 보스 체력바
    const b = this.bossBox = this.add.container(0, 0).setDepth(11);
    const bg = this.add.graphics(); panel(bg, W / 2 - 280, 60, 560, 44, 0x1a0c22, 0.9, 0x0c0610, 0x8a2b5a); b.add(bg);
    this.bossName = txt(this, W / 2, 63, '', 13, '#ffd0e8', { fontFamily: FONTB }).setOrigin(0.5, 0); b.add(this.bossName);
    this.bossBar = this.add.graphics(); b.add(this.bossBar);
    this.bossPct = txt(this, W / 2 + 268, 63, '', 11, '#ffffff').setOrigin(1, 0); b.add(this.bossPct);
    b.setVisible(false);
    // 튜토리얼/안내
    const t = this.tutBox = this.add.container(W / 2, 128).setDepth(11);
    const tg = this.add.graphics(); t.add(tg); this.tutG = tg;
    this.tutText = txt(this, 0, 0, '', 16, '#9fe8ff', { fontFamily: FONTB }).setOrigin(0.5); t.add(this.tutText);
    t.setVisible(false);
  }
  setRegion(name, obj) { this.regionText.setText(name); this.objText.setText(obj || ''); }
  setObjective(s) { this.objText.setText(s); }
  tutorial(s) {
    if (!s) { this.tutBox.setVisible(false); return; }
    this.tutText.setText(s); const w = this.tutText.width + 40;
    this.tutG.clear(); panel(this.tutG, -w / 2, -20, w, 40, 0x10283a, 0.88, 0x0a1620, 0x3aa0d8);
    this.tutBox.setVisible(true); this.tutBox.setScale(0.9); this.tweens.add({ targets: this.tutBox, scale: 1, duration: 160, ease: 'Back.out' });
  }
  bossShow(name) { this.bossBox.setVisible(true); this.bossName.setText(name); }
  bossHide() { this.bossBox.setVisible(false); }

  update(t, dt) {
    const gs = this.gs;
    if (this.mode === 'game' && gs && gs.player && G.state) {
      const s = G.state; const L = s.level; const mhp = G.maxHp(L); const hp = Math.max(0, gs.hp);
      const g = this.bars; g.clear();
      const bar = (x, y, w, h, p, col, back) => { g.fillStyle(0x1a1026, 1); g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(back, 1); g.fillRect(x, y, w, h); g.fillStyle(col, 1); g.fillRect(x, y, Math.round(w * Phaser.Math.Clamp(p, 0, 1)), h); g.fillStyle(0xffffff, 0.25); g.fillRect(x, y, Math.round(w * Phaser.Math.Clamp(p, 0, 1)), 2); };
      bar(80, 34, 180, 12, hp / mhp, hp / mhp < 0.3 ? 0xff4a4a : 0xe8455a, 0x4a1a2a);
      const need = DATA.EXP[L]; bar(80, 52, 180, 10, L >= 20 ? 1 : s.exp / need, 0xffd23a, 0x4a3a12);
      const ult = gs.ult || 0; const full = ult >= 100;
      bar(60, 80, 200, 6, ult / 100, full ? ((t / 120 | 0) % 2 ? 0xffe14a : 0xd070ff) : 0xb05af0, 0x2a1a40);
      this.ultLbl.setColor(G.state.ultUnlocked ? '#ffe14a' : '#7d6e93');
      this.lvText.setText(T('유나', 'Yuna') + '  Lv.' + L);
      this.hpText.setText('HP ' + Math.ceil(hp) + ' / ' + mhp);
      this.expText.setText(L >= 20 ? 'EXP MAX' : 'EXP ' + (s.exp / need * 100).toFixed(1) + '%');
      this.crys.forEach((c, i) => { const on = s.crystals > i; c.setTint(on ? 0xffffff : 0x3a3048); if (on && !c.anims.isPlaying) c.play(c.texture.key); if (!on) c.stop(); });
      this.crysText.setText(s.crystals + '/3');
      // 콤보
      if (gs.combo >= 3 && t < gs.comboT) { this.comboText.setVisible(true).setText(gs.combo); this.comboSub.setVisible(true); }
      else { this.comboText.setVisible(false); this.comboSub.setVisible(false); }
      // 보스
      if (this.bossBox.visible && gs.boss) {
        const b = gs.boss; const p = Math.max(0, b.hp / b.maxHp); const bg = this.bossBar; bg.clear();
        bg.fillStyle(0x2a0a18, 1); bg.fillRect(W / 2 - 266, 82, 532, 14);
        bg.fillStyle(0xff3a6a, 1); bg.fillRect(W / 2 - 266, 82, Math.round(532 * p), 14);
        bg.fillStyle(0xffffff, 0.3); bg.fillRect(W / 2 - 266, 82, Math.round(532 * p), 3);
        if (b.def === DATA.BOSSES.dark) { bg.fillStyle(0xffe14a, 1); [0.7, 0.3, 0.1].forEach((q) => bg.fillRect(W / 2 - 266 + 532 * q - 1, 80, 2, 18)); }
        this.bossPct.setText((p * 100).toFixed(1) + '%');
      }
      this.updateSkills(t);
    }
  }

  refreshKeys() {
    (this.slots || []).forEach((sl) => sl.keyT.setText(KB.label(sl.s.id)));
    if (this.hintT) this.hintT.setText(KB.label('move') + T(' 이동  ', ' Move  ') + KB.label('updown') + T(' 로프/포털\nSpace 점프  ESC 일시정지', ' Rope/Portal\nSpace Jump  ESC Pause'));
  }
  // ------------------------------------------------ 스킬바 (PC)
  buildSkillBar() {
    const c = this.skillBar = this.add.container(0, 0).setDepth(10);
    const n = DATA.SKILLS.length; const sz = 48; const gap = 6; const tw = n * sz + (n - 1) * gap; const x0 = W / 2 - tw / 2; const y = H - sz - 8;
    const g = this.add.graphics(); c.add(g);
    g.fillStyle(0x120a1c, 0.7); g.fillRect(x0 - 10, y - 8, tw + 20, sz + 16);
    this.slots = DATA.SKILLS.map((s, i) => {
      const x = x0 + i * (sz + gap);
      const sg = this.add.graphics(); panel(sg, x, y, sz, sz, 0x2a1c40, 1); c.add(sg);
      const icon = this.add.image(x + sz / 2, y + sz / 2, 'icons', s.icon); c.add(icon);
      const ov = this.add.graphics(); c.add(ov);
      const key = txt(this, x + 4, y + 2, KB.label(s.id), 11, '#ffe14a', { strokeThickness: 3 }); c.add(key);
      const cd = txt(this, x + sz / 2, y + sz / 2, '', 16, '#ffffff', { fontFamily: FONTB }).setOrigin(0.5); c.add(cd);
      const z = this.add.zone(x + sz / 2, y + sz / 2, sz, sz).setInteractive(); c.add(z);
      z.on('pointerdown', () => { if (s.id === 'atk') IN.press('atk'); else IN.press(s.id); });
      z.on('pointerup', () => IN.release(s.id === 'atk' ? 'atk' : s.id)); z.on('pointerout', () => IN.release(s.id === 'atk' ? 'atk' : s.id));
      return { s, x, y, sz, icon, ov, cd, keyT: key };
    });
    this.hintT = txt(this, x0 + tw + 16, y + 6, '', 11, '#d9c8ef', { strokeThickness: 3, lineSpacing: 4 }); c.add(this.hintT);
    this.refreshKeys();
  }
  updateSkills(t) {
    const gs = this.gs; if (!gs) return;
    const draw = (slot) => {
      const s = slot.s; const unl = gs.isUnlocked(s.id); const ov = slot.ov; ov.clear();
      slot.icon.setFrame(unl ? s.icon : 7);
      let txtv = '';
      if (!unl) { ov.fillStyle(0x000000, 0.35); ov.fillRect(slot.x + 4, slot.y + 4, slot.sz - 8, slot.sz - 8); txtv = s.id === 'a' && G.state.level >= 18 ? '' : 'Lv' + s.lv; }
      else if (s.id === 'a') {
        const p = (gs.ult || 0) / 100;
        if (p < 1) { ov.fillStyle(0x000000, 0.6); ov.fillRect(slot.x + 4, slot.y + 4, slot.sz - 8, Math.round((slot.sz - 8) * (1 - p))); txtv = Math.floor(p * 100) + '%'; }
        else { ov.lineStyle(3, (t / 150 | 0) % 2 ? 0xffe14a : 0xd070ff, 1); ov.strokeRect(slot.x + 1, slot.y + 1, slot.sz - 2, slot.sz - 2); }
      } else {
        const rem = gs.cdLeft(s.id);
        if (rem > 0) { const p = rem / s.cd; ov.fillStyle(0x000000, 0.62); ov.fillRect(slot.x + 4, slot.y + 4, slot.sz - 8, Math.round((slot.sz - 8) * p)); if (s.cd >= 1000) txtv = (rem / 1000).toFixed(rem < 1000 ? 1 : 0); }
      }
      slot.cd.setText(txtv);
      if (slot.cd.style && slot.cd.style.fontSize !== (slot.small ? '13px' : '16px')) {}
    };
    if (this.skillBar.visible) this.slots.forEach(draw);
    if (this.mobile.visible) this.mbtns.forEach((b) => { if (b.slot) draw(b.slot); });
  }

  // ------------------------------------------------ 모바일 조작
  buildMobile() {
    const c = this.mobile = this.add.container(0, 0).setDepth(20);
    const defs = [
      { k: 'left', x: 66, y: 468, s: 84, label: '◀' }, { k: 'right', x: 166, y: 468, s: 84, label: '▶' },
      { k: 'up', x: 116, y: 378, s: 58, label: '▲' }, { k: 'down', x: 262, y: 482, s: 58, label: '▼' },
      { k: 'atk', x: 884, y: 466, s: 92, icon: 0, skill: 'atk' }, { k: 'jump', x: 776, y: 488, s: 72, icon: 8 },
      { k: 'q', x: 700, y: 400, s: 56, icon: 1, skill: 'q' }, { k: 'w', x: 762, y: 400, s: 56, icon: 2, skill: 'w' },
      { k: 'e', x: 824, y: 388, s: 56, icon: 3, skill: 'e' }, { k: 'r', x: 886, y: 388, s: 56, icon: 4, skill: 'r' },
      { k: 'f', x: 824, y: 326, s: 56, icon: 5, skill: 'f' }, { k: 'a', x: 886, y: 326, s: 56, icon: 6, skill: 'a' },
    ];
    this.mbtns = defs.map((d) => {
      const g = this.add.graphics(); c.add(g);
      const half = d.s / 2;
      const drawBg = (down) => { g.clear(); g.fillStyle(0x1a1026, down ? 0.85 : 0.5); g.fillRect(d.x - half, d.y - half, d.s, d.s); g.lineStyle(2, down ? 0xffe14a : 0xffffff, down ? 1 : 0.55); g.strokeRect(d.x - half + 1, d.y - half + 1, d.s - 2, d.s - 2); };
      drawBg(false);
      let slot = null;
      if (d.icon != null) {
        const ic = this.add.image(d.x, d.y, 'icons', d.icon).setScale(d.s >= 70 ? 1.5 : 1.1); c.add(ic);
        if (d.skill) {
          const ov = this.add.graphics(); c.add(ov);
          const cd = txt(this, d.x, d.y, '', 16, '#ffffff', { fontFamily: FONTB }).setOrigin(0.5); c.add(cd);
          slot = { s: DATA.SKILLS.find((s) => s.id === d.skill), x: d.x - half, y: d.y - half, sz: d.s, icon: ic, ov, cd };
        }
      } else {
        const t = txt(this, d.x, d.y, d.label, d.s > 70 ? 33 : 22, '#ffffff').setOrigin(0.5); c.add(t);
      }
      return Object.assign({}, d, { g, drawBg, slot, down: false });
    });
    this.touchMap = {};
    const hit = (p) => {
      let best = null, bd = 1e9;
      for (const b of this.mbtns) {
        const dx = Math.abs(p.x - b.x), dy = Math.abs(p.y - b.y); const r = b.s / 2 + 10;
        if (dx < r && dy < r) { const d = dx + dy; if (d < bd) { bd = d; best = b; } }
      }
      return best;
    };
    const setBtn = (b, on) => {
      if (!b || b.down === on) return; b.down = on; b.drawBg(on);
      if (on) IN.press(b.k); else IN.release(b.k);
    };
    const refresh = () => {
      const want = new Set(Object.values(this.touchMap).filter(Boolean));
      this.mbtns.forEach((b) => setBtn(b, want.has(b)));
    };
    this.input.on('pointerdown', (p) => { if (!this.mobile.visible || this.dialogOpen || this.paused || this.modalOpen) return; this.touchMap[p.id] = hit(p); refresh(); });
    this.input.on('pointermove', (p) => { if (!this.mobile.visible || !p.isDown) return; if (this.touchMap[p.id] !== undefined) { const b = hit(p); const old = this.touchMap[p.id]; if (old && ['left', 'right', 'up', 'down'].includes(old.k) && (!b || ['left', 'right', 'up', 'down'].includes(b.k))) { this.touchMap[p.id] = b; refresh(); } } });
    const up = (p) => { if (this.touchMap[p.id] !== undefined) { delete this.touchMap[p.id]; refresh(); } };
    this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
    this.resetTouch = () => { this.touchMap = {}; this.mbtns.forEach((b) => { b.down = false; b.drawBg(false); }); };
  }

  // ------------------------------------------------ 일시정지
  buildPauseBtn() {
    const c = this.pauseBtn = this.add.container(W - 30, 27).setDepth(12);
    const g = this.add.graphics(); panel(g, -22, -21, 44, 42, 0x221636, 0.9); c.add(g);
    const t = txt(this, 0, 0, 'II', 16, '#ffffff', { fontFamily: FONTB }).setOrigin(0.5); c.add(t);
    const z = this.add.zone(0, 0, 48, 48).setInteractive({ useHandCursor: true }); c.add(z);
    z.on('pointerdown', () => { if (!this.dialogOpen && !this.deathBox) this.togglePause(); });
  }
  togglePause() {
    if (this.mode !== 'game' || !this.gs || this.deathBox) return;
    if (this.paused) { this.closeModal(); return; }
    this.paused = true; this.scene.pause(this.gs.scene.key); IN.clear(); this.resetTouch();
    this.pauseMenu();
  }
  pauseMenu() {
    this.menu(T('일시정지', 'Paused'), [
      { label: T('계속하기', 'Resume'), fn: () => this.closeModal() },
      { label: T('조작 방법', 'Controls'), fn: () => this.openHelp() },
      { label: T('사운드 설정', 'Sound'), fn: () => this.openSound() },
      { label: T('전체 화면 전환', 'Toggle fullscreen'), fn: () => { try { if (this.scale.isFullscreen) this.scale.stopFullscreen(); else this.scale.startFullscreen(); } catch (e) {} } },
      { label: T('현재 지역 다시 시작', 'Restart this area'), fn: () => { this.closeModal(); this.gs.retry(); } },
      { label: T('타이틀로 돌아가기', 'Back to title'), fn: () => { G.save(); this.modalOnClose = null; this.closeModal(); this.paused = false; const k = this.gs.scene.key; this.gs = null; this.scene.stop(k); this.scene.run('Title'); } },
    ], () => { this.paused = false; if (this.gs && this.scene.isPaused(this.gs.scene.key)) this.scene.resume(this.gs.scene.key); IN.clear(); });
  }

  // ------------------------------------------------ 범용 메뉴/모달
  menu(title, items, onClose, extra) {
    this.closeModal(true);
    this.modalOpen = true;
    const c = this.modal = this.add.container(0, 0).setDepth(100);
    const dim = this.add.rectangle(0, 0, W, H, 0x0a0612, 0.66).setOrigin(0).setInteractive(); c.add(dim);
    const h = 90 + items.length * 44 + (extra ? extra.h : 0); const w = 400; const x = W / 2 - w / 2; const y = H / 2 - h / 2;
    const g = this.add.graphics(); panel(g, x, y, w, h, 0x2a1c40, 0.97); c.add(g);
    c.add(txt(this, W / 2, y + 26, title, 22, '#ffe14a', { fontFamily: FONTB }).setOrigin(0.5));
    let yy = y + 64;
    if (extra) { extra.build(c, x, yy, w); yy += extra.h; }
    const rows = items.map((it, i) => {
      const t = txt(this, W / 2, yy + i * 44 + 16, typeof it.label === 'function' ? it.label() : it.label, 22, '#ffffff').setOrigin(0.5); c.add(t);
      const z = this.add.zone(W / 2, yy + i * 44 + 16, w - 40, 40).setInteractive({ useHandCursor: true }); c.add(z);
      z.on('pointerover', () => sel(i)); z.on('pointerdown', () => { sel(i); act(); });
      return { t, it };
    });
    const cur = txt(this, 0, 0, '▶', 22, '#ffd94a').setOrigin(0.5); c.add(cur);
    let idx = 0;
    const sel = (i) => { idx = i; rows.forEach((r, j) => r.t.setColor(j === i ? '#ffe14a' : '#ffffff')); cur.setPosition(rows[i].t.x - rows[i].t.width / 2 - 20, rows[i].t.y); };
    const act = () => { Sound.sfx('ok'); const r = rows[idx]; r.it.fn(); if (r.it.label instanceof Function && this.modal === c) { r.t.setText(r.it.label()); sel(idx); } };
    sel(0);
    this.modalNav = (d) => { Sound.sfx('select'); sel((idx + d + rows.length) % rows.length); };
    this.modalOk = act;
    this.events.off('mnav'); this.events.off('mok');
    this.events.on('mnav', (d) => this.modalNav && this.modalNav(d)); this.events.on('mok', () => this.modalOk && this.modalOk());
    this.modalOnClose = onClose;
    this.modalStack = this.modalStack || [];
  }
  closeModal(silent) {
    if (this.modal) { this.modal.destroy(); this.modal = null; }
    const cb = this.modalOnClose; this.modalOnClose = null; this.modalOpen = false; this.modalNav = null; this.modalOk = null;
    if (!silent && cb) cb();
  }
  // 하위 메뉴: 일시정지 중이면 닫을 때 일시정지 메뉴로 돌아감
  sub(title, items, extra) {
    this.menu(title, items.concat([{ label: T('닫기', 'Close'), fn: () => this.closeModal() }]), () => { if (this.paused) this.pauseMenu(); }, extra);
  }
  openHelp() {
    const L = (k) => KB.label(k);
    const lines = [
      [L('move'), T('이동 (길게 누르면 달리기)', 'Move (hold to run)')], ['Space', T('점프  (', 'Jump  (') + L('down') + T(' + Space : 발판 아래로)', ' + Space: drop down)')], [L('updown'), T('로프 오르내리기 · 포털 이용(', 'Climb ropes · Enter portals (') + L('up') + ')'],
      [L('atk'), T('기본 공격 (초능력 탄환)', 'Basic attack (Psychic Shot)')], [['q', 'w', 'e', 'r', 'f'].map(L).join(' '), T('분신술 (레벨업으로 해금)', 'Clone Arts (unlocked by leveling up)')], [L('a'), T('궁극기 (게이지 100%)', 'Ultimate (gauge 100%)')], ['Enter', T('대화 진행 · ESC 대화 건너뛰기/일시정지', 'Next line · ESC: skip dialogue / pause')],
    ];
    this.sub(T('조작 방법', 'Controls'), [], { h: lines.length * 26 + 40, build: (c, x, y, w) => {
      lines.forEach((l, i) => { c.add(txt(this, x + 30, y + i * 26, l[0], 16, '#ffe14a', { fontFamily: FONTB })); c.add(txt(this, x + 150, y + i * 26 + 2, l[1], 13, '#ffffff')); });
      c.add(txt(this, W / 2, y + lines.length * 26 + 14, T('모바일: 화면 왼쪽 이동 버튼 · 오른쪽 공격/점프/스킬 버튼', 'Mobile: move buttons on the left · attack/jump/skill buttons on the right'), 11, '#9fe8ff').setOrigin(0.5));
    } });
  }
  // 언어 선택: 고르면 저장 후 새로고침 (같은 언어를 고르면 그냥 닫기)
  openLang() {
    const pick = (l) => () => { if (l === LANG) this.closeModal(); else setLang(l); };
    this.sub(T('언어', 'Language'), [
      { label: 'English' + (LANG === 'en' ? '  ✔' : ''), fn: pick('en') },
      { label: '한국어' + (LANG === 'ko' ? '  ✔' : ''), fn: pick('ko') },
    ]);
  }
  openSound() {
    const S = Sound.settings;
    this.sub(T('사운드 설정', 'Sound'), [
      { label: () => T('배경음악 : ', 'Music: ') + (S.bgm ? T('켜짐', 'On') : T('꺼짐', 'Off')), fn: () => { S.bgm = !S.bgm; Sound.unlock(); Sound.apply(); } },
      { label: () => T('효과음 : ', 'Sound effects: ') + (S.sfx ? T('켜짐', 'On') : T('꺼짐', 'Off')), fn: () => { S.sfx = !S.sfx; Sound.unlock(); Sound.apply(); Sound.sfx('ok'); } },
      { label: () => T('전체 볼륨 : ', 'Volume: ') + Math.round(S.vol * 100) + '%', fn: () => { S.vol = S.vol >= 1 ? 0.2 : Math.round((S.vol + 0.2) * 10) / 10; Sound.unlock(); Sound.apply(); } },
    ]);
  }
  confirm(msg, yes) {
    this.menu(T('확인', 'Confirm'), [{ label: T('예', 'Yes'), fn: () => { this.closeModal(); yes(); } }, { label: T('아니오', 'No'), fn: () => this.closeModal() }], null,
      { h: 60, build: (c, x, y, w) => c.add(txt(this, W / 2, y + 20, msg, 16, '#ffffff', { align: 'center' }).setOrigin(0.5)) });
  }

  // ------------------------------------------------ 대화창
  buildDialog() {
    const c = this.dlg = this.add.container(0, 0).setDepth(40);
    this.dlgHit = this.add.zone(0, 0, W, H).setOrigin(0).setInteractive(); c.add(this.dlgHit);
    this.dlgHit.on('pointerdown', (p) => { if (p.y > 414 && p.x > 800 && p.y < 448) return; this.advance(); });
    const g = this.dlgG = this.add.graphics(); c.add(g);
    const BY = 448, BH = 86;
    g.fillStyle(0x1a1026, 0.86); g.fillRect(16, BY, W - 32, BH);
    g.fillStyle(0x8a6bb8, 1); g.fillRect(16, BY, W - 32, 2); g.fillRect(16, BY + BH - 2, W - 32, 2); g.fillRect(16, BY, 2, BH); g.fillRect(W - 18, BY, 2, BH);
    // 초상화 (대화창 위로 살짝 솟아오름)
    this.portG = this.add.graphics(); c.add(this.portG);
    this.port = this.add.image(84, 470, 'p_yuna'); c.add(this.port);
    this.portNum = txt(this, 128, 416, '', 16, '#ffe14a', { fontFamily: FONTB }).setOrigin(0.5); c.add(this.portNum);
    this.portCrown = this.add.image(84, 412, 'crown').setScale(1.4); c.add(this.portCrown);
    this.nameG = this.add.graphics(); c.add(this.nameG);
    this.nameT = txt(this, 160, BY - 14, '', 16, '#ffffff', { fontFamily: FONTB }).setOrigin(0, 0.5); c.add(this.nameT);
    this.lineT = txt(this, 160, BY + 10, '', 22, '#ffffff', { wordWrap: { width: 740, useAdvancedWrap: true }, lineSpacing: 2 }); c.add(this.lineT);
    this.transT = txt(this, 160, BY + 46, '', 18, '#c9b4ff', { wordWrap: { width: 740, useAdvancedWrap: true } }); c.add(this.transT);
    this.nextT = txt(this, W - 40, BY + BH - 16, '▼', 16, '#ffe14a').setOrigin(0.5); c.add(this.nextT);
    this.tweens.add({ targets: this.nextT, y: BY + BH - 11, duration: 380, yoyo: true, repeat: -1 });
    const sk = this.add.container(W - 92, BY - 16); c.add(sk);
    const sg = this.add.graphics(); panel(sg, -66, -14, 132, 28, 0x2a1c40, 0.95); sk.add(sg);
    sk.add(txt(this, 0, 0, T('건너뛰기 ▶▶', 'Skip ▶▶'), 13, '#ffffff').setOrigin(0.5));
    const sz = this.add.zone(0, 0, 132, 32).setInteractive({ useHandCursor: true }); sk.add(sz);
    sz.on('pointerdown', () => this.skipDialog());
    c.setVisible(false);
  }
  say(lines, scene) {
    return new Promise((resolve) => {
      if (!lines || !lines.length) { resolve(); return; }
      this.dq = lines.slice(); this.dResolve = resolve; this.dScene = scene;
      this.dialogOpen = true; IN.clear(); this.resetTouch && this.resetTouch();
      this.dlg.setVisible(true); this.mobile.setAlpha(0.25); this.skillBar.setAlpha(0);
      this.tutBox.setAlpha(0.3);
      this.nextLine();
    });
  }
  nextLine() {
    const l = this.dq.shift();
    if (!l) { this.closeDialog(true); return; }
    const sp = DATA.SPEAKERS[l[0]];
    const sys = l[0] === 'sys';
    this.portG.clear();
    if (sp.portrait) {
      panel(this.portG, 30, 404, 108, 124, sp.portrait === 'p_yuna' ? 0xf6d7e4 : sp.portrait === 'p_dsoong' ? 0x3a2050 : 0xffe9c8, 1);
      this.port.setVisible(true).setTexture(sp.portrait);
      const big = sp.portrait === 'p_yuna'; this.port.setScale(big ? 1.3 : 1.45);
      this.port.setCrop(); if (big) this.port.setCrop(0, 0, 65, 74);
      this.port.setPosition(84, big ? 466 : 470);
      this.portNum.setText(sp.num ? String(sp.num) : (l[0] === 'all' ? '1~4' : ''));
      this.portCrown.setVisible(!!sp.crown);
    } else { this.port.setVisible(false); this.portNum.setText(''); this.portCrown.setVisible(false); }
    const x0 = sp.portrait ? 160 : 60;
    this.nameG.clear();
    this.nameT.setText(sp.name).setX(x0 + 10).setColor(sp.color);
    panel(this.nameG, x0 - 4, 420, this.nameT.width + 30, 28, 0x2a1c40, 1);
    this.lineT.setX(x0).setColor(sys ? '#9fe8ff' : '#ffffff');
    this.transT.setX(x0);
    this.full = l[1]; this.shown = 0; this.typing = true;
    this.lineT.setText('');
    this.transT.setText(l[2] ? T('(번역: ', '(Translation: ') + l[2] + ')' : '').setAlpha(0);
    this.nextT.setVisible(false);
    if (l[0] !== 'yuna' && l[0] !== 'sys') Sound.soongLine(l[0], l[1]);
    if (sys) Sound.sfx('crystal');
    if (this.dScene && this.dScene.onSpeak) this.dScene.onSpeak(l[0]);
    if (this.typeEv) this.typeEv.remove();
    this.typeEv = this.time.addEvent({ delay: 28, loop: true, callback: () => {
      this.shown++; this.lineT.setText(this.full.slice(0, this.shown));
      if (this.shown % 2 === 0) Sound.sfx('blip');
      if (this.shown >= this.full.length) this.finishType();
    } });
  }
  finishType() {
    if (this.typeEv) { this.typeEv.remove(); this.typeEv = null; }
    this.typing = false; this.lineT.setText(this.full);
    this.tweens.add({ targets: this.transT, alpha: 1, duration: 200 });
    this.nextT.setVisible(true);
  }
  advance() {
    if (!this.dialogOpen || this.paused) return;
    if (this.typing) { this.finishType(); return; }
    Sound.sfx('select');
    this.nextLine();
  }
  skipDialog() { if (!this.dialogOpen) return; this.dq = []; if (this.typeEv) this.typeEv.remove(); this.closeDialog(true); }
  closeDialog(resolve) {
    if (this.typeEv) { this.typeEv.remove(); this.typeEv = null; }
    this.dialogOpen = false; this.dlg && this.dlg.setVisible(false);
    this.mobile && this.mobile.setAlpha(1); this.skillBar && this.skillBar.setAlpha(1); this.tutBox && this.tutBox.setAlpha(1);
    IN.clear();
    const r = this.dResolve; this.dResolve = null;
    if (resolve && r) r();
  }

  // ------------------------------------------------ 연출 배너
  clearFx(tag) { this.fx.list.filter((o) => o.tag === tag).forEach((o) => o.destroy()); }
  banner(kind, a, b) {
    const c = this.add.container(W / 2, H / 2 - 60); c.tag = kind; this.fx.add(c);
    let life = 2400;
    if (kind === 'warning') {
      this.clearFx('warning');
      const g = this.add.graphics(); c.add(g);
      g.fillStyle(0x3a0010, 0.78); g.fillRect(-W / 2, -46, W, 92);
      for (let x = -W / 2; x < W / 2; x += 32) { g.fillStyle(0xffd23a, 1); g.fillTriangle(x, -46, x + 16, -46, x + 6, -38); g.fillTriangle(x, 46, x + 16, 46, x + 6, 38); }
      g.fillStyle(0xff2a4a, 1); g.fillRect(-W / 2, -38, W, 3); g.fillRect(-W / 2, 35, W, 3);
      const t = txt(this, 0, -10, 'WARNING', 44, '#ff3a5a', { fontFamily: FONTB, stroke: '#ffffff', strokeThickness: 6 }).setOrigin(0.5); c.add(t);
      c.add(txt(this, 0, 26, a || '', 16, '#ffe0e8', { fontFamily: FONTB }).setOrigin(0.5));
      this.tweens.add({ targets: t, alpha: 0.3, duration: 180, yoyo: true, repeat: 6 });
      Sound.sfx('warn'); life = 2600;
    } else if (kind === 'chapter') {
      const g = this.add.graphics(); c.add(g); g.fillStyle(0x0c0614, 0.6); g.fillRect(-W / 2, -48, W, 96);
      c.add(txt(this, 0, -18, a, 22, '#ffe14a', { fontFamily: FONTB }).setOrigin(0.5));
      c.add(txt(this, 0, 18, b, 33, '#ffffff', { fontFamily: FONTB, strokeThickness: 7 }).setOrigin(0.5));
      c.alpha = 0; this.tweens.add({ targets: c, alpha: 1, duration: 400 });
      life = 2600;
    } else if (kind === 'levelup') {
      c.y = 150;
      const t = txt(this, 0, 0, 'LEVEL UP!', 44, '#ffe14a', { fontFamily: FONTB, stroke: '#7a3a00', strokeThickness: 10 }).setOrigin(0.5); c.add(t);
      c.add(txt(this, 0, 40, 'Lv.' + a + T('  최대 체력 · 공격력 · 스킬 공격력 증가!', '  Max HP · Attack · Skill damage up!'), 13, '#ffffff').setOrigin(0.5));
      c.setScale(0.4); this.tweens.add({ targets: c, scale: 1, duration: 300, ease: 'Back.out' }); life = 1800;
    } else if (kind === 'unlock') {
      c.y = 220; const s = a;
      const g = this.add.graphics(); c.add(g); panel(g, -230, -54, 460, T(108, 120), 0x2a1c40, 0.95, 0x1a1026, 0xffd23a);
      c.add(this.add.image(-170, 0, 'icons', s.icon).setScale(1.5));
      c.add(txt(this, -120, -36, s.id === 'a' ? 'ULTIMATE SKILL UNLOCKED!' : T('새로운 분신술 해금!', 'New Clone Art unlocked!'), 16, '#9fe8ff', { fontFamily: FONTB }));
      c.add(txt(this, -120, -12, '[' + (this.isTouch ? T('버튼', 'Button') : KB.label(s.id)) + '] ' + s.name, 22, '#ffe14a', { fontFamily: FONTB }));
      c.add(txt(this, -120, 20, s.desc || '', 11, '#ffffff', { wordWrap: { width: 330 } }));
      c.setScale(0.6); c.alpha = 0; this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.out' });
      Sound.sfx('unlock'); life = 3200;
    } else if (kind === 'ult') {
      const g = this.add.graphics(); c.add(g); g.fillStyle(0x2a0a40, 0.8); g.fillRect(-W / 2, -56, W, 112);
      const t = txt(this, 0, -16, 'ULTIMATE SKILL UNLOCKED!', 33, '#ffe14a', { fontFamily: FONTB, stroke: '#5a1a8a', strokeThickness: 8 }).setOrigin(0.5); c.add(t);
      c.add(txt(this, 0, 26, T('궁극의 분신술 — 아가들아, 총집합!', 'Ultimate Clone Art — Babies, Assemble!'), 22, '#ffffff', { fontFamily: FONTB }).setOrigin(0.5));
      this.tweens.add({ targets: t, scale: 1.08, duration: 260, yoyo: true, repeat: 5 }); Sound.sfx('unlock'); life = 3200;
    } else if (kind === 'title') {
      c.y = H / 2 - 40;
      const g = this.add.graphics(); c.add(g); g.fillStyle(0x0c0614, 0.55); g.fillRect(-W / 2, -90, W, 170);
      const t = txt(this, 0, -30, 'SOONG SOONG WORLD', 44, '#ffe14a', { fontFamily: FONTB, stroke: '#4a1f6b', strokeThickness: 10 }).setOrigin(0.5); c.add(t);
      c.add(txt(this, 0, 28, '숭숭 월드', 33, '#ffffff', { fontFamily: FONTB, stroke: '#7a3a1a', strokeThickness: 8 }).setOrigin(0.5));
      c.alpha = 0; c.setScale(1.4); this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: 700, ease: 'Cubic.out' }); Sound.sfx('unlock'); life = 3400;
    } else if (kind === 'shout') {
      c.y = 160;
      const t = txt(this, 0, 0, a, 44, '#ffe14a', { fontFamily: FONTB, stroke: '#5a1a8a', strokeThickness: 10 }).setOrigin(0.5); c.add(t);
      c.setScale(0.3); this.tweens.add({ targets: c, scale: 1, duration: 260, ease: 'Back.out' }); life = b || 1600;
    } else if (kind === 'phase') {
      c.y = 140; c.add(txt(this, 0, 0, a, 33, '#ff6a9a', { fontFamily: FONTB, stroke: '#2a0010', strokeThickness: 8 }).setOrigin(0.5));
      c.alpha = 0; this.tweens.add({ targets: c, alpha: 1, duration: 200, yoyo: true, hold: 1000 }); life = 1500;
    } else if (kind === 'toast') {
      this.clearFx('toast'); c.y = 300;
      const t = txt(this, 0, 0, a, 16, '#ffffff', { fontFamily: FONTB }).setOrigin(0.5);
      const g = this.add.graphics(); g.fillStyle(0x120a1c, 0.75); g.fillRect(-t.width / 2 - 14, -16, t.width + 28, 32); c.add(g); c.add(t); life = 1300;
    }
    this.time.delayedCall(life, () => { if (c.active) this.tweens.add({ targets: c, alpha: 0, duration: 300, onComplete: () => c.destroy() }); });
    return c;
  }

  // ------------------------------------------------ 사망
  death(onRetry, onTitle) {
    const c = this.deathBox = this.add.container(0, 0).setDepth(90);
    c.add(this.add.rectangle(0, 0, W, H, 0x0a0410, 0.55).setOrigin(0).setInteractive());
    const g = this.add.graphics(); panel(g, W / 2 - 200, 170, 400, 200, 0x2a1c40, 0.96); c.add(g);
    c.add(txt(this, W / 2, 205, T('유나가 쓰러졌습니다…', 'Yuna was knocked out…'), 22, '#ff8aa8', { fontFamily: FONTB }).setOrigin(0.5));
    c.add(txt(this, W / 2, 240, T('레벨과 경험치는 유지됩니다. 다시 도전해 볼까요?', 'You keep your level and EXP. Try again?'), 13, '#ffffff').setOrigin(0.5));
    const btn = (y, label, fn) => {
      const bg = this.add.graphics(); panel(bg, W / 2 - 120, y - 20, 240, 40, 0x40285e, 1); c.add(bg);
      c.add(txt(this, W / 2, y, label, 22, '#ffffff').setOrigin(0.5));
      c.add(this.add.zone(W / 2, y, 240, 40).setInteractive({ useHandCursor: true }).on('pointerdown', () => { Sound.sfx('ok'); fn(); }));
    };
    const close = () => { c.destroy(); this.deathBox = null; };
    c.retry = () => { close(); onRetry(); };
    btn(290, T('다시 도전 (Enter)', 'Try again (Enter)'), c.retry);
    btn(340, T('타이틀로', 'Back to title'), () => { close(); onTitle(); });
  }
}
