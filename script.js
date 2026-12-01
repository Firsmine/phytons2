function show(id) {
  const screen = document.getElementById(id);
  screen.style.display = "flex";
}
function hide(id) {
  const screen = document.getElementById(id);
  screen.style.display = "none";
}

window.addEventListener("DOMContentLoaded", () => {
  show("instructionModal");
});
const btnClose = document.getElementById("btnClose");
const btnPlay = document.getElementById("btnPlay");
const inputName = document.getElementById("inputName");

const gameState = {
  username: "",
};

btnPlay.disabled = true;
inputName.addEventListener("input", (e) => {
  btnPlay.disabled = inputName.value.trim() === "";
  const username = e.target.value.trim();
  gameState["username"] = username;
});
btnClose.addEventListener("click", () => {
  hide("instructionModal");
});
btnPlay.addEventListener("click", () => {
  show("gameScreen");
  hide("welcomeScreen");
  startGame(gameState.username);
});

const BOARD_W = 48;
const BOARD_H = 30;
const CELL = 20;

let snake = [];
let pellets = [];
let direction = { x: 1, y: 0, name: "RIGHT" };
let nextDirection = { x: 1, y: 0, name: "RIGHT" };
let totalTicks = 0;
let history = [];
let gameInterval = null;
let isRewinding = false;
let playerName = "";
let backupState = null;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function startGame(name) {
  playerName = name;
  snake = [];
  for (let i = 0; i < 6; i++) {
    snake.push({ x: 24 - i, y: 15 });
  }
  pellets = [];
  direction = { x: 1, y: 0, name: "RIGHT" };
  nextDirection = { x: 1, y: 0, name: "RIGHT" };
  totalTicks = 0;
  history = [];
  isRewinding = false;

  show("normalControl");
  hide("rewindControl");
  if (gameInterval) clearInterval(gameInterval);
  gameInterval = setInterval(gameLoop, 250);
  spawnPellet();
}

function gameLoop() {
  if (isRewinding) return;
  totalTicks++;
  direction = nextDirection;
  saveHistory();
  managePellets();
  moveSnake();
  if (checkCollision()) {
    gameOver();
  } else {
    drawGame();
    updateHUD();
  }
}

function moveSnake() {
  const head = snake[0];
  const newX = (head.x + direction.x + BOARD_W) % BOARD_W;
  const newY = (head.y + direction.y + BOARD_H) % BOARD_H;
  const newHead = { x: newX, y: newY };
  const pelletIndex = pellets.findIndex((p) => p.x === newX && p.y === newY);
  const hasEaten = pelletIndex !== -1;
  snake.unshift(newHead);
  if (hasEaten) {
    pellets.splice(pelletIndex, 1);
  } else {
    snake.pop();
  }
}

function checkCollision() {
  const head = snake[0];
  for (let i = 1; i < snake.length; i++) {
    if (head.x === snake[i].x && head.y === snake[i].y) return true;
  }
  return false;
}
function managePellets() {
  pellets = pellets.filter((p) => totalTicks - p.spawnTick < 20);
  spawnPelletIfNeeded();
}
function spawnPelletIfNeeded() {
  while (pellets.length < 3) {
    createNewPellet();
  }
  if (pellets.length < 5 && totalTicks % 12 === 0) {
    createNewPellet();
  }
}
function createNewPellet() {
  let freePos = null;
  let attempts = 0;
  while (!freePos && attempts < 100) {
    let rx = Math.floor(Math.random() * BOARD_W);
    let ry = Math.floor(Math.random() * BOARD_H);
    let isOccupied =
      snake.some((s) => s.x === rx && s.y === ry) ||
      pellets.some((p) => p.x === rx && p.y === ry);
    if (!isOccupied) freePos = { x: rx, y: ry };
    attempts++;
  }
  if (freePos) {
    pellets.push({ x: freePos.x, y: freePos.y, spawnTick: totalTicks });
  }
}

function drawGame() {
  ctx.fillStyle = "#111b2d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
  ctx.beginPath();
  for (let x = 0; x <= canvas.width; x += CELL) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
  }
  for (let y = 0; y <= canvas.height; y += CELL) {
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
  }
  ctx.stroke();

  pellets.forEach((p) => {
    let ticksLeft = 20 - (totalTicks - p.spawnTick);

    if (ticksLeft <= 4 && totalTicks % 2 === 0) {
      ctx.fillStyle = "rgba(245, 158, 11, 0.3)";
    } else {
      ctx.fillStyle = "#f59e0b";
    }
    ctx.fillRect(p.x * CELL + 2, p.y * CELL + 2, CELL - 4, CELL - 4);
  });
  snake.forEach((s, i) => {
    ctx.fillStyle = i === 0 ? "#5d96d4" : "#3b82f6";
    ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
  });
}

function updateHUD() {
  document.getElementById("scoreDisplay").innerText = snake.length;
  let totalSeconds = Math.floor(totalTicks / 4);
  let h = Math.floor(totalSeconds / 3600)
    .toString()
    .padStart(2, "0");
  let m = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(2, "0");
  let s = (totalSeconds % 60).toString().padStart(2, "0");

  document.getElementById("timeDisplay").innerText = `${h}:${m}:${s}`;
}

function gameOver() {
  clearInterval(gameInterval);
  const currentScore = snake.length;
  const storedScore = localStorage.getItem("phytonsHighscore") || 0;
  if (currentScore > storedScore) {
    localStorage.setItem("phytonsHighscore", currentScore);
  }
  const bestScore = Math.max(currentScore, storedScore);

  document.getElementById("nameGO").innerText = playerName;
  document.getElementById("scoreGO").innerText = currentScore;
  document.getElementById("highScoreGO").innerText = bestScore;
  show("gameOverModal");
}
const btnPlayAgain = document.getElementById("btnPlayAgain");
btnPlayAgain.addEventListener("click", () => {
  hide("gameOverModal");
  hide("gameScreen");
  show("welcomeScreen");
});

function saveHistory() {
  const currentState = {
    snake: JSON.parse(JSON.stringify(snake)),
    pellets: JSON.parse(JSON.stringify(pellets)),
    direction: JSON.parse(JSON.stringify(direction)),
    totalTicks: totalTicks,
  };
  history.push(currentState);
  if (history.length > 20) {
    history.shift();
  }
}

function openRewind() {
  if (!gameInterval || isRewinding || history.length === 0) return;
  isRewinding = true;
  backupState = {
    snake: JSON.parse(JSON.stringify(snake)),
    pellets: JSON.parse(JSON.stringify(pellets)),
    direction: JSON.parse(JSON.stringify(direction)),
    totalTicks: totalTicks,
  };
  hide("normalControl");
  show("rewindControl");
  const slider = document.getElementById("rewindSlider");
  slider.value = 5;
}
function closeRewind() {
  isRewinding = false;
  show("normalControl");
  hide("rewindControl");
}

window.addEventListener("keydown", (e) => {
  if (document.activeElement.tagName === "INPUT") return;
  const key = e.key.toLowerCase();
  if (key === " ") {
    e.preventDefault();
    openRewind();
  }
  if (isRewinding) return;
  if ((key === "w" || key === "arrowup") && direction.name !== "DOWN") {
    nextDirection = { x: 0, y: -1, name: "UP" };
    e.preventDefault();
  } else if ((key === "s" || key === "arrowdown") && direction.name !== "UP") {
    nextDirection = { x: 0, y: 1, name: "DOWN" };
    e.preventDefault();
  } else if (
    (key === "a" || key === "arrowleft") &&
    direction.name !== "RIGHT"
  ) {
    nextDirection = { x: -1, y: 0, name: "LEFT" };
    e.preventDefault();
  } else if (
    (key === "d" || key === "arrowright") &&
    direction.name !== "LEFT"
  ) {
    nextDirection = { x: 1, y: 0, name: "RIGHT" };
    e.preventDefault();
  }
});

const btnTriggerRewind = document.getElementById("btnTriggerRewind");
btnTriggerRewind.addEventListener("click", openRewind);

const btnCancelRewind = document.getElementById("btnCancelRewind");
btnCancelRewind.addEventListener("click", () => {
  snake = backupState.snake;
  pellets = backupState.pellets;
  direction = backupState.direction;
  totalTicks = backupState.totalTicks;
  drawGame();
  updateHUD();
  closeRewind();
});

const btnConfirmRewind = document.getElementById("btnConfirmRewind");
btnConfirmRewind.addEventListener("click", () => {
  closeRewind();
});

const rewindSlider = document.getElementById("rewindSlider");
rewindSlider.addEventListener("input", (e) => {
  const val = parseInt(e.target.value);
  const secondsAgo = 5 - val;
  const ticksAgo = secondsAgo * 4;
  let targetIndex = history.length - 1 - ticksAgo;
  if (targetIndex < 0) targetIndex = 0;
  const pastState = history[targetIndex];
  if (pastState) {
    snake = JSON.parse(JSON.stringify(pastState.snake));
    pellets = JSON.parse(JSON.stringify(pastState.pellets));
    direction = JSON.parse(JSON.stringify(pastState.direction));
    totalTicks = pastState.totalTicks;
    drawGame();
    updateHUD();
  }
});
