const defaultItems = [
  'Скидка 5%',
  'Скидка 10%',
  'Бонус',
  'Подарок',
  'Повтори попытку',
  'Скидка 20%',
  'VIP-приз',
  'Ничего'
];

const colors = [
  '#7c5cff', '#00d4ff', '#22c55e', '#f59e0b',
  '#ef4444', '#ec4899', '#14b8a6', '#a855f7',
  '#38bdf8', '#84cc16'
];

const canvas = document.getElementById('wheel');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spinBtn');
const updateBtn = document.getElementById('updateBtn');
const resetBtn = document.getElementById('resetBtn');
const itemsInput = document.getElementById('itemsInput');
const resultText = document.getElementById('resultText');
const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const modal = document.getElementById('modal');
const modalResult = document.getElementById('modalResult');
const closeModalBtn = document.getElementById('closeModalBtn');

let items = loadItems();
let rotation = 0;
let isSpinning = false;
let history = JSON.parse(localStorage.getItem('wheel_history') || '[]');

itemsInput.value = items.join('\n');
drawWheel();
renderHistory();

function loadItems() {
  const saved = localStorage.getItem('wheel_items');
  if (!saved) return defaultItems;

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length >= 2 ? parsed : defaultItems;
  } catch {
    return defaultItems;
  }
}

function getItemsFromTextarea() {
  return itemsInput.value
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean)
    .slice(0, 30);
}

function saveItems() {
  localStorage.setItem('wheel_items', JSON.stringify(items));
}

function drawWheel() {
  const size = canvas.width;
  const radius = size / 2;
  const center = radius;
  const segmentAngle = (Math.PI * 2) / items.length;

  ctx.clearRect(0, 0, size, size);

  items.forEach((item, index) => {
    const start = index * segmentAngle - Math.PI / 2;
    const end = start + segmentAngle;

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius - 18, start, end);
    ctx.closePath();
    ctx.fillStyle = colors[index % colors.length];
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(start + segmentAngle / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = getFontSize(item, items.length);
    ctx.shadowColor = 'rgba(0,0,0,.35)';
    ctx.shadowBlur = 6;
    wrapText(item, radius - 50, 8, radius * 0.42, 28);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(center, center, 92, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.font = '800 30px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SPIN', center, center);
}

function getFontSize(text, count) {
  if (count > 18) return '700 18px Arial';
  if (count > 12) return '700 22px Arial';
  if (text.length > 18) return '700 23px Arial';
  return '800 28px Arial';
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  const lines = [];

  words.forEach(word => {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  });
  lines.push(line);

  const visibleLines = lines.slice(0, 2);
  visibleLines.forEach((lineText, index) => {
    const finalText = index === 1 && lines.length > 2 ? `${lineText.slice(0, 16)}…` : lineText;
    ctx.fillText(finalText, x, y + (index - (visibleLines.length - 1) / 2) * lineHeight);
  });
}

function spin() {
  if (isSpinning || items.length < 2) return;

  isSpinning = true;
  spinBtn.disabled = true;
  resultText.textContent = 'Крутим...';

  const selectedIndex = Math.floor(Math.random() * items.length);
  const segmentDeg = 360 / items.length;
  const segmentCenterDeg = selectedIndex * segmentDeg + segmentDeg / 2;
  const extraSpins = 6 + Math.floor(Math.random() * 4);
  const targetRotation = extraSpins * 360 + (360 - segmentCenterDeg);

  rotation += targetRotation;
  canvas.style.transform = `rotate(${rotation}deg)`;

  window.setTimeout(() => {
    const result = items[selectedIndex];
    resultText.textContent = result;
    modalResult.textContent = result;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    addToHistory(result);
    isSpinning = false;
    spinBtn.disabled = false;
  }, 4900);
}

function addToHistory(result) {
  const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  history.unshift({ result, time });
  history = history.slice(0, 10);
  localStorage.setItem('wheel_history', JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  if (!history.length) {
    const empty = document.createElement('li');
    empty.textContent = 'Пока пусто';
    historyList.appendChild(empty);
    return;
  }

  history.forEach(item => {
    const li = document.createElement('li');
    li.textContent = `${item.result} — ${item.time}`;
    historyList.appendChild(li);
  });
}

updateBtn.addEventListener('click', () => {
  const nextItems = getItemsFromTextarea();
  if (nextItems.length < 2) {
    alert('Добавь минимум 2 сектора, каждый с новой строки.');
    return;
  }
  items = nextItems;
  saveItems();
  rotation = 0;
  canvas.style.transform = 'rotate(0deg)';
  resultText.textContent = '—';
  drawWheel();
});

resetBtn.addEventListener('click', () => {
  items = [...defaultItems];
  itemsInput.value = items.join('\n');
  saveItems();
  rotation = 0;
  canvas.style.transform = 'rotate(0deg)';
  resultText.textContent = '—';
  drawWheel();
});

spinBtn.addEventListener('click', spin);

clearHistoryBtn.addEventListener('click', () => {
  history = [];
  localStorage.removeItem('wheel_history');
  renderHistory();
});

closeModalBtn.addEventListener('click', () => {
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
});

modal.addEventListener('click', event => {
  if (event.target === modal) {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }
});
