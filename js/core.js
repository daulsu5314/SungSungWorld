// 숭숭이 대모험 - 공통 상태, 부트/타이틀/스토리/결과 씬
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
    const label = this.add.text(W / 2, H / 2 + 34, '숭숭월드로 가는 중… 0%', { fontFamily: 'sans-serif', fontSize: '18px', color: '#f0d8ff' }).setOrigin(0.5);
    this.load.on('progress', (p) => {
      bar.clear(); bar.fillStyle(0x1a1026, 1); bar.fillRect(W / 2 - 202, H / 2 - 12, 404, 24);
      bar.fillStyle(0xffd94a, 1); bar.fillRect(W / 2 - 198, H / 2 - 8, 396 * p, 16);
      label.setText('숭숭월드로 가는 중… ' + Math.round(p * 100) + '%');
    });
    const A = 'assets/';
    ['forest', 'village', 'castle', 'street'].forEach((n) => this.load.image('bg_' + n, A + 'bg/' + n + '.png'));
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
    ['banana', 'circle', 'crescent', 'crown', 'dust', 'rope', 'shield', 'star', 'wave'].forEach((n) => this.load.image(n, A + 'fx/' + n + '.png'));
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
    const sub = txt(this, lx, 132, '숭숭이 대모험', 33, '#ffffff', { fontFamily: FONTB, stroke: '#7a3a1a', strokeThickness: 8 }).setOrigin(0.5).setScrollFactor(0);
    this.tweens.add({ targets: [logo], y: 70, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // 메뉴
    const hasSave = G.hasSave();
    this.items = [
      { label: '게임 시작', fn: () => this.startNew() },
      { label: '이어하기', fn: () => this.cont(), off: !hasSave },
      { label: '조작 방법', fn: () => ui.openHelp() },
      { label: '사운드 설정', fn: () => ui.openSound() },
    ];
    const mg = this.add.graphics().setScrollFactor(0);
    panel(mg, lx - 140, 178, 280, 196, 0x2a1c40, 0.86);
    this.texts = this.items.map((it, i) => {
      const t = txt(this, lx, 212 + i * 44, it.label, 22, it.off ? '#7d6e93' : '#ffffff').setOrigin(0.5).setScrollFactor(0);
      t.setInteractive({ useHandCursor: !it.off }).on('pointerover', () => { if (!it.off) this.sel(i); }).on('pointerdown', () => { if (!it.off && !ui.modalOpen) { this.sel(i); Sound.sfx('ok'); it.fn(); } });
      return t;
    });
    this.cursor = txt(this, 0, 0, '▶', 22, '#ffd94a').setOrigin(0.5).setScrollFactor(0);
    this.idx = 0; this.sel(0);
    // 안내
    const ng = this.add.graphics().setScrollFactor(0); ng.fillStyle(0x120a1c, 0.72); ng.fillRect(0, 506, W, 34);
    txt(this, W / 2, 523, '비공식 팬메이드 게임 · 하츠투하츠 자체 콘텐츠 ICONIC POWER RACE 모티브 · 공식 콘텐츠와 무관한 비상업적 창작물', 11, '#d9c8ef', { strokeThickness: 0 }).setOrigin(0.5).setScrollFactor(0);
    txt(this, W - 12, 492, '방향키 + Enter 또는 터치로 선택', 11, '#ffffff').setOrigin(1, 0.5).setScrollFactor(0);
    txt(this, 12, 492, '이동 ←→ · 점프 Space · 공격 A · 스킬 QWERF · 궁극기 T', 11, '#ffe14a').setOrigin(0, 0.5).setScrollFactor(0);
    this.onKey = (k) => {
      if (ui.modalOpen) return;
      if (k === 'up') { this.move(-1); } else if (k === 'down') { this.move(1); } else if (k === 'ok') { const it = this.items[this.idx]; if (!it.off) { Sound.sfx('ok'); it.fn(); } }
    };
    ui.events.on('nav', this.onKey);
    this.events.once('shutdown', () => ui.events.off('nav', this.onKey));
  }
  sel(i) { this.idx = i; const t = this.texts[i]; this.cursor.setPosition(t.x - t.width / 2 - 22, t.y); this.texts.forEach((x, j) => { if (!this.items[j].off) x.setColor(j === i ? '#ffe14a' : '#ffffff'); }); }
  move(d) { let i = this.idx; for (let n = 0; n < 4; n++) { i = (i + d + 4) % 4; if (!this.items[i].off) break; } Sound.sfx('select'); this.sel(i); }
  startNew() {
    const go = () => { G.newGame(); this.cameras.main.fadeOut(500, 0, 0, 0); this.time.delayedCall(520, () => this.scene.start('Story', { mode: 'prologue' })); };
    if (G.hasSave()) this.ui.confirm('저장된 진행 상황이 사라집니다.\n처음부터 새로 시작할까요?', go); else go();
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
    this.add.image(0, -96, 'bg_street').setOrigin(0);
    this.cameras.main.fadeIn(700, 0, 0, 0);
    this.gy = 436;
    this.shadowG = this.add.graphics();
    if (this.mode === 'prologue') this.prologue(); else this.epilogue();
  }
  update(t, dt) {
    if (G.state && !ui_paused(this)) G.state.playMs += dt;
    const g = this.shadowG; g.clear(); g.fillStyle(0x000000, 0.22);
    this.children.list.forEach((o) => { if (o.isActor && o.visible && o.alpha > 0.5) g.fillEllipse(o.x, o.shadowY || o.y, 26 * o.scaleX, 6 * o.scaleY); });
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
    // 함께 걸어간다
    y.setFlipX(false); y.play('yuna_walk');
    this.tweens.add({ targets: y, x: 1300, duration: 5200 });
    ss.forEach((s, i) => { s.setFlipX(false); s.play('soong_walk'); this.tweens.add({ targets: [s, s.lb], x: '+=' + 760, duration: 5200, delay: 120 * i }); });
    await this.wait(2800);
    this.cameras.main.fadeOut(2200, 0, 0, 0);
    await this.wait(2400);
    G.state.cleared = true; G.save();
    this.scene.start('Result');
  }
}
function ui_paused(scene) { const ui = scene.scene.get('UI'); return ui && ui.paused; }

// ---------------------------------------------------------------- Result
class ResultScene extends Phaser.Scene {
  constructor() { super({ key: 'Result' }); }
  create() {
    const ui = this.scene.get('UI'); ui.setMode('result'); this.scene.bringToTop('UI');
    Sound.bgm('ending');
    const cam = this.cameras.main; cam.fadeIn(1200, 0, 0, 0);
    this.add.image(-330, 0, 'bg_forest').setOrigin(0);
    const dim = this.add.graphics(); dim.fillStyle(0x0c0614, 0.35); dim.fillRect(0, 0, W, H);
    // THE END 연출
    const end = txt(this, W / 2, 70, 'THE END', 44, '#ffe14a', { fontFamily: FONTB, stroke: '#4a1f6b', strokeThickness: 10 }).setOrigin(0.5);
    txt(this, W / 2, 116, '현실 세계로 귀환 성공!', 22, '#ffffff').setOrigin(0.5);
    txt(this, W / 2, 146, '전설의 분신술사 유나, 그리고 숭숭이들의 모험은 계속된다.', 16, '#f0d8ff').setOrigin(0.5);
    const gy = 444;
    const y = this.add.sprite(230, gy, 'yuna', 18).setOrigin(0.5, 82 / 84).setScale(2.2);
    this.tweens.add({ targets: y, y: gy - 10, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    [100, 160, 300, 360].forEach((x, i) => {
      const s = this.add.sprite(x, gy, 'soong', 18).setOrigin(0.5, 62 / 64).setScale(1.7).play('soong_win');
      this.tweens.add({ targets: s, y: gy - 22, duration: 320, yoyo: true, repeat: -1, delay: i * 140, ease: 'Quad.out' });
    });
    const g = this.add.graphics(); panel(g, 500, 180, 420, 250, 0x2a1c40, 0.9);
    txt(this, 710, 206, 'GAME CLEAR!', 33, '#ffe14a', { fontFamily: FONTB }).setOrigin(0.5);
    const s = G.state || G.fresh();
    const ms = s.playMs || 0; const mm = Math.floor(ms / 60000); const ss2 = Math.floor(ms / 1000) % 60;
    const rows = [['최종 레벨', 'Lv.' + s.level], ['플레이 시간', mm + '분 ' + String(ss2).padStart(2, '0') + '초'], ['처치한 몬스터', s.kills + '마리'], ['사용한 스킬', s.skillsUsed + '회'], ['초능력 결정', s.crystals + ' / 3']];
    rows.forEach((r, i) => {
      txt(this, 530, 244 + i * 32, r[0], 22, '#d9c8ef');
      txt(this, 890, 244 + i * 32, r[1], 22, '#ffffff').setOrigin(1, 0);
    });
    ['crystal_g', 'crystal_o', 'crystal_p'].forEach((c, i) => this.add.sprite(680 + i * 30, 412, c).play(c).setScale(1));
    const mkBtn = (x, label, fn) => {
      const bg = this.add.graphics(); panel(bg, x - 110, 450, 220, 46, 0x40285e, 1);
      const t = txt(this, x, 473, label, 22, '#ffffff').setOrigin(0.5);
      const z = this.add.zone(x, 473, 220, 46).setInteractive({ useHandCursor: true }).on('pointerdown', () => { Sound.sfx('ok'); fn(); });
      return { t, z };
    };
    const again = () => { G.newGame(); cam.fadeOut(400); this.time.delayedCall(420, () => this.scene.start('Story', { mode: 'prologue' })); };
    const title = () => { cam.fadeOut(400); this.time.delayedCall(420, () => this.scene.start('Title')); };
    mkBtn(590, '처음부터 다시 하기', again); mkBtn(830, '타이틀로 돌아가기', title);
    // 클리어 인증서
    const s0 = Object.assign({}, s);
    const cb = this.add.graphics(); panel(cb, 110, 470, 250, 50, 0xb88a10, 1, 0x1a1026, 0xffe14a);
    const ct = txt(this, 235, 495, '★ 클리어 인증서 받기', 22, '#ffffff', { fontFamily: FONTB, stroke: '#5a3a00', strokeThickness: 5 }).setOrigin(0.5);
    this.tweens.add({ targets: ct, scale: 1.06, duration: 500, yoyo: true, repeat: -1 });
    this.add.zone(235, 495, 250, 50).setInteractive({ useHandCursor: true }).on('pointerdown', () => { Sound.sfx('ok'); window.Cert && Cert.open(s0); });
    this.time.delayedCall(2600, () => { if (this.scene.isActive() && window.Cert && !Cert.isOpen()) Cert.open(s0); });
    this.onKey = (k) => { if (window.Cert && Cert.isOpen()) return; if (k === 'ok') title(); };
    ui.events.on('nav', this.onKey); this.events.once('shutdown', () => ui.events.off('nav', this.onKey));
    G.clearSave();
  }
}
