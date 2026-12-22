
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const livesElement = document.getElementById("lives");
const coinsElement = document.getElementById("coins");
const waveElement = document.getElementById("wave");

const WIDTH = 900;
const HEIGHT = 600;

let coins = 150;
let lives = 20;
let wave = 0;

let towers = [];
let draggingTower = null;
let pointerActive = false;
let previewPosition = null;

const towerTypes = {
  normal: { emoji: "🌱", price: 50, damage: 20, range: 125, speed: 1 },
  strong: { emoji: "💥", price: 90, damage: 65, range: 115, speed: 2.5 },
  fast: { emoji: "⚡", price: 65, damage: 8, range: 110, speed: 0.3 },
  sniper: { emoji: "🎯", price: 100, damage: 45, range: 230, speed: 2 },
  ice: { emoji: "❄️", price: 80, damage: 5, range: 130, speed: 1 }
};

const path = [
  { x: -30, y: 160 },
  { x: 180, y: 160 },
  { x: 180, y: 370 },
  { x: 390, y: 370 },
  { x: 390, y: 170 },
  { x: 610, y: 170 },
  { x: 610, y: 430 },
  { x: 780, y: 430 },
  { x: 930, y: 280 }
];

function resize() {
  const area = document.getElementById("game-area");
  const rect = area.getBoundingClientRect();

  const scale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);

  canvas.style.width = `${WIDTH * scale}px`;
  canvas.style.height = `${HEIGHT * scale}px`;
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;

  const lengthSquared = dx * dx + dy * dy;

  if (lengthSquared === 0) {
    return Math.hypot(px - ax, py - ay);
  }

  const t = Math.max(0, Math.min(1,
    ((px - ax) * dx + (py - ay) * dy) / lengthSquared
  ));

  const x = ax + t * dx;
  const y = ay + t * dy;

  return Math.hypot(px - x, py - y);
}

function distanceToPath(x, y) {
  let minimum = Infinity;

  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];

    minimum = Math.min(
      minimum,
      distanceToSegment(x, y, a.x, a.y, b.x, b.y)
    );
  }

  return minimum;
}

function canBuild(x, y, type) {
  const data = towerTypes[type];

  if (!data || coins < data.price) return false;

  if (x < 35 || x > WIDTH - 35 || y < 35 || y > HEIGHT - 35) {
    return false;
  }

  if (distanceToPath(x, y) < 57) return false;

  for (const tower of towers) {
    if (Math.hypot(tower.x - x, tower.y - y) < 55) {
      return false;
    }
  }

  return true;
}

function buildTower(x, y, type) {
  if (!canBuild(x, y, type)) return;

  const data = towerTypes[type];

  coins -= data.price;
  coinsElement.textContent = coins;

  towers.push({
    x,
    y,
    type,
    ...data
  });
}

function getCanvasPosition(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();

  return {
    x: (clientX - rect.left) * WIDTH / rect.width,
    y: (clientY - rect.top) * HEIGHT / rect.height
  };
}

function drawBackground() {
  ctx.fillStyle = "#75b94b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 120; i++) {
    const x = (i * 137) % WIDTH;
    const y = (i * 83) % HEIGHT;

    ctx.fillStyle = i % 2 === 0 ? "#6eae43" : "#80c455";
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 45; i++) {
    const x = (i * 193 + 60) % WIDTH;
    const y = (i * 127 + 30) % HEIGHT;

    if (distanceToPath(x, y) > 75) {
      ctx.fillStyle = "#347d37";
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#4d9b43";
      ctx.beginPath();
      ctx.arc(x - 3, y - 4, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPath() {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);

  for (let i = 1; i < path.length; i++) {
    ctx.lineTo(path[i].x, path[i].y);
  }

  ctx.strokeStyle = "#79502e";
  ctx.lineWidth = 76;
  ctx.stroke();

  ctx.strokeStyle = "#a87849";
  ctx.lineWidth = 64;
  ctx.stroke();

  ctx.strokeStyle = "#bd925e";
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 16]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTowers() {
  for (const tower of towers) {
    ctx.fillStyle = "#0003";
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y + 12, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#397e38";
    ctx.beginPath();
    ctx.arc(tower.x, tower.y, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#b7e78c";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = "27px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tower.emoji, tower.x, tower.y);
  }
}

function drawPreview() {
  if (!draggingTower || !previewPosition) return;

  const { x, y } = previewPosition;
  const data = towerTypes[draggingTower];

  const valid = canBuild(x, y, draggingTower);

  ctx.globalAlpha = 0.25;
  ctx.fillStyle = valid ? "#ffffff" : "#ff3333";
  ctx.beginPath();
  ctx.arc(x, y, data.range, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = valid ? "#ffffff" : "#ff3333";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = "32px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(data.emoji, x, y);

  ctx.globalAlpha = 1;
}

function draw() {
  drawBackground();
  drawPath();
  drawTowers();
  drawPreview();
}

function startDrag(type) {
  if (!towerTypes[type] || coins < towerTypes[type].price) return;

  draggingTower = type;
  pointerActive = true;
}

function stopDrag() {
  if (!pointerActive) return;

  if (draggingTower && previewPosition) {
    buildTower(
      previewPosition.x,
      previewPosition.y,
      draggingTower
    );
  }

  draggingTower = null;
  previewPosition = null;
  pointerActive = false;
  draw();
}

document.querySelectorAll(".tower-button").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();

    startDrag(button.dataset.type);

    if (draggingTower) {
      button.setPointerCapture(event.pointerId);
    }
  });
});

window.addEventListener("pointermove", event => {
  if (!pointerActive) return;

  const rect = canvas.getBoundingClientRect();

  if (
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom
  ) {
    previewPosition = getCanvasPosition(event.clientX, event.clientY);
  } else {
    previewPosition = null;
  }

  draw();
});

window.addEventListener("pointerup", stopDrag);
window.addEventListener("pointercancel", stopDrag);

window.addEventListener("resize", () => {
  resize();
  draw();
});

resize();
draw();
