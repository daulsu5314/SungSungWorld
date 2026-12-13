// 숭숭 월드 - WebAudio 칩튠 사운드 (외부 음원 없이 합성)
(function () {
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freq(n) {
    const m = /^([A-G]#?)(\d)$/.exec(n);
    if (!m) return 0;
    const midi = NOTE[m[1]] + (parseInt(m[2], 10) + 1) * 12;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  function parse(str, total) {
    const out = []; let t = 0;
    for (const tok of str.trim().split(/\s+/)) {
      const [n, b] = tok.split(':'); const beats = parseFloat(b || '1');
      if (t >= total) break;
      out.push({ t, n, d: Math.min(beats, total - t) }); t += beats;
    }
    return out;
  }
  // 오리지널 루프 (마디 단위 코드 + 멜로디)
  const TRACKS = {
    title: { bpm: 128, wave: 'square', bass: ['G2', 'E2', 'C2', 'D2', 'G2', 'E2', 'C2', 'D2'],
      mel: 'G4:1 B4:1 D5:1 G5:1 F#5:1 D5:1 E5:2 C5:1 E5:1 G5:1 C6:1 B5:1 G5:1 A5:2 B5:1 A5:1 G5:1 E5:1 D5:1 B4:1 C5:1 D5:1 E5:2 D5:1 B4:1 G4:2 -:2' + ' G4:1 B4:1 D5:1 G5:1 A5:1 G5:1 E5:2 C5:1 E5:1 G5:1 C6:1 B5:2 A5:2 G5:1 F#5:1 E5:1 F#5:1 G5:4 -:4' },
    street: { bpm: 104, wave: 'triangle', bass: ['C2', 'A1', 'F1', 'G1'],
      mel: 'E5:1 G5:1 E5:1 D5:1 C5:2 D5:1 E5:1 A4:2 C5:1 D5:1 E5:3 -:1 F5:1 E5:1 D5:1 C5:1 D5:2 G4:2' },
    forest: { bpm: 140, wave: 'square', bass: ['C2', 'G1', 'A1', 'F1', 'C2', 'G1', 'F1', 'G1'],
      mel: 'C5:1 E5:1 G5:1 E5:1 D5:1 G5:1 B4:2 C5:1 E5:1 A5:1 G5:1 F5:1 E5:1 C5:2 E5:1 G5:1 C6:1 G5:1 F5:1 A5:1 D5:2 E5:1 D5:1 C5:1 B4:1 C5:2 G4:2' + ' C5:1 D5:1 E5:1 G5:1 A5:1 G5:1 E5:2 F5:1 E5:1 D5:1 C5:1 D5:2 G4:2 A4:1 C5:1 F5:1 E5:1 D5:1 C5:1 A4:2 B4:1 C5:1 D5:1 F5:1 E5:2 D5:2' },
    village: { bpm: 112, wave: 'triangle', bass: ['F2', 'C2', 'D2', 'A#1', 'F2', 'C2', 'A#1', 'C2'],
      mel: 'A4:1 C5:1 F5:2 E5:1 C5:1 G4:2 A4:1 D5:1 F5:1 E5:1 D5:2 -:2 A#4:1 D5:1 F5:1 A5:1 G5:2 F5:1 E5:1 F5:3 -:1 C5:1 E5:1 G5:1 E5:1' + ' F5:2 A5:2 G5:1 E5:1 C5:2 D5:1 F5:1 A5:1 G5:1 F5:2 D5:2 A#4:1 C5:1 D5:1 F5:1 E5:2 C5:2 F5:4 -:4' },
    castle: { bpm: 100, wave: 'square', bass: ['A1', 'F1', 'G1', 'E1', 'A1', 'F1', 'D2', 'E1'],
      mel: 'A4:1 C5:1 E5:2 D5:1 C5:1 B4:2 C5:1 E5:1 A5:2 G5:1 E5:1 F5:2 E5:1 D5:1 C5:1 B4:1 C5:2 A4:2 B4:1 C5:1 D5:1 E5:1 G#4:4' + ' A4:1 E5:1 A5:2 G5:1 F5:1 E5:2 F5:1 E5:1 D5:1 C5:1 D5:2 A4:2 F5:1 E5:1 D5:1 C5:1 B4:2 C5:1 D5:1 E5:3 -:1 G#4:2 B4:2' },
    boss: { bpm: 168, wave: 'sawtooth', bass: ['E2', 'E2', 'C2', 'D2', 'E2', 'E2', 'C2', 'B1'],
      mel: 'E5:0.5 E5:0.5 G5:0.5 E5:0.5 B5:1 A5:1 G5:0.5 F#5:0.5 E5:1 D5:1 B4:1 E5:0.5 E5:0.5 G5:0.5 A5:0.5 B5:1 D6:1 C6:2 B5:2 E5:0.5 G5:0.5 B5:0.5 E6:0.5 D6:1 B5:1 C6:1 A5:1 G5:1 F#5:1' + ' E5:1 G5:1 F#5:1 D5:1 E5:2 -:2 G5:0.5 A5:0.5 B5:1 A5:1 G5:1 F#5:1 D5:1 E5:2 C6:1 B5:1 A5:1 G5:1 F#5:1 G5:1 A5:1 B5:1 E5:4' },
    bday: { bpm: 112, wave: 'square', bass: ['C2', 'G1', 'G1', 'C2', 'F1', 'F1', 'G1', 'C2'],
      mel: 'G4:0.75 G4:0.25 A4:1 G4:1 C5:1 B4:2 G4:0.75 G4:0.25 A4:1 G4:1 D5:1 C5:2 G4:0.75 G4:0.25 G5:1 E5:1 C5:1 B4:1 A4:2 F5:0.75 F5:0.25 E5:1 C5:1 D5:1 C5:3 -:4' },
    ending: { bpm: 88, wave: 'triangle', bass: ['C2', 'G1', 'A1', 'E1', 'F1', 'C2', 'F1', 'G1'],
      mel: 'E5:2 D5:1 C5:1 D5:2 G4:2 C5:2 B4:1 A4:1 B4:2 E4:2 F4:1 A4:1 C5:2 G4:1 C5:1 E5:2 F5:1 E5:1 D5:1 C5:1 D5:4' + ' E5:2 G5:1 E5:1 D5:2 B4:2 C5:1 D5:1 E5:2 A4:2 -:1 A4:1 C5:1 F5:1 E5:2 C5:2 D5:2 B4:2 C5:4' },
  };

  const S = {
    ctx: null, master: null, bgmGain: null, sfxGain: null, settings: { bgm: true, sfx: true, vol: 0.8 },
    cur: null, timer: null, nextT: 0, step: 0, track: null, seq: null,
    load() {
      try { const s = JSON.parse(localStorage.getItem('ssw_sound') || 'null'); if (s) Object.assign(this.settings, s); } catch (e) {}
    },
    save() { try { localStorage.setItem('ssw_sound', JSON.stringify(this.settings)); } catch (e) {} },
    init() {
      if (this.ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.gain.value = this.settings.vol; this.master.connect(this.ctx.destination);
        this.bgmGain = this.ctx.createGain(); this.bgmGain.gain.value = this.settings.bgm ? 0.16 : 0; this.bgmGain.connect(this.master);
        this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = this.settings.sfx ? 0.5 : 0; this.sfxGain.connect(this.master);
      } catch (e) { this.ctx = null; }
    },
    unlock() { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); if (this.pending) { const p = this.pending; this.pending = null; this.bgm(p); } },
    apply() {
      if (!this.ctx) return;
      this.bgmGain.gain.value = this.settings.bgm ? 0.16 : 0;
      this.sfxGain.gain.value = this.settings.sfx ? 0.5 : 0;
      this.master.gain.value = this.settings.vol;
      this.save();
    },
    tone(f, dur, type, vol, slide, when, dest) {
      if (!this.ctx || !f) return;
      const t = when || this.ctx.currentTime;
      const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfxGain); o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol, fq, when, hp) {
      if (!this.ctx) return;
      const t = when || this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const f = this.ctx.createBiquadFilter(); f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = fq || 2000;
      const g = this.ctx.createGain(); g.gain.value = vol || 0.3;
      src.connect(f); f.connect(g); g.connect(this.sfxGain); src.start(t);
    },
    sfx(name) {
      if (!this.ctx || !this.settings.sfx) return;
      const t = this.ctx.currentTime;
      switch (name) {
        case 'jump': this.tone(300, 0.14, 'square', 0.18, 620); break;
        case 'land': this.noise(0.06, 0.15, 500); break;
        case 'shot': this.tone(900, 0.12, 'square', 0.12, 300); this.tone(1400, 0.08, 'triangle', 0.08, 700); break;
        case 'hit': this.noise(0.08, 0.32, 1800); this.tone(200, 0.08, 'square', 0.15, 90); break;
        case 'crit': this.noise(0.12, 0.4, 3000); this.tone(1200, 0.12, 'square', 0.15, 400); break;
        case 'hurt': this.tone(240, 0.22, 'sawtooth', 0.22, 80); this.noise(0.1, 0.2, 900); break;
        case 'kill': this.tone(520, 0.08, 'square', 0.15, 260); this.tone(260, 0.16, 'triangle', 0.18, 90, t + 0.05); break;
        case 'levelup': ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => this.tone(freq(n), 0.18, 'square', 0.16, 0, t + i * 0.07)); break;
        case 'unlock': ['G5', 'B5', 'D6', 'G6'].forEach((n, i) => this.tone(freq(n), 0.3, 'triangle', 0.22, 0, t + i * 0.09)); break;
        case 'poof': this.noise(0.18, 0.2, 2500, 0, true); this.tone(600, 0.15, 'sine', 0.12, 1400); break;
        case 'rush': this.noise(0.3, 0.25, 1200); this.tone(200, 0.3, 'square', 0.12, 700); break;
        case 'smash': this.noise(0.4, 0.5, 400); this.tone(120, 0.35, 'sawtooth', 0.3, 40); break;
        case 'banana': this.tone(700, 0.1, 'triangle', 0.15, 1100); break;
        case 'guard': ['E5', 'G#5', 'B5'].forEach((n, i) => this.tone(freq(n), 0.4, 'sine', 0.2, 0, t + i * 0.05)); break;
        case 'ult': this.noise(1.2, 0.4, 600); ['C4', 'G4', 'C5', 'E5', 'G5', 'C6'].forEach((n, i) => this.tone(freq(n), 0.6, 'square', 0.14, 0, t + i * 0.08)); break;
        case 'boom': this.noise(0.6, 0.55, 300); this.tone(90, 0.5, 'sawtooth', 0.3, 30); break;
        case 'warn': for (let i = 0; i < 3; i++) { this.tone(880, 0.18, 'square', 0.12, 0, t + i * 0.36); this.tone(660, 0.18, 'square', 0.12, 0, t + i * 0.36 + 0.18); } break;
        case 'tele': this.tone(1200, 0.12, 'square', 0.08, 1500); break;
        case 'crystal': ['E6', 'B5', 'G#6', 'E7'].forEach((n, i) => this.tone(freq(n), 0.5, 'sine', 0.2, 0, t + i * 0.12)); break;
        case 'portal': this.tone(200, 0.8, 'sine', 0.25, 1200); this.noise(0.8, 0.12, 3000, 0, true); break;
        case 'select': this.tone(880, 0.06, 'square', 0.12); break;
        case 'shutter': this.noise(0.04, 0.35, 5000); this.noise(0.06, 0.25, 3000, t + 0.09); this.tone(1800, 0.03, 'square', 0.08, 0, t + 0.09); break;
        case 'puff': this.noise(0.12, 0.12, 1200); break;
        case 'ok': this.tone(660, 0.07, 'square', 0.12); this.tone(990, 0.1, 'square', 0.12, 0, t + 0.06); break;
        case 'blip': this.tone(1500 + Math.random() * 200, 0.025, 'square', 0.04); break;
        case 'soong': { const b = 520 + Math.random() * 160; this.tone(b, 0.09, 'triangle', 0.22, b * 1.5); this.tone(b * 1.2, 0.1, 'triangle', 0.18, b * 0.9, t + 0.1); break; }
        case 'heal': ['C6', 'E6', 'G6'].forEach((n, i) => this.tone(freq(n), 0.15, 'triangle', 0.15, 0, t + i * 0.06)); break;
        case 'fall': this.tone(900, 1.2, 'triangle', 0.25, 80); break;
        case 'die': ['G4', 'E4', 'C4', 'G3'].forEach((n, i) => this.tone(freq(n), 0.3, 'triangle', 0.2, 0, t + i * 0.2)); break;
      }
    },
    bgm(name) {
      if (this.cur === name) return;
      this.stopBgm(); this.cur = name;
      if (!this.ctx || this.ctx.state !== 'running') { this.pending = name; this.cur = null; return; }
      const tr = TRACKS[name]; if (!tr) return;
      const total = tr.bass.length * 4;
      this.track = tr; this.seq = parse(tr.mel, total); this.total = total;
      this.beat = 60 / tr.bpm; this.loopStart = this.ctx.currentTime + 0.1; this.sched = 0; this.loops = 0;
      this.timer = setInterval(() => this.pump(), 60); this.pump();
    },
    pump() {
      if (!this.ctx || !this.track) return;
      const ahead = this.ctx.currentTime + 0.25; const tr = this.track; const B = this.beat;
      while (true) {
        const base = this.loopStart + this.loops * this.total * B;
        // melody
        if (this.sched < this.seq.length) {
          const ev = this.seq[this.sched]; const when = base + ev.t * B;
          if (when > ahead) break;
          if (ev.n !== '-') {
            this.tone(freq(ev.n), Math.max(0.08, ev.d * B * 0.9), tr.wave, tr.wave === 'sawtooth' ? 0.07 : 0.12, 0, when, this.bgmGain);
          }
          this.sched++;
        } else {
          // bass & drums for this loop scheduled once at loop rollover
          this.loops++; this.sched = 0;
          continue;
        }
        if (this.sched === 1) this.schedBass(base);
      }
    },
    schedBass(base) {
      const tr = this.track; const B = this.beat;
      tr.bass.forEach((root, bar) => {
        const f = freq(root);
        for (let b = 0; b < 4; b++) {
          const w = base + (bar * 4 + b) * B;
          this.tone(b % 2 ? f * 2 : f, B * 0.8, 'triangle', 0.22, 0, w, this.bgmGain);
          // hi-hat
          this.hat(w + B * 0.5);
          if (b === 0 || b === 2) this.kick(w);
        }
      });
    },
    hat(w) {
      if (!this.ctx) return;
      const len = Math.floor(this.ctx.sampleRate * 0.03);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = this.ctx.createBufferSource(); s.buffer = buf; const f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      const g = this.ctx.createGain(); g.gain.value = 0.12; s.connect(f); f.connect(g); g.connect(this.bgmGain); s.start(w);
    },
    kick(w) { this.tone(140, 0.12, 'sine', 0.5, 45, w, this.bgmGain); },
    stopBgm() {
      if (this.timer) clearInterval(this.timer); this.timer = null; this.track = null; this.cur = null; this.pending = null;
      if (this.ctx && this.bgmGain) {
        // 짧은 페이드로 남은 예약음을 끊는다
        const old = this.bgmGain; const g = this.ctx.createGain(); g.gain.value = this.settings.bgm ? 0.16 : 0; g.connect(this.master);
        old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 600);
        this.bgmGain = g;
      }
    },
  };
  // ---- 영상에서 추출한 목소리 효과음
  const VOICES = ['soong_hi', 'soong_one', 'soong_q', 'soong_call', 'ukiki', 'oh_soong', 'soong_soft', 'protect', 'good', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm_murmur'];
  const SOFT = ['m1', 'm4', 'm5', 'm6'];   // 숭숭… (작게)
  const LOUD = ['m2', 'm3', 'm7', 'm8'];   // 숭숭! / 숭!
  const MONKEY = SOFT.concat(LOUD);
  S.buf = {}; S.lastVoice = 0;
  S.loadVoices = function () {
    if (!this.ctx || this.voicesLoading) return; this.voicesLoading = true;
    VOICES.forEach((k) => {
      fetch('assets/sfx/' + k + '.mp3').then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => this.ctx.decodeAudioData(ab, res, rej)))
        .then((b) => { this.buf[k] = b; }).catch(() => {});
    });
  };
  // name: 클립 이름, rate: 재생 속도(음높이), vol: 음량, force: 겹침 제한 무시
  S.voice = function (name, rate, vol, force) {
    if (!this.ctx || !this.settings.sfx) return false;
    const b = this.buf[name]; if (!b) return false;
    const now = this.ctx.currentTime;
    if (!force && now - this.lastVoice < 0.18) return true;
    this.lastVoice = now;
    const src = this.ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = rate || 1;
    const g = this.ctx.createGain(); g.gain.value = (vol == null ? 1 : vol) * 1.6;
    src.connect(g); g.connect(this.sfxGain); src.start(now);
    return true;
  };
  // 원숭이(숭숭이)들이 작게 숭숭거리는 목소리
  S.monkey = function (vol, force, rate, list) {
    const L = list || MONKEY; const k = L[(Math.random() * L.length) | 0];
    if (!this.voice(k, rate || (0.95 + Math.random() * 0.15), vol == null ? 1 : vol, force)) this.sfx('soong');
  };
  // 숭숭이 대사: 원숭이 목소리 / 다크 숭숭은 낮게
  S.soongLine = function (who, text) {
    const r = 0.96 + Math.random() * 0.1;
    let ok;
    if (who === 'giant') { this.tone(180, 0.22, 'sine', 0.22, 90); this.tone(260, 0.18, 'sine', 0.16, 120, (this.ctx ? this.ctx.currentTime : 0) + 0.18); return; }
    if (who === 'shadow') ok = this.voice('m7', 0.8, 1, true);
    else if (who === 'dark') ok = this.voice('m7', 0.62, 1.1, true);
    else if (who === 'guard') ok = this.voice('m5', 0.9, 1, true);
    else if (who === 'all') ok = this.voice(/!/.test(text) ? 'm3' : 'm_murmur', r, 1, true);
    else if (/[?？]/.test(text)) ok = this.voice('m1', 1.15, 1, true);
    else { this.monkey(1, true, r, /!/.test(text) ? LOUD : SOFT); return; }
    if (!ok) this.sfx('soong');
  };
  // 유나가 아가들을 부르는 목소리 (스킬 사용)
  S.yunaCall = function (id) {
    const map = { q: 'soong_one', w: 'soong_call', e: 'soong_hi', f: 'ukiki', r: 'protect', a: 'oh_soong' };
    if (map[id]) this.voice(map[id], 1, 1, true);
  };
  // 숭숭이들이 스킬 쓰고 돌아오면: "잘했어 잘했어"
  S.lastGood = 0;
  S.goodJob = function () {
    if (!this.ctx) return; const now = this.ctx.currentTime;
    if (now - this.lastGood < 6) return;
    this.lastGood = now; this.voice('good', 1, 0.9, true);
  };
  const _init = S.init.bind(S);
  S.init = function () { _init(); this.loadVoices(); };
  S.load();
  window.Sound = S;
})();
