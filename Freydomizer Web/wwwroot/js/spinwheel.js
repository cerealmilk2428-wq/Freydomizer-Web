// Robust client for SpinWheel: event delegation, detailed network errors, reliable UI updates
(() => {
  const apiBase = '/SpinWheel';
  const canvas = document.getElementById('wheelCanvas');
  if (!canvas) {
    console.error('spinwheel.js: canvas #wheelCanvas not found');
    return;
  }
  const ctx = canvas.getContext('2d');
  const spinBtn = document.getElementById('spinBtn');
  const addBtn = document.getElementById('addBtn');
  const nameInput = document.getElementById('nameInput');
  const prizeListEl = document.getElementById('prizeList');
  const resultEl = document.getElementById('result');
  const resetBtn = document.getElementById('resetBtn');

  let prizes = [];
  let colors = [];
  let currentRotation = 0;
  let isSpinning = false;

  function randColor(i, total) {
    const hue = Math.round((i / Math.max(1, total)) * 360);
    return `hsl(${hue} 75% 55%)`;
  }

  async function fetchPrizes() {
    try {
      const res = await fetch(`${apiBase}?handler=GetPrizes`);
      if (!res.ok) throw new Error(`GET prizes failed: ${res.status} ${res.statusText}`);
      const json = await res.json();
      if (!Array.isArray(json) || json.length === 0) {
        prizes = ["Prize 1","Prize 2","Prize 3","Prize 4","Prize 5","Prize 6"];
      } else {
        prizes = json;
      }
      colors = prizes.map((_, i) => randColor(i, prizes.length));
      renderPrizeList();
      drawWheel();
    } catch (err) {
      console.error('fetchPrizes error:', err);
      alert('Could not load participants. Check console/network for details.');
    }
  }

  function renderPrizeList() {
    if (!prizeListEl) return;
    prizeListEl.innerHTML = '';
    prizes.forEach((p, i) => {
      const li = document.createElement('li');
      li.dataset.index = String(i);
      li.innerHTML = `
        <span>${escapeHtml(p)}</span>
        <div style="display:flex;gap:8px">
          <button class="btn secondary remove-btn" data-index="${i}" aria-label="Remove ${escapeHtml(p)}">Remove</button>
        </div>`;
      prizeListEl.appendChild(li);
    });
  }

  // Delegated remove handler
  if (prizeListEl) {
    prizeListEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button.remove-btn');
      if (!btn) return;
      ev.preventDefault();
      const idx = Number(btn.dataset.index);
      if (!Number.isFinite(idx)) {
        console.error('remove: invalid index', btn.dataset.index);
        return;
      }
      removePrize(idx);
    });
  }

  function escapeHtml(s){
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  }

  function drawWheel() {
    if (!ctx || !canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = canvas.clientWidth || 600;
    const cssH = canvas.clientHeight || 600;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);

    const radius = Math.min(canvas.width, canvas.height) / 2 - 10 * dpr;
    const total = Math.max(1, prizes.length);
    const arc = (2 * Math.PI) / total;
    ctx.lineWidth = 2 * dpr;
    ctx.strokeStyle = '#0b1220';
    ctx.font = `${16 * dpr}px Arial`;
    ctx.textAlign = 'right';

    for (let i = 0; i < total; i++) {
      const start = i * arc;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, start, start + arc);
      ctx.closePath();
      ctx.fillStyle = colors[i] || randColor(i, total);
      ctx.fill();
      ctx.stroke();

      ctx.save();
      ctx.rotate(start + arc / 2);
      ctx.fillStyle = '#021420';
      const text = prizes[i] ?? '';
      const maxChars = 18;
      const displayText = text.length > maxChars ? text.slice(0, maxChars - 1) + '…' : text;
      ctx.fillText(displayText, radius - 18 * dpr, 6 * dpr);
      ctx.restore();
    }
    ctx.restore();
  }

  function determineWinnerByRotation(rotDegrees) {
    if (prizes.length === 0) return '';
    const finalDeg = ((rotDegrees % 360) + 360) % 360;
    const normalized = (360 - finalDeg) % 360;
    const sliceAngle = 360 / prizes.length;
    const index = Math.floor(normalized / sliceAngle) % prizes.length;
    return prizes[index] ?? '';
  }

  function animateRotation(targetRotation, duration = 4200) {
    if (isSpinning) return;
    isSpinning = true;
    const startTime = performance.now();
    const initial = currentRotation;
    const delta = targetRotation - initial;

    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const deg = initial + delta * eased;
      canvas.style.transform = `rotate(${deg}deg)`;
      if (t < 1) requestAnimationFrame(step);
      else {
        currentRotation = ((targetRotation % 360) + 360) % 360;
        isSpinning = false;
        const winner = determineWinnerByRotation(currentRotation);
        if (resultEl) resultEl.textContent = `Winner: ${winner}`;
      }
    }
    requestAnimationFrame(step);
  }

  function pickTargetIndex() {
    if (prizes.length === 0) return 0;
    return Math.floor(Math.random() * prizes.length);
  }

  async function spin() {
    if (isSpinning || prizes.length === 0) return;
    let durationSeconds = 5;
    try {
      const sel = document.querySelector('input[name="spinDuration"]:checked');
      if (sel && sel.value) durationSeconds = parseInt(sel.value, 10) || 5;
    } catch { durationSeconds = 5; }

    const targetIndex = pickTargetIndex();
    const sliceAngle = 360 / prizes.length;
    const targetMidAngle = (targetIndex + 0.5) * sliceAngle;

    const extraSpins = durationSeconds >= 10 ? (Math.floor(Math.random() * 3) + 6) : (Math.floor(Math.random() * 2) + 3);
    const finalRotation = extraSpins * 360 + targetMidAngle;
    const targetRotation = currentRotation + finalRotation;
    const durationMs = durationSeconds * 1000 + Math.floor(Math.random() * 800);

    animateRotation(targetRotation, durationMs);
  }

  async function addPrize(newPrize) {
    const trimmed = (newPrize || '').trim();
    if (!trimmed) return alert('Enter a non-empty name.');
    try {
      const res = await fetch(`${apiBase}?handler=AddPrizeAjax`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ newPrize: trimmed })
      });
      const text = await res.text();
      if (!res.ok) {
        console.error('AddPrize response error:', res.status, text);
        throw new Error(`Add failed: ${res.status}`);
      }
      let json;
      try { json = JSON.parse(text); } catch (ex) { console.error('AddPrize invalid JSON:', text); throw ex; }
      if (!Array.isArray(json)) { console.error('AddPrize returned not-array', json); throw new Error('Invalid server response'); }
      prizes = json;
      colors = prizes.map((_, i) => randColor(i, prizes.length));
      renderPrizeList();
      drawWheel();
      if (nameInput) { nameInput.value = ''; nameInput.focus(); }
    } catch (err) {
      console.error('addPrize error:', err);
      alert('Could not add participant. Check console/network for details.');
    }
  }

  async function removePrize(index) {
    if (!Number.isFinite(index)) return;
    try {
      const res = await fetch(`${apiBase}?handler=RemovePrizeAjax`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ index })
      });
      const text = await res.text();
      if (!res.ok) {
        console.error('RemovePrize response error:', res.status, text);
        throw new Error(`Remove failed: ${res.status}`);
      }
      let json;
      try { json = JSON.parse(text); } catch (ex) { console.error('RemovePrize invalid JSON:', text); throw ex; }
      if (!Array.isArray(json)) { console.error('RemovePrize returned not-array', json); throw new Error('Invalid server response'); }
      prizes = json;
      colors = prizes.map((_, i) => randColor(i, prizes.length));
      renderPrizeList();
      drawWheel();
    } catch (err) {
      console.error('removePrize error:', err);
      alert('Could not remove participant. Check console/network for details.');
    }
  }

  async function resetPrizes() {
    try {
      const res = await fetch(`${apiBase}?handler=ResetPrizesAjax`, { method: 'POST', headers: { 'Accept': 'application/json' } });
      const text = await res.text();
      if (!res.ok) { console.error('Reset response:', res.status, text); throw new Error('Reset failed'); }
      const json = JSON.parse(text);
      if (!Array.isArray(json)) throw new Error('Invalid reset response');
      prizes = json;
      colors = prizes.map((_, i) => randColor(i, prizes.length));
      renderPrizeList();
      drawWheel();
    } catch (err) {
      console.error('resetPrizes error:', err);
      alert('Could not reset participants. Check console/network for details.');
    }
  }

  if (addBtn) addBtn.addEventListener('click', () => addPrize(nameInput?.value));
  if (nameInput) nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addPrize(nameInput.value); });
  if (spinBtn) spinBtn.addEventListener('click', spin);
  if (resetBtn) resetBtn.addEventListener('click', resetPrizes);

  window.addEventListener('resize', drawWheel);

  fetchPrizes();
})();