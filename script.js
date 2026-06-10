let cur = '0', prev = '', op = '', fresh = false;
const disp = document.getElementById('mainDisplay');
const expr = document.getElementById('exprLine');
const history = [];

function fmt(n) {
  if (isNaN(n) || !isFinite(n)) return null;
  let s = Math.round(n * 1e10) / 1e10;
  if (Math.abs(s) >= 1e15) return s.toExponential(6);
  return String(s);
}

function compute(a, b, o) {
  a = parseFloat(a); b = parseFloat(b);
  if (o === '÷') return b === 0 ? 'Division by zero' : fmt(a / b);
  if (o === '×') return fmt(a * b);
  if (o === '−') return fmt(a - b);
  if (o === '+') return fmt(a + b);
  return String(b);
}

function factorial(n) {
  n = Math.round(n);
  if (n < 0 || n > 170) return null;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function render(accent) {
  const isErr = ['Division by zero', 'Error', 'Invalid', 'Domain error'].some(e => cur.startsWith(e));
  disp.className = 'main-display' + (isErr ? ' error' : accent ? ' accent' : '');
  disp.textContent = cur;
  expr.textContent = (prev && op) ? (prev + ' ' + op) : '';
}

function pushHistory(expression, result) {
  history.unshift({ expr: expression, val: result });
  if (history.length > 20) history.pop();
  renderHistory();
}

function renderHistory() {
  const panel = document.getElementById('historyPanel');
  const empty = document.getElementById('historyEmpty');
  panel.querySelectorAll('.history-item').forEach(e => e.remove());
  if (history.length === 0) { empty.style.display = 'block'; return; }
  empty.style.display = 'none';
  history.forEach(h => {
    const d = document.createElement('div');
    d.className = 'history-item';
    d.innerHTML = `<span class="expr">${h.expr}</span><span class="val">${h.val}</span>`;
    d.onclick = () => { cur = h.val; fresh = true; render(); };
    panel.insertBefore(d, empty);
  });
}

function toggleHistory() {
  document.getElementById('historyPanel').classList.toggle('open');
}

function setMode(m) {
  document.getElementById('gridBasic').style.display = m === 'basic' ? 'grid' : 'none';
  document.getElementById('gridSci').style.display = m === 'sci' ? 'grid' : 'none';
  document.getElementById('modeBasic').classList.toggle('active', m === 'basic');
  document.getElementById('modeSci').classList.toggle('active', m === 'sci');
}

// ── Rotate ──────────────────────────────────────────────
let rotationDeg = 0;
function rotateCalc() {
  rotationDeg = (rotationDeg + 90) % 360;
  document.querySelector('.container').style.transform = `rotate(${rotationDeg}deg)`;
}

// ── Fullscreen ───────────────────────────────────────────
function toggleFullscreen() {
  const btn = document.getElementById('btnFullscreen');
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
    btn.textContent = '⛶';
    btn.title = 'Exit Fullscreen';
  } else {
    document.exitFullscreen();
    btn.textContent = '⛶';
    btn.title = 'Fullscreen';
  }
}

document.addEventListener('fullscreenchange', () => {
  const btn = document.getElementById('btnFullscreen');
  if (!document.fullscreenElement) {
    btn.textContent = '⛶';
    btn.title = 'Fullscreen';
  }
});

// ── Main action handler ──────────────────────────────────
function action(type, val) {
  const isErr = ['Division by zero', 'Error', 'Invalid', 'Domain error'].some(e => cur.startsWith(e));

  if (type === 'clear') { cur = '0'; prev = ''; op = ''; fresh = false; render(); return; }
  if (type === 'del') {
    if (isErr || fresh) { cur = '0'; fresh = false; }
    else { cur = cur.length > 1 ? cur.slice(0, -1) : '0'; }
    render(); return;
  }
  if (isErr && type !== 'clear') { cur = '0'; fresh = false; }

  if (type === 'digit') {
    if (fresh || cur === '0') { cur = val; fresh = false; }
    else if (cur.length < 14) cur += val;
  } else if (type === 'dot') {
    if (fresh) { cur = '0.'; fresh = false; }
    else if (!cur.includes('.')) cur += '.';
  } else if (type === 'percent') {
    cur = fmt(parseFloat(cur) / 100) || '0';
  } else if (type === 'op') {
    if (op && !fresh) { const r = compute(prev, cur, op); pushHistory(prev + ' ' + op + ' ' + cur, r); prev = r; cur = r; }
    else { prev = cur; }
    op = val; fresh = true;
  } else if (type === 'equals') {
    if (op && prev !== '') {
      const exprStr = prev + ' ' + op + ' ' + cur;
      const r = compute(prev, cur, op);
      expr.textContent = exprStr + ' =';
      pushHistory(exprStr, r);
      cur = r; prev = ''; op = ''; fresh = true;
      render(); return;
    }
  } else if (type === 'paren') {
    if (!cur.includes('(')) cur = '(' + (fresh ? '0' : cur);
    else cur = cur.replace('(', '') + ')';
    fresh = false;
  } else if (type === 'sci') {
    const n = parseFloat(cur);
    let r, label;
    if (val === 'sin')  { r = fmt(Math.sin(n * Math.PI / 180)); label = `sin(${n}°)`; }
    if (val === 'cos')  { r = fmt(Math.cos(n * Math.PI / 180)); label = `cos(${n}°)`; }
    if (val === 'tan')  { r = n % 180 === 90 ? null : fmt(Math.tan(n * Math.PI / 180)); label = `tan(${n}°)`; }
    if (val === 'log')  { r = n <= 0 ? null : fmt(Math.log10(n)); label = `log(${n})`; }
    if (val === 'ln')   { r = n <= 0 ? null : fmt(Math.log(n)); label = `ln(${n})`; }
    if (val === 'sqrt') { r = n < 0 ? null : fmt(Math.sqrt(n)); label = `√(${n})`; }
    if (val === 'sq')   { r = fmt(n * n); label = `${n}²`; }
    if (val === 'pow')  { op = '^'; prev = cur; fresh = true; render(true); return; }
    if (val === 'inv')  { r = n === 0 ? null : fmt(1 / n); label = `1/${n}`; }
    if (val === 'abs')  { r = fmt(Math.abs(n)); label = `|${n}|`; }
    if (val === 'sign') { r = fmt(-n); label = `−(${n})`; }
    if (val === 'fact') { const f = factorial(n); r = f !== null ? String(f) : null; label = `${n}!`; }
    if (val === 'pi')   { cur = fmt(Math.PI); fresh = true; render(true); return; }
    if (val === 'e')    { cur = fmt(Math.E); fresh = true; render(true); return; }

    if (r === null || r === undefined) { cur = 'Domain error'; }
    else { pushHistory(label, r); cur = r; }
    fresh = true;
    render(true); return;
  }

  if (op === '^' && type === 'equals') {
    const r = fmt(Math.pow(parseFloat(prev), parseFloat(cur)));
    pushHistory(`${prev}^${cur}`, r);
    cur = r; prev = ''; op = ''; fresh = true;
    render(true); return;
  }

  render();
}

// ── Ripple effect ────────────────────────────────────────
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', e => {
    const r = document.createElement('span');
    r.className = 'ripple';
    const s = Math.max(btn.offsetWidth, btn.offsetHeight);
    r.style.cssText = `width:${s}px;height:${s}px;left:${e.offsetX - s/2}px;top:${e.offsetY - s/2}px`;
    btn.appendChild(r);
    setTimeout(() => r.remove(), 400);
  });
});

// ── Keyboard support ─────────────────────────────────────
document.addEventListener('keydown', e => {
  const map = {
    '0':'0','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6','7':'7','8':'8','9':'9',
    '.':'.', 'Enter':'=', '=':'=', 'Backspace':'bs', 'Delete':'c', 'Escape':'c',
    '+':'+', '-':'−', '*':'×', '/':'÷', '%':'%', 'F11':'fs'
  };
  const k = map[e.key];
  if (!k) return;
  if (k !== 'fs') e.preventDefault();
  if ('0123456789'.includes(k)) action('digit', k);
  else if (k === '.') action('dot');
  else if (k === '=') action('equals');
  else if (k === 'bs') action('del');
  else if (k === 'c') action('clear');
  else if (k === '%') action('percent');
  else if ('÷×−+'.includes(k)) action('op', k);
  else if (k === 'fs') toggleFullscreen();
});

render();
