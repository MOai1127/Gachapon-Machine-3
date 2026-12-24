(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = 'goldenLuckyDraw.v1';
  const PRIZES = [
    { id: 1, name: '雪人積木', image: 'assets/gift-1.webp', total: 4 },
    { id: 2, name: '聖誕小火車', image: 'assets/gift-2.webp', total: 4 },
    { id: 3, name: '聖誕樹積木', image: 'assets/gift-3.webp', total: 4 },
    { id: 4, name: '麋鹿積木', image: 'assets/gift-4.webp', total: 5 },
    { id: 5, name: '聖誕鈴鐺', image: 'assets/gift-5.webp', total: 4 },
    { id: 6, name: '聖誕老人積木', image: 'assets/gift-6.webp', total: 5 }
  ];
  const TOTAL_STUDENTS = 26;
  let state = {
    selectedNumber: null,
    stock: PRIZES.map(p => p.total),
    winners: [],
    current: null,
    soundOn: true
  };
  let busy = false;
  let audioContext = null;
  let availableVoices = [];

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || !Array.isArray(saved.stock) || !Array.isArray(saved.winners)) return;
      if (saved.stock.length !== 6 || saved.stock.some((v, i) => !Number.isInteger(v) || v < 0 || v > PRIZES[i].total)) return;
      const used = saved.winners.map(w => w.studentNo);
      if (used.some(n => !Number.isInteger(n) || n < 1 || n > TOTAL_STUDENTS) || new Set(used).size !== used.length) return;
      state.stock = saved.stock;
      state.winners = saved.winners;
      state.current = saved.current || state.winners[0] || null;
      state.soundOn = saved.soundOn !== false;
    } catch (_) { /* Ignore corrupted local data and start fresh. */ }
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ stock: state.stock, winners: state.winners, current: state.current, soundOn: state.soundOn }));
    } catch (_) { /* Private browsing or storage restrictions should not stop the draw. */ }
  }
  function usedNumbers() { return new Set(state.winners.map(w => w.studentNo)); }
  function remainingTotal() { return state.stock.reduce((sum, n) => sum + n, 0); }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }

  function renderNumberGrid() {
    const grid = $('numberGrid');
    const used = usedNumbers();
    grid.innerHTML = '';
    for (let n = 1; n <= TOTAL_STUDENTS; n++) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'number-btn' + (state.selectedNumber === n ? ' selected' : '');
      button.textContent = String(n);
      button.disabled = used.has(n) || busy;
      button.setAttribute('aria-pressed', String(state.selectedNumber === n));
      button.setAttribute('aria-label', `學生 ${n} 號${used.has(n) ? '，已抽獎' : ''}`);
      button.addEventListener('click', () => {
        if (busy || used.has(n)) return;
        state.selectedNumber = n;
        $('selectedNumber').textContent = String(n);
        $('drawButton').disabled = false;
        renderNumberGrid();
      });
      grid.append(button);
    }
  }

  function renderHistory() {
    const list = $('historyList');
    list.innerHTML = '';
    if (!state.winners.length) {
      list.innerHTML = '<div class="empty-history">尚未有人中獎<br><small>第一位幸運兒即將出現！</small></div>';
    } else {
      state.winners.slice(0, 7).forEach((winner, index) => {
        const row = document.createElement('div');
        row.className = 'history-item';
        const no = document.createElement('span'); no.className = 'history-number'; no.textContent = winner.studentNo;
        const person = document.createElement('span'); person.className = 'history-person';
        const personName = document.createElement('span'); personName.textContent = winner.name;
        const detail = document.createElement('small'); detail.className = 'history-detail'; detail.textContent = `學生 ${winner.studentNo} 號 · ${winner.time || ''}`;
        person.append(personName, detail);
        const prize = document.createElement('span'); prize.className = 'history-prize'; prize.textContent = `禮物 ${winner.prizeId} 號`;
        row.append(no, person, prize); list.append(row);
      });
    }
    $('winnerCount').textContent = `${state.winners.length} / ${TOTAL_STUDENTS}`;
  }

  function renderStock() {
    const grid = $('stockGrid'); grid.innerHTML = '';
    PRIZES.forEach((prize, index) => {
      const count = state.stock[index];
      const item = document.createElement('div');
      item.className = 'stock-item' + (count === 0 ? ' empty' : '');
      const strong = document.createElement('strong'); strong.textContent = count;
      const label = document.createElement('small'); label.textContent = `${prize.id} 號剩餘`;
      const bar = document.createElement('div'); bar.className = 'stock-bar';
      const fill = document.createElement('span'); fill.style.width = `${(count / prize.total) * 100}%`; bar.append(fill);
      item.append(strong, label, bar); grid.append(item);
    });
    const total = remainingTotal();
    $('remainingTotal').textContent = total;
    $('topRemaining').textContent = total;
  }

  function renderGifts() {
    const grid = $('giftGrid'); grid.innerHTML = '';
    const winningPrizeId = state.current ? state.current.prizeId : null;
    PRIZES.forEach((prize, index) => {
      const card = document.createElement('article');
      card.className = 'gift-card';
      if (winningPrizeId) card.classList.add(prize.id === winningPrizeId ? 'winner' : 'dimmed');
      const remain = document.createElement('span'); remain.className = 'gift-remain'; remain.textContent = `剩 ${state.stock[index]} 份`;
      const imgWrap = document.createElement('div'); imgWrap.className = 'gift-image-wrap';
      const img = document.createElement('img'); img.src = prize.image; img.alt = `${prize.id} 號禮物：${prize.name}`; img.loading = 'lazy';
      imgWrap.append(img);
      const info = document.createElement('div'); info.className = 'gift-card-info';
      const name = document.createElement('b'); name.textContent = `${prize.id} 號｜${prize.name}`;
      const amount = document.createElement('small'); amount.textContent = `總數 ${prize.total} 份`;
      info.append(name, amount); card.append(remain, imgWrap, info); grid.append(card);
    });
    $('giftInstruction').textContent = winningPrizeId ? `本次抽中 ${winningPrizeId} 號禮物，其餘禮物已暫時變暗。` : '抽中哪一號，哪一份禮物就會閃耀！';
  }

  function renderWinner() {
    const root = $('winnerContent');
    if (!state.current) {
      root.innerHTML = '<div class="winner-seal"><span class="seal-caption">LUCKY</span><strong id="winnerStudentNo">?</strong><span class="seal-bottom">NUMBER</span></div><p class="winner-placeholder">等待幸運同學登場</p><p class="winner-hint">先選擇自己的學生號碼，再抽出專屬禮物！</p>';
      $('roundLabel').textContent = 'READY'; return;
    }
    const w = state.current;
    root.innerHTML = `<div class="winner-seal"><span class="seal-caption">STUDENT NO.</span><strong>${w.studentNo}</strong><span class="seal-bottom">WINNER</span></div><div class="winner-name">${escapeHTML(w.name)}</div><div class="winner-meta">學生 ${w.studentNo} 號同學</div><div class="winner-gift-no">🎁 抽中 ${w.prizeId} 號禮物｜${escapeHTML(w.prizeName)}</div>`;
    $('roundLabel').textContent = `ROUND ${state.winners.length}`;
  }

  function renderAll() {
    renderNumberGrid(); renderHistory(); renderStock(); renderGifts(); renderWinner();
    $('selectedNumber').textContent = state.selectedNumber || '—';
    $('drawButton').disabled = busy || !state.selectedNumber || remainingTotal() === 0;
    $('drawButton').querySelector('b').textContent = remainingTotal() === 0 ? '禮物已抽完' : '抽出我的禮物';
    $('soundToggle').textContent = state.soundOn ? '🔊 音效開啟' : '🔇 音效關閉';
    $('soundToggle').setAttribute('aria-pressed', String(state.soundOn));
    $('undoButton').disabled = busy || state.winners.length === 0;
  }

  function getAudio() {
    if (!state.soundOn) return null;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      return audioContext;
    } catch (_) { return null; }
  }
  function tone(freq, duration, type = 'sine', volume = 0.07, delay = 0) {
    const ctx = getAudio(); if (!ctx) return;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const start = ctx.currentTime + delay;
    osc.type = type; osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume, start); gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(start); osc.stop(start + duration);
  }
  function clack() { tone(145 + Math.random() * 85, .055, 'square', .035); tone(65, .04, 'triangle', .025, .02); }
  function playWinFanfare() {
    [[523,.0],[659,.13],[784,.26],[1047,.43],[1319,.62]].forEach(([f,t]) => tone(f,.32,'triangle',.085,t));
    tone(180,.4,'sine',.045,.02);
  }

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    availableVoices = window.speechSynthesis.getVoices();
    const select = $('voiceSelect');
    const previous = select.value;
    const chinese = availableVoices.filter(v => /^zh(-|_)/i.test(v.lang) || /chinese|中文|國語|普通話/i.test(v.name));
    select.innerHTML = '<option value="">系統預設中文女聲</option>';
    chinese.forEach((voice, index) => {
      const option = document.createElement('option'); option.value = String(availableVoices.indexOf(voice));
      option.textContent = `${voice.name}（${voice.lang}）`; select.append(option);
    });
    if (previous && [...select.options].some(o => o.value === previous)) select.value = previous;
    else {
      const preferred = chinese.find(v => /female|女|xiaoxiao|xiaoyi|meijia|tingting|huihui|yaoyao|yating|hanhan/i.test(v.name));
      if (preferred) select.value = String(availableVoices.indexOf(preferred));
    }
  }
  function selectedVoice() {
    const index = $('voiceSelect').value;
    if (index !== '') return availableVoices[Number(index)] || null;
    const chinese = availableVoices.filter(v => /^zh(-|_)/i.test(v.lang) || /chinese|中文|國語|普通話/i.test(v.name));
    return chinese.find(v => /female|女|xiaoxiao|xiaoyi|meijia|tingting|huihui|yaoyao|yating|hanhan/i.test(v.name)) || chinese.find(v => /TW|Taiwan|臺灣/i.test(v.lang + v.name)) || chinese[0] || null;
  }
  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-TW'; utterance.rate = 1.08; utterance.pitch = 1.38; utterance.volume = 1;
    const voice = selectedVoice(); if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  }
  function announceWinner(winner) {
    const text = `恭喜恭喜！${winner.name} 同學！你是第 ${winner.studentNo} 號，抽中第 ${winner.prizeId} 號禮物，${winner.prizeName}！掌聲鼓勵！`;
    speak(text);
  }
  function showCelebration(winner) {
    $('celebrationName').textContent = winner.name;
    $('celebrationPrize').textContent = `學生 ${winner.studentNo} 號　✦　獲得 ${winner.prizeId} 號禮物：${winner.prizeName}`;
    $('celebrationOverlay').classList.add('show');
    $('celebrationOverlay').setAttribute('aria-hidden', 'false');
    const layer = $('confettiLayer'); layer.innerHTML = '';
    for (let i = 0; i < 85; i++) {
      const piece = document.createElement('i'); piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty('--duration', `${2.1 + Math.random() * 2.2}s`);
      piece.style.setProperty('--rotate', `${Math.random() * 180}deg`);
      piece.style.setProperty('--drift', `${Math.random() * 180 - 90}px`);
      piece.style.animationDelay = `${Math.random() * .7}s`;
      layer.append(piece);
    }
  }
  function closeCelebration() {
    $('celebrationOverlay').classList.remove('show');
    $('celebrationOverlay').setAttribute('aria-hidden', 'true');
  }

  function drawPrize() {
    const remainingTypes = PRIZES.map((p, i) => ({ prize: p, count: state.stock[i], index: i })).filter(item => item.count > 0);
    const pool = [];
    remainingTypes.forEach(item => { for (let i = 0; i < item.count; i++) pool.push(item); });
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function startDraw() {
    if (busy || !state.selectedNumber || remainingTotal() < 1) return;
    const studentNo = state.selectedNumber;
    if (usedNumbers().has(studentNo)) return;
    const name = $('studentName').value.trim() || `第 ${studentNo} 號同學`;
    const prize = drawPrize();
    if (!prize) return;
    busy = true; $('drawButton').disabled = true; $('drawButton').querySelector('b').textContent = '幸運轉動中…';
    $('drawButton').querySelector('small').textContent = 'GOOD LUCK!';
    $('roundLabel').textContent = 'DRAWING';
    $('winnerContent').innerHTML = `<div class="winner-seal"><span class="seal-caption">LUCKY</span><strong>?</strong><span class="seal-bottom">DRAWING</span></div><p class="winner-placeholder">幸運轉蛋啟動中……</p><p class="winner-hint">咖、咖、咖！準備揭曉！</p>`;
    const ticks = 8; let count = 0;
    const interval = setInterval(() => { clack(); count++; if (count >= ticks) clearInterval(interval); }, 105);
    setTimeout(() => {
      clearInterval(interval);
      state.stock[prize.index] -= 1;
      const winner = { studentNo, name, prizeId: prize.prize.id, prizeName: prize.prize.name, time: new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }) };
      state.winners.unshift(winner); state.current = winner; state.selectedNumber = null;
      $('studentName').value = '';
      busy = false;
      persist(); renderAll();
      $('drawButton').querySelector('b').textContent = remainingTotal() ? '抽出我的禮物' : '禮物已抽完';
      $('drawButton').querySelector('small').textContent = 'DRAW MY PRIZE';
      playWinFanfare(); announceWinner(winner); showCelebration(winner);
    }, 1000);
  }

  function undoLast() {
    if (busy || !state.winners.length) return;
    const removed = state.winners.shift();
    state.stock[removed.prizeId - 1] += 1;
    state.current = state.winners[0] || null;
    state.selectedNumber = removed.studentNo;
    closeCelebration();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    persist(); renderAll();
    $('studentName').value = removed.name.startsWith('第 ') && removed.name.endsWith(' 號同學') ? '' : removed.name;
  }
  function resetAll() {
    if (busy) return;
    if (!window.confirm('確定要清除全部中獎紀錄，並將 26 份禮物全部恢復嗎？')) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    state = { selectedNumber: null, stock: PRIZES.map(p => p.total), winners: [], current: null, soundOn: state.soundOn };
    $('studentName').value = ''; closeCelebration(); persist(); renderAll();
  }

  $('drawButton').addEventListener('click', startDraw);
  $('undoButton').addEventListener('click', undoLast);
  $('resetButton').addEventListener('click', resetAll);
  $('soundToggle').addEventListener('click', () => { state.soundOn = !state.soundOn; persist(); renderAll(); if (state.soundOn) clack(); });
  $('voiceTest').addEventListener('click', () => speak('各位同學注意囉！幸運抽獎開始！祝大家好運，抽到最喜歡的禮物！'));
  $('closeCelebration').addEventListener('click', closeCelebration);
  $('celebrationOverlay').addEventListener('click', (event) => { if (event.target === $('celebrationOverlay')) closeCelebration(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeCelebration(); });

  loadState();
  renderAll();
  loadVoices();
  if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = loadVoices;
})();
