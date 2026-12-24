// 숭숭 월드 - 숭숭이 꾸미기 (1~4호를 한 마리씩: 머리/얼굴/목/손)
(function () {
  const $ = (id) => document.getElementById(id);
  const PARTS = [
    ['head', T('머리', 'Head'), [['hat', T('고깔모자', 'Party hat')], ['crown', T('왕관', 'Crown')], ['bow', T('리본', 'Bow')], ['flower', T('꽃 화관', 'Flower crown')], ['pin', T('꽃 핀', 'Flower pin')], ['none', T('없음', 'None')]]],
    ['face', T('얼굴', 'Face'), [['glasses', T('선글라스', 'Sunglasses')], ['specs', T('동그란 안경', 'Round glasses')], ['blush', T('하트 볼', 'Heart cheeks')], ['none', T('없음', 'None')]]],
    ['neck', T('목', 'Neck'), [['bowtie', T('나비넥타이', 'Bow tie')], ['scarf', T('목도리', 'Scarf')], ['necklace', T('목걸이', 'Necklace')], ['none', T('없음', 'None')]]],
    ['hand', T('손', 'Hand'), [['balloon', T('풍선', 'Balloon')], ['gift', T('선물', 'Gift')], ['flag', T('깃발', 'Flag')], ['plush', T('노숭이 인형', 'Soong plushie')], ['none', T('없음', 'None')]]],
  ];
  let looks = null, sel = 0, part = 'head', same = false, onChange = null, onSel = null, done = null;
  const click = () => { if (window.Sound) Sound.sfx('select'); };
  const emit = () => { if (onChange) onChange(looks.map((l) => Object.assign({}, l)), sel); };
  function render() {
    const sb = $('dressWho'); sb.innerHTML = '';
    T(['1호', '2호', '3호', '4호'], ['#1', '#2', '#3', '#4']).forEach((l, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'who'; b.textContent = l;
      b.setAttribute('aria-pressed', !same && sel === i ? 'true' : 'false'); b.disabled = same;
      b.addEventListener('click', () => { sel = i; render(); click(); if (onSel) onSel(i); });
      sb.appendChild(b);
    });
    const sm = document.createElement('label'); sm.className = 'same';
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = same;
    cb.addEventListener('change', () => { same = cb.checked; if (same) { const L = Object.assign({}, looks[sel]); looks = looks.map(() => Object.assign({}, L)); emit(); } render(); click(); });
    sm.appendChild(cb); sm.appendChild(document.createTextNode(T(' 4마리 똑같이', ' Same for all 4'))); sb.appendChild(sm);
    const pt = $('dressParts'); pt.innerHTML = '';
    PARTS.forEach(([k, l]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.textContent = l; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', part === k ? 'true' : 'false'); b.addEventListener('click', () => { part = k; render(); click(); }); pt.appendChild(b);
    });
    const op = $('dressOpts'); op.innerHTML = '';
    PARTS.find((p) => p[0] === part)[2].forEach(([v, l]) => {
      const curV = looks[sel][part] || 'none';
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opt opt-dress-' + part + '-' + v; b.textContent = l;
      b.setAttribute('aria-pressed', curV === v ? 'true' : 'false');
      b.addEventListener('click', () => { if (same) looks.forEach((L) => { L[part] = v; }); else looks[sel][part] = v; render(); emit(); click(); });
      op.appendChild(b);
    });
  }
  window.Dress = {
    isOpen() { return $('dress').classList.contains('on'); },
    open(start, cb, selCb) {
      looks = start.map((l) => Object.assign({}, l)); sel = 0; part = 'head'; same = false; onChange = cb; onSel = selCb;
      render(); $('dress').classList.add('on'); if (onSel) onSel(0);
      setTimeout(() => { const f = document.querySelector('#dressWho .who'); if (f) f.focus(); }, 50);
      return new Promise((res) => { done = res; });
    },
  };
  $('dressRandom').addEventListener('click', () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)][0];
    const one = () => { const L = {}; PARTS.forEach(([k, , o]) => { L[k] = pick(o); }); return L; };
    if (same) { const L = one(); looks = looks.map(() => Object.assign({}, L)); } else looks[sel] = one();
    render(); emit(); if (window.Sound) Sound.sfx('poof');
  });
  $('dressDone').addEventListener('click', () => {
    if (!done) return; $('dress').classList.remove('on'); if (window.IN) IN.clear();
    const d = done; done = null; d(looks.map((l) => Object.assign({}, l)));
  });
  window.addEventListener('keydown', (e) => { if (window.Dress.isOpen()) e.stopImmediatePropagation(); }, true);
})();
