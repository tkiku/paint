const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

const colorPicker = document.getElementById('colorPicker');
const brushSizeInput = document.getElementById('brushSize');
const brushSizeValue = document.getElementById('brushSizeValue');
const stampStarBtn = document.getElementById('stampStarBtn');
const stampFlowerBtn = document.getElementById('stampFlowerBtn');
const eraserBtn = document.getElementById('eraserBtn');
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');

let isDrawing = false;
let lastX = 0;
let lastY = 0;
let currentColor = colorPicker.value;
let currentSize = Number(brushSizeInput.value);
let isEraser = false;
let currentTool = 'brush'; // 'brush' | 'eraser' | 'stamp-star' | 'stamp-flower'
const history = [];
const maxHistory = 30;

function resizeCanvas() {
  const wrapper = canvas.parentElement;
  const rect = wrapper.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;

  const width = rect.width - 4;
  const height = rect.height - 40;

  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (history.length === 0) {
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, width, height);
    pushHistory();
  } else {
    restoreFromHistory(history.length - 1);
  }
}

function pushHistory() {
  try {
    const snapshot = canvas.toDataURL('image/png');
    history.push(snapshot);
    if (history.length > maxHistory) {
      history.shift();
    }
  } catch (e) {
    console.warn('Failed to create history snapshot', e);
  }
}

function restoreFromHistory(index) {
  if (index < 0 || index >= history.length) return;
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  img.src = history[index];
}

function startDrawing(x, y) {
  if (currentTool === 'stamp-star') {
    drawStarStamp(x, y);
    pushHistory();
    return;
  }

  if (currentTool === 'stamp-flower') {
    drawFlowerStamp(x, y);
    pushHistory();
    return;
  }

  isDrawing = true;
  [lastX, lastY] = [x, y];
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
}

function drawLine(x, y) {
  if (!isDrawing) return;
  ctx.strokeStyle = isEraser ? '#f9fafb' : currentColor;
  ctx.lineWidth = currentSize;
  ctx.lineTo(x, y);
  ctx.stroke();
  [lastX, lastY] = [x, y];
}

function stopDrawing() {
  if (!isDrawing) return;
  isDrawing = false;
  ctx.closePath();
  pushHistory();
}

function drawStarStamp(cx, cy) {
  const outerRadius = currentSize * 2.2;
  const innerRadius = outerRadius * 0.45;
  const spikes = 5;

  ctx.save();
  ctx.beginPath();
  ctx.translate(cx, cy);
  ctx.rotate((-Math.PI / 2) + Math.PI / 10);

  for (let i = 0; i <= spikes * 2; i++) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI * i) / spikes;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }

  ctx.closePath();
  ctx.fillStyle = currentColor;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.65)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fill();
  ctx.restore();
}

function drawFlowerStamp(cx, cy) {
  const petalRadius = currentSize * 1.8;
  const innerRadius = currentSize * 0.9;
  const petals = 6;

  ctx.save();
  ctx.translate(cx, cy);

  // petals
  ctx.fillStyle = currentColor;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.65)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  for (let i = 0; i < petals; i++) {
    const angle = (Math.PI * 2 * i) / petals;
    const x = Math.cos(angle) * petalRadius;
    const y = Math.sin(angle) * petalRadius;
    ctx.beginPath();
    ctx.ellipse(x, y, innerRadius, petalRadius * 0.7, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  // center
  ctx.beginPath();
  ctx.fillStyle = '#facc15';
  ctx.ellipse(0, 0, innerRadius * 0.9, innerRadius * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function getCanvasPosFromEvent(event) {
  const rect = canvas.getBoundingClientRect();
  let clientX;
  let clientY;

  if (event.touches && event.touches[0]) {
    clientX = event.touches[0].clientX;
    clientY = event.touches[0].clientY;
  } else {
    clientX = event.clientX;
    clientY = event.clientY;
  }

  const x = clientX - rect.left;
  const y = clientY - rect.top;
  return { x, y };
}

canvas.addEventListener('mousedown', (e) => {
  const { x, y } = getCanvasPosFromEvent(e);
  startDrawing(x, y);
});

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = getCanvasPosFromEvent(e);
  drawLine(x, y);
});

canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseleave', stopDrawing);

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const { x, y } = getCanvasPosFromEvent(e);
  startDrawing(x, y);
});

canvas.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const { x, y } = getCanvasPosFromEvent(e);
  drawLine(x, y);
});

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  stopDrawing();
});

colorPicker.addEventListener('input', (e) => {
  currentColor = e.target.value;
  if (isEraser) {
    isEraser = false;
    eraserBtn.classList.remove('active');
  }
  if (currentTool === 'eraser') {
    currentTool = 'brush';
  }
});

brushSizeInput.addEventListener('input', (e) => {
  currentSize = Number(e.target.value);
  brushSizeValue.textContent = `${currentSize} px`;
});

eraserBtn.addEventListener('click', () => {
  const next = !(currentTool === 'eraser');
  currentTool = next ? 'eraser' : 'brush';
  isEraser = next;
  eraserBtn.classList.toggle('active', next);
  stampStarBtn.classList.remove('active');
  stampFlowerBtn.classList.remove('active');
});

function setStampTool(type) {
  if (currentTool === type) {
    currentTool = 'brush';
    stampStarBtn.classList.remove('active');
    stampFlowerBtn.classList.remove('active');
    return;
  }

  currentTool = type;
  isEraser = false;
  eraserBtn.classList.remove('active');

  stampStarBtn.classList.toggle('active', type === 'stamp-star');
  stampFlowerBtn.classList.toggle('active', type === 'stamp-flower');
}

stampStarBtn.addEventListener('click', () => setStampTool('stamp-star'));
stampFlowerBtn.addEventListener('click', () => setStampTool('stamp-flower'));

undoBtn.addEventListener('click', () => {
  if (history.length <= 1) return;
  history.pop();
  restoreFromHistory(history.length - 1);
});

clearBtn.addEventListener('click', () => {
  const width = canvas.width;
  const height = canvas.height;
  ctx.fillStyle = '#f9fafb';
  ctx.fillRect(0, 0, width, height);
  pushHistory();
});

saveBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `simple-paint-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

window.addEventListener('resize', () => {
  const lastSnapshot = history[history.length - 1];
  resizeCanvas();
  if (lastSnapshot) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = lastSnapshot;
  }
});

resizeCanvas();
