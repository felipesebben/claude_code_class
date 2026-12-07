"use strict";

// ---------- Game logic (pure: no DOM, testable in Node) ----------

const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
const MAX_QUEUED_TURNS = 2;

function createGame(cols = 20, rows = 20, rng = Math.random) {
  const midX = Math.floor(cols / 2);
  const midY = Math.floor(rows / 2);
  const state = {
    cols,
    rows,
    snake: [
      { x: midX, y: midY },
      { x: midX - 1, y: midY },
      { x: midX - 2, y: midY },
    ],
    dir: "right",
    queue: [],
    food: null,
    score: 0,
    over: false,
    won: false,
  };
  placeFood(state, rng);
  return state;
}

// Queue a turn. Turns are compared against the last queued direction, so a
// quick "up, left" while moving right works, but a 180° reversal never does.
function changeDirection(state, dir) {
  if (!DIRECTIONS[dir] || state.over) return false;
  const last = state.queue.length ? state.queue[state.queue.length - 1] : state.dir;
  if (dir === last || dir === OPPOSITE[last]) return false;
  if (state.queue.length >= MAX_QUEUED_TURNS) return false;
  state.queue.push(dir);
  return true;
}

function placeFood(state, rng = Math.random) {
  const taken = new Set(state.snake.map((p) => p.x + "," + p.y));
  const free = [];
  for (let y = 0; y < state.rows; y++) {
    for (let x = 0; x < state.cols; x++) {
      if (!taken.has(x + "," + y)) free.push({ x, y });
    }
  }
  if (free.length === 0) {
    state.food = null;
    state.over = true;
    state.won = true;
    return null;
  }
  state.food = free[Math.floor(rng() * free.length)];
  return state.food;
}

// Advance one tick. Returns "move", "eat" or "dead".
function step(state, rng = Math.random) {
  if (state.over) return "dead";
  if (state.queue.length) state.dir = state.queue.shift();

  const d = DIRECTIONS[state.dir];
  const head = { x: state.snake[0].x + d.x, y: state.snake[0].y + d.y };
  const eats = state.food !== null && head.x === state.food.x && head.y === state.food.y;

  const hitsWall = head.x < 0 || head.y < 0 || head.x >= state.cols || head.y >= state.rows;
  // The tail moves away this tick unless we grow, so it is not an obstacle.
  const body = eats ? state.snake : state.snake.slice(0, -1);
  const hitsSelf = body.some((p) => p.x === head.x && p.y === head.y);
  if (hitsWall || hitsSelf) {
    state.over = true;
    return "dead";
  }

  state.snake.unshift(head);
  if (eats) {
    state.score += 1;
    placeFood(state, rng);
    return "eat";
  }
  state.snake.pop();
  return "move";
}

// Milliseconds per tick: a little faster with every food, with a floor.
function tickInterval(score) {
  return Math.max(60, 140 - score * 4);
}

// ---------- Browser UI ----------

function setupUI() {
  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayText = document.getElementById("overlay-text");
  const playBtn = document.getElementById("play");
  const themeBtn = document.getElementById("theme");

  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } },
  };

  let game = createGame();
  let status = "ready"; // ready | running | paused | over
  let best = Number(storage.get("snake-best")) || 0;
  let lastTick = 0;
  bestEl.textContent = best;

  // --- theme ---
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeBtn.textContent = theme === "light" ? "🌙" : "☀️";
    themeBtn.title = theme === "light" ? "Tema escuro" : "Tema claro";
    draw();
  }
  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    storage.set("snake-theme", next);
    applyTheme(next);
  }

  // --- drawing (colors come from the CSS variables, so themes apply) ---
  function draw() {
    const css = getComputedStyle(document.documentElement);
    const color = (name) => css.getPropertyValue(name).trim();
    const cell = canvas.width / game.cols;

    ctx.fillStyle = color("--board");
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = color("--grid");
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < game.cols; i++) {
      ctx.moveTo(i * cell + 0.5, 0);
      ctx.lineTo(i * cell + 0.5, canvas.height);
      ctx.moveTo(0, i * cell + 0.5);
      ctx.lineTo(canvas.width, i * cell + 0.5);
    }
    ctx.stroke();

    if (game.food) {
      const gx = game.food.x * cell;
      const gy = game.food.y * cell;
      const grad = ctx.createLinearGradient(gx, gy, gx + cell, gy);
      grad.addColorStop(0, color("--gold-start"));
      grad.addColorStop(1, color("--gold-end"));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx + cell / 2, gy + cell / 2, cell * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }

    game.snake.forEach((p, i) => {
      ctx.fillStyle = i === 0 ? color("--snake-head") : color("--blue");
      const pad = 1.5;
      ctx.beginPath();
      ctx.roundRect(p.x * cell + pad, p.y * cell + pad, cell - pad * 2, cell - pad * 2, 4);
      ctx.fill();
    });
  }

  function showOverlay(title, text, button) {
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    playBtn.textContent = button;
    overlay.hidden = false;
  }

  function start() {
    if (status === "over" || status === "ready") {
      game = createGame();
      scoreEl.textContent = "0";
    }
    status = "running";
    overlay.hidden = true;
    lastTick = performance.now();
    draw();
  }

  function pause() {
    if (status !== "running") return;
    status = "paused";
    showOverlay("Pausado", "Pressione Espaço para continuar.", "Continuar");
  }

  function restart() {
    status = "ready";
    start();
  }

  function endGame() {
    status = "over";
    if (game.score > best) {
      best = game.score;
      bestEl.textContent = best;
      storage.set("snake-best", String(best));
    }
    const title = game.won ? "Você venceu!" : "Fim de jogo";
    showOverlay(title, `Pontuação: ${game.score}`, "Jogar de novo");
  }

  function loop(now) {
    if (status === "running" && now - lastTick >= tickInterval(game.score)) {
      lastTick = now;
      const result = step(game);
      scoreEl.textContent = game.score;
      draw();
      if (result === "dead" || game.over) endGame();
    }
    requestAnimationFrame(loop);
  }

  // Arrows start a fresh game and resume a paused one, but never leave the
  // game-over screen: a key still held when the snake dies would otherwise
  // start a new game before the player sees the score.
  function turn(dir) {
    if (status === "over") return;
    if (status !== "running") start();
    changeDirection(game, dir);
  }

  const KEYS = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    w: "up", s: "down", a: "left", d: "right",
  };

  document.addEventListener("keydown", (e) => {
    // Leave browser shortcuts (Ctrl+R, Ctrl+D, ...) to the browser.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (KEYS[key]) {
      e.preventDefault();
      if (!e.repeat) turn(KEYS[key]);
    } else if (key === " ") {
      e.preventDefault();
      if (e.repeat) return;
      if (status === "running") pause();
      else start();
    } else if (key === "r") {
      restart();
    } else if (key === "t") {
      toggleTheme();
    }
  });

  playBtn.addEventListener("click", start);
  themeBtn.addEventListener("click", toggleTheme);
  document.querySelectorAll(".pad button").forEach((btn) => {
    btn.addEventListener("click", () => turn(btn.dataset.dir));
  });

  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  requestAnimationFrame(loop);
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", setupUI);
}

if (typeof module !== "undefined") {
  module.exports = { createGame, changeDirection, placeFood, step, tickInterval };
}
