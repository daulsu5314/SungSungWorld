// 숭숭 월드 - 공통 상태, 부트/타이틀/스토리/결과 씬
const W = 960, H = 540;
const D = window.DATA.D;
const FONT = 'Galmuri11, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const FONTB = '"Galmuri11 Bold", Galmuri11, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

// 입력 상태 (키보드 + 터치 공용)
const IN = {
  held: {}, pressed: {},
  isDown(k) { return !!this.held[k]; },
  take(k) { const v = !!this.pressed[k]; this.pressed[k] = false; return v; },
  press(k) { if (!this.held[k]) this.pressed[k] = true; this.held[k] = true; },
  release(k) { this.held[k] = false; },
  clear() { this.held = {}; this.pressed = {}; },
  clearPressed() { this.pressed = {}; },
};

// 키 배치: 이동 방향키 · 점프 Space · 기본 공격 A · 스킬 Q W E R F · 궁극기 T
const KB = {
  layout: 'arrows',
  map() {
    return { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Space: 'jump', KeyC: 'jump',
      KeyA: 'atk', KeyX: 'atk', KeyZ: 'atk', KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyF: 'f', KeyT: 'a',
      Digit1: 'q', Digit2: 'w', Digit3: 'e', Digit4: 'r', Digit5: 'f', Digit6: 'a' };
  },
  label(id) {
    return ({ atk: 'A', q: 'Q', w: 'W', e: 'E', r: 'R', f: 'F', a: 'T', move: '← →', updown: '↑ / ↓', up: '↑', down: '↓', jump: 'Space' })[id];
  },
};

// 저장 데이터
const G = {
  state: null,
  fresh() {
    return { v: 1, region: 'forest', phase: 'intro', level: 1, exp: 0, crystals: 0, kills: 0, regionKills: { forest: 0, village: 0, castle: 0 },
      skillsUsed: 0, playMs: 0, unlocked: ['atk'], ultUnlocked: false, flags: {}, cleared: false };
  },
  newGame() { this.state = this.fresh(); this.save(); },
  save() { try { localStorage.setItem('ssw_save', JSON.stringify(this.state)); } catch (e) {} },
  load() {
    try { const s = JSON.parse(localStorage.getItem('ssw_save') || 'null'); if (s && s.v === 1 && !s.cleared) { this.state = Object.assign(this.fresh(), s); return true; } } catch (e) {}
    return false;
  },
  hasSave() { try { const s = JSON.parse(localStorage.getItem('ssw_save') || 'null'); return !!(s && s.v === 1 && !s.cleared); } catch (e) { return false; } },
  clearSave() { try { localStorage.removeItem('ssw_save'); } catch (e) {} },
  maxHp(L) { return 100 + (L - 1) * 24; },
  atk(L) { return 12 + (L - 1) * 4; },
};

function txt(scene, x, y, str, size, color, extra) {
  const o = Object.assign({ fontFamily: FONT, fontSize: (size || 22) + 'px', color: color || '#ffffff', stroke: '#1a1026', strokeThickness: Math.max(2, Math.round((size || 22) / 6)) }, extra || {});
  const t = scene.add.text(x, y, str, o);
  t.setResolution(1);
  return t;
}
// 픽셀 테두리 패널
function panel(g, x, y, w, h, fill, alpha, border, light) {
  g.fillStyle(border || 0x1a1026, 1); g.fillRect(x, y, w, h);
  g.fillStyle(light || 0x8a6bb8, 1); g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(fill || 0x2a1c40, alpha == null ? 1 : alpha); g.fillRect(x + 4, y + 4, w - 8, h - 8);
}

// ---------------------------------------------------------------- Boot
class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'Boot' }); }
  preload() {
    const bar = this.add.graphics();
    const label = this.add.text(W / 2, H / 2 + 34, T('숭숭월드로 가는 중… 0%', 'Off to Soong Soong World… 0%'), { fontFamily: 'sans-serif', fontSize: '18px', color: '#f0d8ff' }).setOrigin(0.5);
    this.load.on('progress', (p) => {
      bar.clear(); bar.fillStyle(0x1a1026, 1); bar.fillRect(W / 2 - 202, H / 2 - 12, 404, 24);
      bar.fillStyle(0xffd94a, 1); bar.fillRect(W / 2 - 198, H / 2 - 8, 396 * p, 16);
      label.setText(T('숭숭월드로 가는 중… ', 'Off to Soong Soong World… ') + Math.round(p * 100) + '%');
    });
    const A = 'assets/';
    ['forest', 'village', 'castle', 'street', 'room'].forEach((n) => this.load.image('bg_' + n, A + 'bg/' + n + '.png'));
    this.load.spritesheet('yuna', A + 'sprites/yuna.png', { frameWidth: 112, frameHeight: 84 });
    ['soong', 'bsoong', 'psoong', 'dsoong'].forEach((n) => this.load.spritesheet(n, A + 'sprites/' + n + '.png', { frameWidth: 72, frameHeight: 64 }));
    this.load.spritesheet('slime', A + 'sprites/slime.png', { frameWidth: 44, frameHeight: 40 });
    this.load.spritesheet('bslime', A + 'sprites/bslime.png', { frameWidth: 46, frameHeight: 42 });
    this.load.spritesheet('sslime', A + 'sprites/sslime.png', { frameWidth: 48, frameHeight: 44 });
    this.load.spritesheet('hslime', A + 'sprites/hslime.png', { frameWidth: 50, frameHeight: 46 });
    this.load.spritesheet('wisp', A + 'sprites/wisp.png', { frameWidth: 36, frameHeight: 40 });
    this.load.spritesheet('spark', A + 'fx/spark.png', { frameWidth: 30, frameHeight: 30 });
    this.load.spritesheet('poof', A + 'fx/poof.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('portal', A + 'fx/portal.png', { frameWidth: 52, frameHeight: 88 });
    this.load.spritesheet('orb', A + 'fx/orb.png', { frameWidth: 20, frameHeight: 20 });
    ['crystal_g', 'crystal_o', 'crystal_p'].forEach((n) => this.load.spritesheet(n, A + 'fx/' + n + '.png', { frameWidth: 24, frameHeight: 32 }));
    ['banana', 'circle', 'crescent', 'crown', 'dust', 'rope', 'shield', 'star', 'wave', 'cake', 'flame', 'hat', 'confetti', 'tiara', 'cake_berry', 'cake_banana', 'cake_choco', 'cake_matcha', 'cake_blueberry', 'cake_mango', 'cake_rainbow', 'balloon', 'gifts', 'bouquet', 'bow', 'flowercrown', 'glasses', 'soonghead', 'g_poster', 'g_cushion', 'g_mug', 'g_standee', 'g_frame', 'g_balloon', 'g_plush', 'g_miniplush', 'g_keyring', 'a_hairpin', 'a_blush', 'a_specs', 'a_bowtie', 'a_scarf', 'a_necklace', 'a_flag', 'a_gift'].forEach((n) => this.load.image(n, A + 'fx/' + n + '.png'));
    this.load.spritesheet('icons', A + 'ui/icons.png', { frameWidth: 40, frameHeight: 40 });
    [['p_yuna', 'portrait_yuna'], ['p_soong', 'portrait_soong'], ['p_dsoong', 'portrait_dsoong'], ['p_bsoong', 'portrait_bsoong']].forEach(([k, f]) => this.load.image(k, A + 'ui/' + f + '.png'));
  }
  create() {
    // 파티클용 픽셀 텍스처
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 4, 4); g.generateTexture('px', 4, 4); g.clear();
    g.fillStyle(0xffffff, 1); g.fillRect(0, 0, 2, 2); g.generateTexture('px2', 2, 2); g.destroy();
    this.makeAnims();
    const go = () => { this.scene.launch('UI'); this.scene.start('Title'); };
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('22px Galmuri11'), document.fonts.load('22px "Galmuri11 Bold"')]).then(go, go);
      setTimeout(() => { if (this.scene.isActive('Boot')) go(); }, 2500);
    } else go();
  }
  makeAnims() {
    const a = this.anims;
    const mk = (key, tex, frames, rate, rep) => { if (!a.exists(key)) a.create({ key, frames: frames.map((f) => (typeof f === 'object' ? Object.assign({ key: tex }, f) : { key: tex, frame: f })), frameRate: rate, repeat: rep == null ? -1 : rep }); };
    mk('yuna_idle', 'yuna', [{ frame: 0, duration: 1600 }, { frame: 1, duration: 140 }, { frame: 0, duration: 900 }, { frame: 2, duration: 700 }], 6);
    mk('yuna_walk', 'yuna', [3, 4, 5, 4], 8);
    mk('yuna_run', 'yuna', [6, 7, 8, 7], 11);
    mk('yuna_attack', 'yuna', [12, 13, 14], 16, 0);
    mk('yuna_hurt', 'yuna', [15, 16], 8, 0);
    ['soong', 'bsoong', 'psoong', 'dsoong'].forEach((t) => {
      mk(t + '_idle', t, [{ frame: 0, duration: 1300 }, { frame: 1, duration: 150 }, { frame: 0, duration: 700 }, { frame: 2, duration: 600 }], 6);
      mk(t + '_walk', t, [3, 4, 5, 4], 8);
      mk(t + '_run', t, [6, 7, 8, 7], 12);
      mk(t + '_attack', t, [12, 13, 14], 10, 0);
      mk(t + '_hurt', t, [15, 16], 8, 0);
      mk(t + '_win', t, [18, 19, 20, 19], 6);
    });
    ['slime', 'bslime', 'sslime', 'hslime'].forEach((t) => { mk(t + '_idle', t, [0, 1], 3); });
    mk('wisp_fly', 'wisp', [0, 1, 2, 3], 8);
    mk('spark', 'spark', [0, 1, 2, 3], 22, 0);
    mk('poof', 'poof', [0, 1, 2, 3], 14, 0);
    mk('portal', 'portal', [0, 1, 2, 3], 8);
    mk('orb', 'orb', [0, 1], 8);
    ['crystal_g', 'crystal_o', 'crystal_p'].forEach((c) => mk(c, c, [0, 1, 2, 3], 6));
  }
}

// ---------------------------------------------------------------- Title
class TitleScene extends Phaser.Scene {
  constructor() { super({ key: 'Title' }); }
  create() {
    const ui = this.ui = this.scene.get('UI');
    ui.setMode('title'); this.scene.bringToTop('UI');
    Sound.bgm('title');
    const bg = this.add.image(0, 0, 'bg_forest').setOrigin(0);
    this.cameras.main.setBounds(0, 0, 1620, 540);
    this.tweens.add({ targets: this.cameras.main, scrollX: 660, duration: 26000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.cameras.main.fadeIn(500, 0, 0, 0);
    const gy = 444;
    const shadow = this.add.graphics().setScrollFactor(0);
    const chars = [];
    const yuna = this.add.sprite(250, gy, 'yuna', 0).setOrigin(0.5, 82 / 84).setScale(2).setScrollFactor(0).play('yuna_idle');
    [[110, 1], [175, 2], [340, 3], [405, 4]].forEach(([x, n], i) => {
      const s = this.add.sprite(x, gy, 'soong', 0).setOrigin(0.5, 62 / 64).setScale(1.6).setScrollFactor(0).play('soong_idle');
      s.setFlipX(x > 250);
      chars.push(s);
      txt(this, x, gy - 92, String(n), 22, '#ffe14a').setOrigin(0.5).setScrollFactor(0);
      this.time.addEvent({ delay: 1800 + i * 430, loop: true, callback: () => {
        s.play('soong_win'); if (i === 0 && Math.random() < 0.35) Sound.monkey(0.5); this.tweens.add({ targets: s, y: gy - 26, duration: 180, yoyo: true, ease: 'Quad.out', onComplete: () => s.play('soong_idle') });
      } });
    });
    shadow.fillStyle(0x000000, 0.25);
    [110, 175, 250, 340, 405].forEach((x) => shadow.fillEllipse(x, gy, x === 250 ? 70 : 50, 10));
    // 로고
    const lx = 690;
    const logo = txt(this, lx, 78, 'SOONG SOONG WORLD', 44, '#ffe14a', { fontFamily: FONTB, stroke: '#4a1f6b', strokeThickness: 10 }).setOrigin(0.5).setScrollFactor(0);
    logo.setShadow(4, 4, '#1a1026', 0, true, true);
    const sub = txt(this, lx, 132, '숭숭 월드', 33, '#ffffff', { fontFamily: FONTB, stroke: '#7a3a1a', strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0);
    this.tweens.add({ targets: [logo], y: 70, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // 메뉴
    const hasSave = G.hasSave();
    this.items = [
      { label: T('게임 시작', 'New Game'), fn: () => this.startNew() },
      { label: T('이어하기', 'Continue'), fn: () => this.cont(), off: !hasSave },
      { label: T('조작 방법', 'Controls'), fn: () => ui.openHelp() },
      { label: T('사운드 설정', 'Sound'), fn: () => ui.openSound() },
      { label: T('Language: 한국어', 'Language: English'), fn: () => ui.openLang() },
    ];
    const mg = this.add.graphics().setScrollFactor(0);
    panel(mg, lx - 140, 178, 280, 196 + (this.items.length - 4) * 44, 0x2a1c40, 0.86);
    this.texts = this.items.map((it, i) => {
      const t = txt(this, lx, 212 + i * 44, it.label, 22, it.off ? '#7d6e93' : '#ffffff').setOrigin(0.5).setScrollFactor(0);
      t.setInteractive({ useHandCursor: !it.off }).on('pointerover', () => { if (!it.off) this.sel(i); }).on('pointerdown', () => { if (!it.off && !ui.modalOpen) { this.sel(i); Sound.sfx('ok'); it.fn(); } });
      return t;
    });
    this.cursor = txt(this, 0, 0, '▶', 22, '#ffd94a').setOrigin(0.5).setScrollFactor(0);
    this.idx = 0; this.sel(0);
    // 안내
    const ng = this.add.graphics().setScrollFactor(0); ng.fillStyle(0x120a1c, 0.72); ng.fillRect(0, 506, W, 34);
    txt(this, W / 2, 523, T('비공식 팬메이드 게임 · 하츠투하츠 자체 콘텐츠 ICONIC POWER RACE 모티브 · 공식 콘텐츠와 무관한 비상업적 창작물', 'Unofficial fan-made game · Inspired by Hearts2Hearts\' ICONIC POWER RACE · Non-commercial, not affiliated with official content'), 11, '#d9c8ef', { strokeThickness: 0 }).setOrigin(0.5).setScrollFactor(0);
    txt(this, W - 12, 492, T('방향키 + Enter 또는 터치로 선택', 'Arrow keys + Enter, or tap, to choose'), 11, '#ffffff').setOrigin(1, 0.5).setScrollFactor(0);
    txt(this, 12, 492, T('이동 ←→ · 점프 Space · 공격 A · 스킬 QWERF · 궁극기 T', 'Move ←→ · Jump Space · Attack A · Skills QWERF · Ultimate T'), 11, '#ffe14a').setOrigin(0, 0.5).setScrollFactor(0);
    this.onKey = (k) => {
      if (ui.modalOpen) return;
      if (k === 'up') { this.move(-1); } else if (k === 'down') { this.move(1); } else if (k === 'ok') { const it = this.items[this.idx]; if (!it.off) { Sound.sfx('ok'); it.fn(); } }
    };
    ui.events.on('nav', this.onKey);
    this.events.once('shutdown', () => ui.events.off('nav', this.onKey));
  }
  sel(i) { this.idx = i; const t = this.texts[i]; this.cursor.setPosition(t.x - t.width / 2 - 22, t.y); this.texts.forEach((x, j) => { if (!this.items[j].off) x.setColor(j === i ? '#ffe14a' : '#ffffff'); }); }
  move(d) { let i = this.idx; const N = this.items.length; for (let n = 0; n < N; n++) { i = (i + d + N) % N; if (!this.items[i].off) break; } Sound.sfx('select'); this.sel(i); }
  startNew() {
    const go = () => { G.newGame(); this.cameras.main.fadeOut(500, 0, 0, 0); this.time.delayedCall(520, () => this.scene.start('Story', { mode: 'prologue' })); };
    if (G.hasSave()) this.ui.confirm(T('저장된 진행 상황이 사라집니다.\n처음부터 새로 시작할까요?', 'Your saved progress will be lost.\nStart over from the beginning?'), go); else go();
  }
  cont() {
    if (!G.load()) return;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.time.delayedCall(420, () => { if (G.state.region === 'ending') this.scene.start('Story', { mode: 'epilogue' }); else this.scene.start('Game', { region: G.state.region, phase: G.state.phase || 'intro' }); });
  }
}

// ---------------------------------------------------------------- Story (프롤로그 / 에필로그 : 현실 세계 골목)
class StoryScene extends Phaser.Scene {
  constructor() { super({ key: 'Story' }); }
  init(d) { this.mode = d.mode; }
  create() {
    const ui = this.ui = this.scene.get('UI'); ui.setMode('story'); ui.attach(this); this.scene.bringToTop('UI');
    this.bgImg = this.add.image(0, -96, 'bg_street').setOrigin(0);
    this.cameras.main.fadeIn(700, 0, 0, 0);
    this.gy = 436;
    this.shadowG = this.add.graphics();
    if (this.mode === 'prologue') this.prologue(); else this.epilogue();
  }
  update(t, dt) {
    if (G.state && !ui_paused(this)) G.state.playMs += dt;
    const g = this.shadowG; g.clear(); g.fillStyle(0x000000, 0.22);
    this.children.list.forEach((o) => { if (o.isActor && o.visible && o.alpha > 0.5) g.fillEllipse(o.x, o.shadowY || o.y, 26 * o.scaleX, 6 * o.scaleY); if (o.hat) fitHat(o); if (o.accs) fitAccs(o); });
  }
  wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
  say(lines) { return this.ui.say(lines, this); }
  walk(s, x, ms, anim) {
    s.setFlipX(x < s.x); s.play(anim || (s.texture.key + '_walk'), true);
    return new Promise((r) => this.tweens.add({ targets: s, x, duration: ms, onComplete: () => { s.play(s.texture.key + '_idle'); r(); } }));
  }
  actor(tex, x, y, sc) { const s = this.add.sprite(x, y, tex, 0).setOrigin(0.5, tex === 'yuna' ? 82 / 84 : 62 / 64).setScale(sc); s.isActor = true; s.play(tex + '_idle'); return s; }
  async prologue() {
    Sound.bgm('street');
    const mx = 474, my = 380;
    // 맨홀 빛
    const glow = this.add.ellipse(mx, my, 70, 16, 0xfff2a8, 0).setBlendMode(Phaser.BlendModes.ADD);
    const beam = this.add.rectangle(mx, my - 70, 50, 140, 0xffe6ff, 0).setBlendMode(Phaser.BlendModes.ADD);
    const y = this.actor('yuna', 1010, 436, 1.6);
    await this.walk(y, 640, 2400);
    await this.say(D.pro1);
    this.tweens.add({ targets: glow, fillAlpha: 0.75, duration: 600, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: beam, fillAlpha: 0.22, duration: 900, yoyo: true, repeat: -1 });
    Sound.sfx('tele');
    await this.wait(700);
    y.setFlipX(true);
    await this.say(D.pro2);
    y.play('yuna_walk'); y.setFlipX(true);
    await new Promise((r) => this.tweens.add({ targets: y, x: mx, y: my + 6, scale: 1.4, duration: 1500, onComplete: r }));
    y.play('yuna_idle');
    await this.say(D.pro3);
    // 맨홀이 열리며 추락
    Sound.sfx('portal');
    this.cameras.main.flash(300, 255, 240, 255);
    const hole = this.add.ellipse(mx, my + 4, 10, 4, 0x08040c, 1);
    this.tweens.add({ targets: hole, width: 80, height: 22, duration: 250 });
    y.setFrame(15);
    this.cameras.main.shake(400, 0.01);
    const p = this.say(D.pro4);
    await this.wait(200);
    Sound.sfx('fall');
    this.tweens.add({ targets: y, y: my + 80, scaleX: 0.6, scaleY: 0.6, alpha: 0, angle: 200, duration: 900, ease: 'Quad.in' });
    await p;
    this.cameras.main.fadeOut(900, 0, 0, 0);
    await this.wait(1100);
    this.scene.start('Game', { region: 'forest', phase: 'intro' });
  }
  confettiBurst(x, y, n) {
    if (!this.conf) this.conf = this.add.particles(0, 0, 'confetti', { speed: { min: 160, max: 430 }, angle: { min: 230, max: 310 }, gravityY: 420, lifespan: 2600, rotate: { min: 0, max: 360 }, scale: { min: 1.4, max: 2.2 }, tint: [0xff6f9f, 0xffd94a, 0x7fd8ff, 0x9dff8a, 0xffffff, 0xc59bff], emitting: false }).setDepth(30);
    this.conf.explode(n || 60, x, y);
  }
  async candleBlow(y, flames, glow, ss) {
    const touch = this.ui.isTouch;
    const tip = txt(this, W / 2, 138, touch ? T('화면을 눌러서 다 같이 후~!', 'Tap the screen to blow together~!') : T('A 키(또는 클릭)로 다 같이 후~!', 'Press A (or click) to blow together~!'), 20, '#ffffff', { fontFamily: FONTB, stroke: '#2a1c40', strokeThickness: 6 }).setOrigin(0.5).setDepth(32);
    this.tweens.add({ targets: tip, scale: 1.06, duration: 300, yoyo: true, repeat: -1 });
    await new Promise((resolve) => {
      const go = () => { this.input.keyboard.off('keydown', onKey); this.input.off('pointerdown', go); resolve(); };
      const onKey = (e) => { if (['KeyA', 'KeyX', 'KeyZ', 'Space', 'Enter'].includes(e.code)) go(); };
      this.input.keyboard.on('keydown', onKey); this.input.on('pointerdown', go);
    });
    this.tweens.killTweensOf(tip); tip.destroy();
    // 다 같이 후~ (유나 + 숭숭이 4마리)
    const cx = 567, fy = this.gy - 80;
    y.anims.stop(); y.setFrame(1);
    const blowers = [[y, 26, -70]].concat((ss || []).map((s) => { s.anims.stop(); s.setFrame(1); return [s, 0, -44]; }));
    blowers.forEach(([o, ox, oy], j) => { const dir = o.x < cx ? 1 : -1;
      for (let k = 0; k < 3; k++) this.time.delayedCall(k * 140 + j * 40, () => {
        const d = this.add.image(o.x + dir * (ox || 20), o.y + oy, 'dust').setDepth(22).setScale(0.5).setAlpha(0.9);
        this.tweens.add({ targets: d, x: cx + dir * -20, y: fy, scale: 1.2, alpha: 0, duration: 560, onComplete: () => d.destroy() }); }); });
    Sound.sfx('puff');
    flames.forEach((f, i) => this.time.delayedCall(250 + i * 140, () => { if (!f.active) return; this.tweens.killTweensOf(f); Sound.sfx('puff');
      this.tweens.add({ targets: f, scale: 0, alpha: 0, duration: 200, onComplete: () => f.destroy() });
      const sm = this.add.image(f.x, f.y - 10, 'dust').setDepth(22).setAlpha(0.8).setScale(0.6); this.tweens.add({ targets: sm, y: sm.y - 40, alpha: 0, scale: 1.2, duration: 900, onComplete: () => sm.destroy() }); }));
    this.tweens.killTweensOf(glow); this.tweens.add({ targets: glow, alpha: 0, duration: 500, delay: 500 });
    await this.wait(1000);
    y.setFrame(0); (ss || []).forEach((s) => s.play('soong_idle'));
  }
  setPose(y, ss, p) {
    const gy = this.gy, cx = 567, ty = 382;
    if (this.poseObjs) this.poseObjs.forEach((o) => { this.tweens.killTweensOf(o); o.destroy(); });
    const objs = this.poseObjs = []; const keep = (o) => { objs.push(o); return o; };
    const place = (spots) => ss.forEach((s, i) => { const [x, fr, fl, lift] = spots[i]; this.tweens.killTweensOf([s, s.lb]); s.anims.stop(); s.setFrame(fr); s.setFlipX(fl); s.x = x; s.y = gy + (lift || 0); s.shadowY = gy; s.lb.setVisible(false); });
    y.anims.stop(); y.setFlipX(false); y.x = 450; y.y = gy; y.shadowY = gy;
    if (p === 'skill') {
      place([[300, 15, false, -18], [370, 13, false, 0], [690, 20, true, 0], [760, 19, true, -10]]);
      y.setFrame(14);
      const back = keep(this.add.graphics().setDepth(4.5));
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; back.lineStyle(k % 2 ? 6 : 3, k % 3 ? 0xfff2b0 : 0xffffff, 0.35);
        back.lineBetween(450 + Math.cos(a) * 60, 360 + Math.sin(a) * 40, 450 + Math.cos(a) * 420, 360 + Math.sin(a) * 300); }
      keep(this.add.image(506, 352, 'crescent').setScale(2.6).setDepth(4.8).setAlpha(0.85).setAngle(-20));
      [[420, 300], [520, 310], [330, 340], [740, 330], [600, 290]].forEach(([x, yy]) => keep(this.add.image(x, yy, 'star').setScale(0.9).setDepth(7)));
    } else if (p === 'candle') {
      place([[300, 20, false, 0], [370, 18, false, 0], [670, 19, true, 0], [740, 18, true, 0]]);
      y.x = cx - 70; y.setFrame(1);
      [-12, 0, 12].forEach((fx) => keep(this.add.image(cx + fx, ty - 61, 'flame').setOrigin(0.5, 1).setScale(2, 2.2).setDepth(21).setAngle(18)));
      keep(this.add.ellipse(cx, ty - 70, 70, 40, 0xffd27a, 0.25).setDepth(21).setBlendMode(Phaser.BlendModes.ADD));
      [[y.x + 34, y.y - 72, 0.7], [y.x + 54, y.y - 76, 1.0], [y.x + 76, y.y - 80, 1.3]].forEach(([x, yy, sc]) => keep(this.add.image(x, yy, 'dust').setScale(sc).setAlpha(0.8).setDepth(22)));
    } else if (p === 'cheer') {
      place([[300, 19, false, -6], [370, 19, false, 0], [690, 19, true, 0], [760, 19, true, -6]]);
      y.setFrame(18);
      let seed = 3; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      for (let i = 0; i < 60; i++) keep(this.add.rectangle(200 + rnd() * 640, 200 + rnd() * 170, 6, 4, [0xff6f9f, 0xffd94a, 0x7fd8ff, 0x9dff8a, 0xc59bff][i % 5]).setAngle(rnd() * 180).setDepth(8));
    } else if (p === 'jump') {
      place([[300, 15, false, -44], [370, 11, false, -30], [690, 11, true, -36], [760, 15, true, -46]]);
      y.setFrame(10); y.y = gy - 40;
      [300, 370, 450, 690, 760].forEach((x) => keep(this.add.image(x, gy - 4, 'dust').setScale(0.7).setAlpha(0.6).setDepth(4)));
    } else if (p === 'heart') {
      place([[310, 1, false, 0], [380, 1, false, 0], [680, 1, true, 0], [750, 1, true, 0]]);
      y.setFrame(0);
      keep(txt(this, 452, 330, '♥', 150, '#ff8fb8').setOrigin(0.5).setAlpha(0.45).setDepth(4.6));
      [[310, 360], [380, 360], [680, 360], [750, 360], [430, 300], [480, 290]].forEach(([x, yy], i) => keep(txt(this, x, yy, '♥', 22, ['#ff5f8f', '#ff9fbf', '#ffffff'][i % 3], { stroke: '#7a2a52', strokeThickness: 4 }).setOrigin(0.5).setDepth(8)));
    }
  }
  async groupPhoto(y, ss, guests, ban) {
    await this.say(D.bdp1);
    const gy = this.gy;
    if (ban) ban.setVisible(false);
    let pose = 'skill', name = '';
    try { name = localStorage.getItem('ssw_name') || ''; } catch (e) {}
    for (;;) {
      this.setPose(y, ss, pose);
      if (window.PhotoSetup) { const r = await window.PhotoSetup.open(pose, name, (pp) => { pose = pp; this.setPose(y, ss, pp); }); pose = r.pose; name = r.name; }
      try { if (name) localStorage.setItem('ssw_name', name); } catch (e) {}
      Sound.sfx('rush');
      await this.wait(300);
      // 찰칵: 대사창 숨기고 캡처
      this.scene.setVisible(false, 'UI');
      const cam = this.cameras.main; cam.setZoom(1.5); cam.centerOn(530, 358); if (ban) ban.setVisible(false);
      await this.wait(80);
      const shot = await new Promise((r) => this.game.renderer.snapshot((img) => r(img && img.src)));
      this.scene.setVisible(true, 'UI');
      cam.setZoom(1); cam.centerOn(W / 2, H / 2);
      Sound.sfx('shutter'); this.cameras.main.flash(500, 255, 255, 255);
      const ck = txt(this, W / 2, 230, T('찰칵!', 'Snap!'), 40, '#ffffff', { fontFamily: FONTB, stroke: '#2a1c40', strokeThickness: 8 }).setOrigin(0.5).setDepth(40);
      this.tweens.add({ targets: ck, alpha: 0, y: 210, duration: 900, delay: 400, onComplete: () => ck.destroy() });
      await this.wait(900);
      let act = 'next';
      if (window.Photo && shot) act = await window.Photo.open(shot, name);
      if (act !== 'again') break;
    }
    if (this.poseObjs) this.poseObjs.forEach((o) => { this.tweens.killTweensOf(o); o.destroy(); }); this.poseObjs = [];
    ss.forEach((s) => { s.y = gy; s.shadowY = undefined; s.lb.setVisible(true); s.lb.x = s.x; s.setFlipX(s.x > 450); s.play('soong_idle'); });
    y.y = gy; y.shadowY = undefined; y.play('yuna_idle'); y.setFrame(0); if (ban) ban.setVisible(true);
    await this.say(D.bdp2);
    await this.wait(400);
  }
  async goHome(y, ss) {
    await this.say(D.home0);
    y.setFlipX(false); y.play('yuna_walk');
    this.tweens.add({ targets: y, x: 1040, duration: 1500 });
    ss.forEach((s) => { s.play('soong_walk'); s.setFlipX(false); this.tweens.add({ targets: [s, s.lb], x: '+=330', duration: 1500 }); });
    await this.wait(900);
    this.cameras.main.fadeOut(600, 0, 0, 0);
    await this.wait(800);
    // 유나 방 (문은 오른쪽)
    this.bgImg.setTexture('bg_room').setPosition(0, 0);
    this.tweens.killTweensOf([y].concat(ss, ss.map((s) => s.lb)));
    y.x = 1000; y.setFlipX(true); ss.forEach((s, i) => { s.x = 1060 + i * 50; s.lb.x = s.x; s.lb.setY(this.gy - 92); });
    this.cameras.main.fadeIn(600, 0, 0, 0);
    Sound.sfx('select');
    await this.walk(y, 430, 1600); y.setFlipX(true);
    const xs = [560, 620, 680, 740];
    await Promise.all(ss.map((s, i) => new Promise((r) => { s.play('soong_walk'); s.setFlipX(true);
      this.tweens.add({ targets: [s, s.lb], x: xs[i], duration: 1500 + i * 120, onComplete: () => { s.play('soong_idle'); r(); } }); })));
    y.setFlipX(false);
    await this.say(D.home1);
  }
  applyDeco(d) {
    d = Object.assign({ theme: 'pink', cake: 'berry', bannerText: 'HAPPY BIRTHDAY' }, d || {});
    this.deco = d;
    if (this.cakeImg && this.cakeImg.active) this.cakeImg.setTexture('cake_' + d.cake);
    if (this.decoObjs) this.decoObjs.forEach((o) => { this.tweens.killTweensOf(o); if (o.destroy) o.destroy(); });
    const objs = this.decoObjs = []; const keep = (o) => { objs.push(o); return o; };
    const TH = { pink: [0xff8fb1, 0xffc2d4, 0xff6f9f, 0x7a2a52], sky: [0x8fd3ff, 0xc6ecff, 0x5fb0ff, 0x1f5a8a], yellow: [0xffd94a, 0xfff0a0, 0xffb347, 0x8a5a10],
      purple: [0xc59bff, 0xe2cfff, 0x9f7fff, 0x4a2a7a], mint: [0x7fe8c8, 0xc8fff0, 0x4fcfa8, 0x1f6a52], rainbow: [0xff6f6f, 0xffd94a, 0x7fe08a, 0x7fc8ff, 0xc59bff, 0x7a2a52] }[d.theme] || [0xff8fb1, 0xffc2d4, 0xff6f9f, 0x7a2a52];
    const pal = TH.slice(0, -1), ink = TH[TH.length - 1];
    // 풍선
    [[64, 190], [92, 170], [40, 168], [118, 200], [882, 160], [910, 138], [858, 142], [934, 176]].forEach(([x, yy], i) => {
      const b = keep(this.add.image(x, yy, 'balloon').setOrigin(0.5, 0).setScale(3).setTint(pal[i % pal.length]).setDepth(2).setAngle((i % 3 - 1) * 6));
      this.tweens.add({ targets: b, y: yy - 8, duration: 900 + (i % 4) * 160, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); });
    // 깃발 가랜드
    const g = keep(this.add.graphics().setDepth(2));
    const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(190, 40), new Phaser.Math.Vector2(480, 112), new Phaser.Math.Vector2(770, 40));
    g.lineStyle(3, 0x6a4a3a, 1); curve.draw(g, 40);
    const fl = pal.concat([0xffffff]);
    for (let i = 1; i < 15; i++) { const p = curve.getPoint(i / 15); const x = Math.round(p.x), yy = Math.round(p.y);
      g.fillStyle(0x3a2430, 1).fillTriangle(x - 13, yy, x + 13, yy, x, yy + 28); g.fillStyle(fl[i % fl.length], 1).fillTriangle(x - 10, yy + 2, x + 10, yy + 2, x, yy + 23); }
    // 현수막
    const bt = (d.bannerText || '').trim().slice(0, 16);
    if (bt) {
      const inkHex = '#' + ink.toString(16).padStart(6, '0');
      const t = keep(txt(this, 503, 32, bt, 20, '#ffffff', { fontFamily: FONTB, stroke: inkHex, strokeThickness: 5 }).setOrigin(0.5).setDepth(4));
      const w = Math.max(120, t.width + 40), bg = keep(this.add.graphics().setDepth(3.9));
      bg.fillStyle(ink, 1).fillRect(503 - w / 2 - 3, 13, w + 6, 40);
      bg.fillStyle(pal[0], 1).fillRect(503 - w / 2, 16, w, 34);
      bg.fillStyle(ink, 1).fillTriangle(503 - w / 2 - 3, 13, 503 - w / 2 - 22, 33, 503 - w / 2 - 3, 53).fillTriangle(503 + w / 2 + 3, 13, 503 + w / 2 + 22, 33, 503 + w / 2 + 3, 53);
      bg.fillStyle(0xffffff, 0.8); for (let x = 503 - w / 2 + 8; x < 503 + w / 2 - 4; x += 14) { bg.fillRect(x, 18, 4, 3); bg.fillRect(x, 45, 4, 3); }
    }
  }
  async dressStep(ss) {
    const looks = (G.state.looks && G.state.looks.length === 4) ? G.state.looks.map((l) => Object.assign({}, l)) : [{ head: 'hat' }, { head: 'bow', face: 'blush' }, { head: 'flower' }, { head: 'crown', neck: 'bowtie' }];
    ss.forEach((s, i) => this.dressSoong(s, looks[i]));
    const cam = this.cameras.main; cam.setBounds(0, 0, W, H);
    const focus = (i) => { const s = ss[i]; cam.zoomTo(2, 260, 'Sine.easeInOut', true); cam.pan(s.x, this.gy - 70, 260, 'Sine.easeInOut', true);
      ss.forEach((o, k) => { o.setAlpha(k === i ? 1 : 0.55); }); ss[i].play('soong_win'); this.time.delayedCall(500, () => ss[i].play('soong_idle')); };
    if (window.Dress) {
      const res = await window.Dress.open(looks, (lk, sel) => { ss.forEach((s, i) => this.dressSoong(s, lk[i])); focus(sel); }, (sel) => focus(sel));
      res.forEach((l, i) => { looks[i] = l; this.dressSoong(ss[i], l); });
    }
    ss.forEach((o) => o.setAlpha(1));
    cam.zoomTo(1, 300, 'Sine.easeInOut', true); cam.pan(W / 2, H / 2, 300, 'Sine.easeInOut', true);
    await this.wait(350);
    G.state.looks = looks;
  }
  // 숭숭이 한 마리 꾸미기 (머리/얼굴/목/손)
  dressSoong(s, look) { dressLook(this, s, look); }
  soongAcc(s, type, i) {
    if (s.hat) { s.hat.destroy(); s.hat = null; }
    const A = { hat: ['hat', 2, i % 2 ? 8 : -8, 0, 5], crown: ['crown', 1.3, 0, 0, 5], bow: ['bow', 2, 18, 9, 7], flower: ['flowercrown', 1.8, 0, 0, 5], glasses: ['glasses', 1.5, 0, 0, 23] }[type];
    if (!A) return;
    s.hat = this.add.image(s.x, s.y, A[0]).setOrigin(0.5, 1).setScale(A[1]).setDepth((s.depth || 5) + 1); s.hat.baseAngle = A[2]; s.hatDx = A[3]; s.hatSink = A[4]; fitHat(s);
  }
  partyHat(o, sc, ang, dx, sink) { o.hat = this.add.image(o.x, o.y, 'hat').setOrigin(0.5, 1).setScale(sc).setDepth((o.depth || 0) + 1); o.hat.baseAngle = ang; o.hatDx = dx || 0; o.hatSink = sink == null ? 3 : sink; fitHat(o); return o.hat; }
  async birthday(y, ss) {
    const gy = this.gy, cx = 567, ty = 382;
    // 1) 유나가 바나나 사러 나감
    y.setFlipX(false); y.play('yuna_walk');
    await new Promise((r) => this.tweens.add({ targets: y, x: 1020, duration: 1600, onComplete: r }));
    Sound.sfx('select'); y.setVisible(false);
    await this.wait(500);
    // 2) 숭숭이들의 작전 회의
    ss.forEach((s) => { s.setFlipX(false); s.play('soong_idle'); });
    await this.say(D.sp1);
    const xs = [660, 720, 780, 840];
    ss.forEach((s, i) => { s.play('soong_walk'); this.tweens.add({ targets: [s, s.lb], x: xs[i], duration: 700, onComplete: () => { s.play('soong_idle'); s.setFlipX(true); } }); });
    await this.wait(800);
    // 3) 꾸미기 (유저가 숭숭이들 대신 고른다): 케이크는 처음부터 테이블 위에
    const cake = this.cakeImg = this.add.image(cx, ty, 'cake_berry').setOrigin(0.5, 1).setScale(2).setDepth(4);
    ss.forEach((s) => { s.setDepth(5); s.lb.setDepth(5).setY(gy - 104); });
    this.applyDeco(this.deco);
    if (window.Deco) { const d = await window.Deco.open(this.deco, (dd) => this.applyDeco(dd)); this.applyDeco(d); G.state.deco = d; }
    // 숭숭이 꾸미기 (한 마리씩)
    await this.say(D.sp1b);
    await this.dressStep(ss);
    // 완성! 숭숭이 모션
    Sound.sfx('levelup'); Sound.monkey(1, true); this.confettiBurst(480, 300, 60);
    ss.forEach((s, i) => this.time.delayedCall(i * 120, () => { s.play('soong_win'); this.tweens.add({ targets: s, y: gy - 26, duration: 220, yoyo: true, repeat: 2, ease: 'Quad.out' }); }));
    await this.wait(1300);
    ss.forEach((s) => s.play('soong_idle'));
    await this.say(D.sp2);
    // 촛불 켜기
    const flames = [-12, 0, 12].map((fx) => { const f = this.add.image(cx + fx, ty - 61, 'flame').setOrigin(0.5, 1).setScale(0).setDepth(21);
      this.tweens.add({ targets: f, scale: 2, duration: 200, onComplete: () => this.tweens.add({ targets: f, scaleY: 2.4, scaleX: 1.7, duration: 160 + Math.random() * 80, yoyo: true, repeat: -1 }) }); return f; });
    Sound.sfx('puff');
    const glow = this.add.ellipse(cx, ty - 70, 70, 40, 0xffd27a, 0.22).setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.12, duration: 300, yoyo: true, repeat: -1 });
    // 5) 숨기 + 불 끄기
    await this.say(D.sp3);
    const dark = this.add.rectangle(0, 0, W, H, 0x0c0818, 0).setOrigin(0).setDepth(20);
    Sound.sfx('select'); this.tweens.add({ targets: dark, fillAlpha: 0.72, duration: 300 });
    await this.wait(1400);
    // 6) 유나 귀가
    Sound.sfx('select');
    y.setVisible(true); y.x = 1010; y.setFlipX(true); y.play('yuna_walk');
    await new Promise((r) => this.tweens.add({ targets: y, x: 440, duration: 1700, onComplete: r }));
    y.play('yuna_idle');
    await this.say(D.sp4);
    // 7) 짜잔!
    this.tweens.add({ targets: dark, fillAlpha: 0, duration: 120 });
    Sound.sfx('levelup'); this.cameras.main.flash(400, 255, 250, 235);
    y.setFlipX(false); y.setDepth(5);
    y.hat = this.add.image(y.x, y.y, 'tiara').setOrigin(0.5, 1).setScale(2.1).setDepth(6); y.hat.baseAngle = -8; y.hatSink = 6; y.hatDx = 1;
    const twinkle = () => { if (!y.hat || !y.hat.active) return; const st = this.add.image(y.hat.x + Phaser.Math.Between(-24, 24), y.hat.y - Phaser.Math.Between(10, 30), 'star').setDepth(7).setScale(0.5).setAlpha(0);
      this.tweens.add({ targets: st, alpha: 1, scale: 0.9, angle: 90, duration: 300, yoyo: true, onComplete: () => st.destroy() }); };
    this.time.addEvent({ delay: 700, loop: true, callback: twinkle });
    this.confettiBurst(480, 300, 90); this.confettiBurst(200, 320, 40); this.confettiBurst(760, 320, 40);
    ss.forEach((s) => s.play('soong_win')); Sound.monkey(1, true);
    Sound.bgm('bday');
    await this.say(D.bd4a);
    ss.forEach((s) => s.play('soong_idle'));
    this.dark = dark;
    await this.say(D.bd3);
    await this.say(D.bd4);
    ss.forEach((s) => s.play('soong_win')); Sound.monkey(0.9, true);
    await this.wait(500);
    ss.forEach((s) => s.play('soong_idle'));
    // 촛불 끄기 (연타 미니게임)
    await this.walk(y, cx - 70, 500);
    y.setFlipX(false);
    // 숭숭이들도 케이크 둘레로
    const around = [[400, false], [345, false], [650, true], [710, true]];
    await Promise.all(ss.map((s, i) => new Promise((r) => { s.play('soong_walk'); s.setFlipX(s.x > around[i][0]);
      this.tweens.add({ targets: [s, s.lb], x: around[i][0], duration: 600, onComplete: () => { s.setFlipX(around[i][1]); s.play('soong_idle'); r(); } }); })));
    await this.say(D.bd5);
    Sound.sfx('select'); this.tweens.add({ targets: dark, fillAlpha: 0.6, duration: 400 });
    await this.wait(500);
    await this.candleBlow(y, flames, glow, ss);
    this.tweens.add({ targets: dark, fillAlpha: 0, duration: 300 });
    await this.wait(600);
    // 팡파레
    Sound.sfx('crystal'); this.cameras.main.flash(400, 255, 255, 255); this.cameras.main.shake(200, 0.004);
    for (let i = 0; i < 6; i++) this.time.delayedCall(i * 260, () => { this.confettiBurst(120 + Math.random() * 720, 260 + Math.random() * 80, 45); Sound.sfx('poof');
      this.add.sprite(140 + Math.random() * 680, 120 + Math.random() * 120, 'spark').setScale(3).setDepth(29).play('spark').once('animationcomplete', function () { this.destroy(); }); });
    const ban = txt(this, W / 2, -60, 'HAPPY BIRTHDAY!', 40, '#ffe14a', { fontFamily: FONTB, stroke: '#7a2a52', strokeThickness: 10 }).setOrigin(0.5).setDepth(31);
    this.tweens.add({ targets: ban, y: 74, duration: 900, ease: 'Bounce.out' });
    this.tweens.add({ targets: ban, angle: { from: -3, to: 3 }, duration: 700, yoyo: true, repeat: -1, delay: 900 });
    ss.forEach((s) => s.play('soong_win')); Sound.monkey(1, true);
    y.anims.stop(); y.setFrame(18);
    await this.wait(1600);
    ss.forEach((s) => s.play('soong_idle')); y.setFrame(0);
    await this.say(D.bd6);
    ss.forEach((s) => s.play('soong_win'));
    await this.wait(900);
    await this.groupPhoto(y, ss, [], ban);
    // 마무리 카드
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    await this.wait(1400);
    this.children.list.slice().forEach((o) => { if (o !== this.conf) o.setVisible(false); });
    this.cameras.main.resetFX(); this.cameras.main.setBackgroundColor('#140c20');
    const card = [
      txt(this, W / 2, 190, 'HAPPY BIRTHDAY', 48, '#ffe14a', { fontFamily: FONTB, stroke: '#7a2a52', strokeThickness: 10 }).setOrigin(0.5),
      txt(this, W / 2, 252, '2026. 12. 20', 24, '#ffffff').setOrigin(0.5),
      txt(this, W / 2, 292, T('언제나 숭숭이들이 함께할게요', 'The Soongs will always be with you'), 18, '#e6d6ff').setOrigin(0.5),
      txt(this, W / 2, 470, 'A-NA BIRTHDAY EDITION · SOONG SOONG WORLD', 13, '#a898c8').setOrigin(0.5),
    ].map((t) => t.setDepth(40).setAlpha(0));
    const minis = [400, 450, 510, 560].map((x, i) => { const s = this.add.sprite(x, 420, 'soong', 0).setOrigin(0.5, 62 / 64).setScale(1.2).setDepth(40).setAlpha(0).play('soong_win');
      const h = this.partyHat(s, 1.6, i % 2 ? 8 : -8, 0, 5); h.setDepth(41); this.tweens.add({ targets: [s], y: '-=14', duration: 320, yoyo: true, repeat: -1, delay: i * 140, ease: 'Quad.out' }); return [s, h]; }).flat();
    this.cameras.main.fadeIn(800, 0, 0, 0);
    this.tweens.add({ targets: card.concat(minis), alpha: 1, duration: 900 });
    this.time.delayedCall(600, () => this.confettiBurst(480, 120, 70));
    await this.wait(4800);
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    await this.wait(1400);
  }
  async epilogue() {
    Sound.bgm('ending');
    const y = this.actor('yuna', 560, this.gy, 1.6); y.setFlipX(true);
    y.alpha = 0; this.add.sprite(560, this.gy - 50, 'poof').setScale(4).play('poof').once('animationcomplete', function () { this.destroy(); });
    this.tweens.add({ targets: y, alpha: 1, duration: 600 });
    await this.wait(900);
    await this.say(D.epi1);
    await this.wait(400);
    const p = this.say(D.epi2);
    await this.wait(150);
    y.setFlipX(false);
    await p;
    const ss = [];
    [[680, 1], [740, 2], [800, 3], [860, 4]].forEach(([x, n], i) => {
      this.time.delayedCall(i * 180, () => {
        Sound.sfx('poof'); Sound.monkey(0.9, true); this.add.sprite(x, this.gy - 30, 'poof').setScale(3).play('poof').once('animationcomplete', function () { this.destroy(); });
        const s = this.actor('soong', x, this.gy, 1.35); s.setFlipX(true); s.play('soong_win'); ss.push(s);
        const lb = txt(this, x, this.gy - 92, String(n), 18, '#ffe14a').setOrigin(0.5); s.lb = lb;
      });
    });
    await this.wait(1000);
    await this.say(D.epi3);
    await this.goHome(y, ss);
    await this.birthday(y, ss);
    G.state.cleared = true; G.save();
    this.scene.start('Result');
  }
}
const HEADTOP = {"soong":{"0":[0.1,17],"1":[-0.6,19],"2":[-0.7,18],"3":[-0.5,16],"4":[0.3,16],"5":[0.3,16],"6":[1.0,15],"7":[0.5,15],"8":[0.8,15],"9":[-0.3,17],"10":[0.8,16],"11":[0.6,14],"12":[2.1,20],"13":[1.9,20],"14":[1.2,20],"15":[-1.4,16],"16":[0.4,17],"17":[-0.3,30],"18":[-0.4,17],"19":[-0.9,14],"20":[-0.4,16],"21":[-0.8,18]},"yuna":{"0":[0.0,16],"1":[-0.8,16],"2":[-0.9,16],"3":[0.2,17],"4":[0.2,17],"5":[0.4,16],"6":[2.9,14],"7":[0.9,16],"8":[2.0,14],"9":[0.8,21],"10":[0.4,17],"11":[0.3,21],"12":[0.2,17],"13":[-0.2,16],"14":[0.3,16],"15":[-2.2,14],"16":[0.6,21],"17":[0.3,26],"18":[0.1,4],"19":[0.0,17]},"bslime":{"0":[-1.6,8],"1":[-1.4,8],"2":[-1.6,8],"3":[-1.6,8]},"bsoong":{"0":[0.1,17],"1":[-0.6,19],"2":[-0.7,18],"3":[-0.5,16],"4":[0.3,16],"5":[0.3,16],"6":[1.0,15],"7":[0.5,15],"8":[0.8,15],"9":[-0.3,17],"10":[0.8,16],"11":[0.6,14],"12":[2.1,20],"13":[1.9,20],"14":[1.2,20],"15":[-1.4,16],"16":[0.4,17],"17":[-0.3,30],"18":[-0.4,17],"19":[-0.9,14],"20":[-0.4,16],"21":[-0.8,18]}};
// 모자/왕관을 캐릭터 머리 꼭대기에 맞춰 붙인다 (프레임마다 머리 위치가 달라서 표로 맞춤)
function fitHat(o) {
  const h = o.hat; if (!h || !h.active) return;
  const t = HEADTOP[o.texture.key]; const fr = t && t[o.frame.name];
  const fl = o.flipX ? -1 : 1;
  if (fr) {
    h.x = o.x + (fr[0] + (o.hatDx || 0)) * fl * Math.abs(o.scaleX);
    h.y = o.y + (fr[1] - o.frame.height * o.originY + (o.hatSink == null ? 4 : o.hatSink)) * o.scaleY;
  } else { h.x = o.x; h.y = o.y + (o.hatDy || 0); }
  if (h.baseAngle != null) h.angle = h.baseAngle * fl;
  h.setVisible(o.visible); h.alpha = o.alpha;
}
const EYES = { soong: {"0":[5.4,36.9],"1":[1.0,38.5],"2":[-3.2,37.4],"3":[8.5,37.5],"4":[8.7,35.7],"5":[9.6,37.0],"6":[12.0,35.5],"7":[8.8,34.2],"8":[9.4,33.4],"9":[4.8,36.5],"10":[7.5,36.8],"11":[8.6,36.1],"12":[13.3,39.7],"13":[13.8,41.2],"14":[14.1,39.3],"15":[5.3,27.9],"16":[3.9,36.9],"17":[6.7,51.5],"18":[2.2,31.4],"19":[1.5,27.0],"20":[6.9,29.8]} };
// 숭숭이 액세서리 여러 개를 머리(또는 눈) 위치 기준으로 붙인다
function fitAccs(o) {
  if (!o.accs) return;
  const t = HEADTOP[o.texture.key]; const fr = (t && t[o.frame.name]) || [0, 17];
  const fl = o.flipX ? -1 : 1;
  const sx = Math.abs(o.scaleX);
  o.accs.forEach((a) => { const h = a.img; if (!h || !h.active) return;
    if (a.base) h.setScale(a.base * sx);
    if (a.anchor === 'eyes') {
      const e = EYES[o.texture.key] && EYES[o.texture.key][o.frame.name];
      if (!e) { h.setVisible(false); return; }
      h.x = o.x + (e[0] + a.dx) * fl * sx;
      h.y = o.y + (e[1] - o.frame.height * o.originY + a.sink) * o.scaleY;
      h.angle = (a.ang || 0) * fl; h.setVisible(o.visible); h.alpha = o.alpha; return;
    }
    h.x = o.x + (fr[0] + a.dx) * fl * sx;
    h.y = o.y + (fr[1] - o.frame.height * o.originY + a.sink) * o.scaleY;
    h.angle = (a.ang || 0) * fl; if (a.flip) h.setFlipX(o.flipX);
    h.setVisible(o.visible); h.alpha = o.alpha; });
}
function dressLook(scene, s, look) {
  if (s.accs) s.accs.forEach((a) => a.img.destroy()); s.accs = [];
  if (s.hat) { s.hat.destroy(); s.hat = null; }
  const D0 = (s.depth || 5) + 1;
  const add = (key, sc, dx, sink, ang, opt) => { const eyes = opt && opt.eyes; const img = scene.add.image(s.x, s.y, key).setOrigin(0.5, eyes ? 0.5 : 1).setScale(sc).setDepth(D0 + ((opt && opt.back) ? -0.5 : 0)); if (opt && opt.tint) img.setTint(opt.tint);
    s.accs.push({ img, dx, sink, ang, flip: opt && opt.flip, anchor: eyes ? 'eyes' : null, base: sc / 1.35 }); };
  const L = look || {};
  ({ hat: () => add('hat', 2, 0, 5, -8), crown: () => add('crown', 1.3, 0, 5, 0), bow: () => add('bow', 2, 9, 7, 18), flower: () => add('flowercrown', 1.8, 0, 5, 0), pin: () => add('a_hairpin', 2, 9, 9, 0) }[L.head] || (() => {}))();
  ({ glasses: () => add('glasses', 1.5, 0, 0, 0, { eyes: true, flip: true }), specs: () => add('a_specs', 1.5, 0, 0, 0, { eyes: true, flip: true }), blush: () => add('a_blush', 1.4, 0, 4, 0, { eyes: true }) }[L.face] || (() => {}))();
  ({ bowtie: () => add('a_bowtie', 1.6, 0, 33, 0), scarf: () => add('a_scarf', 1.5, 1, 34, 0, { flip: true }), necklace: () => add('a_necklace', 1.5, 0, 33, 0) }[L.neck] || (() => {}))();
  ({ balloon: () => add('balloon', 2.2, 15, 36, 6, { tint: 0xff8fb1, back: true }), gift: () => add('a_gift', 1.8, 12, 44, 0), flag: () => add('a_flag', 1.8, 15, 40, 0, { flip: true }), plush: () => add('g_miniplush', 0.9, -13, 45, 0) }[L.hand] || (() => {}))();
  fitAccs(s);
}

function ui_paused(scene) { const ui = scene.scene.get('UI'); return ui && ui.paused; }

// ---------------------------------------------------------------- Result
class ResultScene extends Phaser.Scene {
  constructor() { super({ key: 'Result' }); }
  create() {
    const ui = this.scene.get('UI'); ui.setMode('result'); this.scene.bringToTop('UI');
    Sound.bgm('ending');
    const cam = this.cameras.main; cam.fadeIn(1200, 0, 0, 0);
    this.add.image(0, 0, 'bg_room').setOrigin(0);
    const dim = this.add.graphics(); dim.fillStyle(0x0c0614, 0.45); dim.fillRect(0, 0, W, H);
    // THE END + 생일 마무리
    txt(this, W / 2, 70, 'THE END', 44, '#ffe14a', { fontFamily: FONTB, stroke: '#4a1f6b', strokeThickness: 10 }).setOrigin(0.5);
    txt(this, W / 2, 118, 'HAPPY BIRTHDAY!', 26, '#ffffff', { fontFamily: FONTB, stroke: '#7a2a52', strokeThickness: 6 }).setOrigin(0.5);
    txt(this, W / 2, 152, T('숭숭 월드에서 돌아온 유나와 숭숭이들의 생일 파티 끝!', 'The end of Yuna and the Soongs\' birthday party, back from Soong Soong World!'), 16, '#f0d8ff').setOrigin(0.5);
    const gy = 430;
    const y = this.add.sprite(480, gy, 'yuna', 18).setOrigin(0.5, 82 / 84).setScale(2.2);
    y.hat = this.add.image(0, 0, 'tiara').setOrigin(0.5, 1).setScale(2.6); y.hat.baseAngle = -8; y.hatSink = 6; y.hatDx = 1;
    this.tweens.add({ targets: y, y: '-=10', duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const looks = (G.state && G.state.looks) || [{ head: 'hat' }, { head: 'hat' }, { head: 'hat' }, { head: 'hat' }];
    const sp = [[250, false], [340, false], [620, true], [710, true]].map(([x, fl], i) => {
      const s = this.add.sprite(x, gy, 'soong', 18).setOrigin(0.5, 62 / 64).setScale(1.7).setFlipX(fl).play('soong_win'); s.setDepth(1);
      dressLook(this, s, looks[i]);
      this.tweens.add({ targets: s, y: '-=22', duration: 320, yoyo: true, repeat: -1, delay: i * 140, ease: 'Quad.out' });
      return s; });
    this.events.on('update', () => { fitHat(y); sp.forEach(fitAccs); });
    const mkBtn = (x, label, fn) => {
      const bg = this.add.graphics(); panel(bg, x - 110, 468, 220, 46, 0x40285e, 1);
      const t = txt(this, x, 491, label, 22, '#ffffff').setOrigin(0.5);
      const z = this.add.zone(x, 491, 220, 46).setInteractive({ useHandCursor: true }).on('pointerdown', () => { Sound.sfx('ok'); fn(); });
      return { t, z };
    };
    const again = () => { G.newGame(); cam.fadeOut(400); this.time.delayedCall(420, () => this.scene.start('Story', { mode: 'prologue' })); };
    const title = () => { cam.fadeOut(400); this.time.delayedCall(420, () => this.scene.start('Title')); };
    mkBtn(360, T('처음부터 다시 하기', 'Play again'), again); mkBtn(600, T('타이틀로 돌아가기', 'Back to title'), title);
    this.onKey = (k) => { if (k === 'ok') title(); };
    ui.events.on('nav', this.onKey); this.events.once('shutdown', () => ui.events.off('nav', this.onKey));
    G.clearSave();
  }
}
