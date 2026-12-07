// Tests for the Snake game logic. Run with: node test_snake.js
const path = require("path");
const assert = require("assert");
const g = require(path.join(__dirname, "main.js"));
let n = 0;
const ok = (c, m) => { assert(c, m); n++; };
const zero = () => 0;

// moves forward
let s = g.createGame(10, 10, zero);
s.food = { x: 0, y: 0 };
const h = { ...s.snake[0] };
ok(g.step(s) === "move", "move");
ok(s.snake[0].x === h.x + 1 && s.snake.length === 3, "forward");

// reversal ignored, same direction ignored, valid turn accepted
ok(!g.changeDirection(s, "left"), "reverse ignored");
ok(!g.changeDirection(s, "right"), "same ignored");
ok(g.changeDirection(s, "up"), "turn ok");
ok(!g.changeDirection(s, "down"), "reverse of queued ignored");
ok(g.changeDirection(s, "left"), "second queued turn");
ok(!g.changeDirection(s, "up"), "queue limit / same");
g.step(s); g.step(s);
ok(s.dir === "left", "queued turns applied");

// eating grows and scores
s = g.createGame(10, 10, zero);
s.food = { x: s.snake[0].x + 1, y: s.snake[0].y };
ok(g.step(s, zero) === "eat", "eat");
ok(s.score === 1 && s.snake.length === 4, "grow+score");
ok(!s.snake.some(p => p.x === s.food.x && p.y === s.food.y), "food not on snake");

// wall
s = g.createGame(10, 10, zero);
s.food = { x: 0, y: 9 };
let r; for (let i = 0; i < 10; i++) r = g.step(s);
ok(r === "dead" && s.over, "wall death");
ok(g.step(s) === "dead", "stays dead");

// self collision
s = g.createGame(10, 10, zero);
s.snake = [{x:5,y:5},{x:4,y:5},{x:4,y:6},{x:5,y:6},{x:6,y:6},{x:6,y:5}];
s.food = { x: 0, y: 0 };
s.dir = "right"; g.changeDirection(s, "down");
ok(g.step(s) === "dead", "self death");

// moving into the tail cell is allowed (tail moves away)
s = g.createGame(10, 10, zero);
s.snake = [{x:5,y:5},{x:5,y:6},{x:4,y:6},{x:4,y:5}];
s.food = { x: 0, y: 0 }; s.dir = "up"; g.changeDirection(s, "left");
ok(g.step(s) === "move", "chase tail ok");

// food never on snake, random
for (let t = 0; t < 200; t++) {
  s = g.createGame(5, 5);
  ok(!s.snake.some(p => p.x === s.food.x && p.y === s.food.y), "random food");
}

// full board = win
s = g.createGame(2, 2, zero);
s.snake = [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
g.placeFood(s);
ok(s.won && s.over && s.food === null, "win");

ok(g.tickInterval(0) === 140 && g.tickInterval(100) === 60, "speed");
console.log(`all ${n} checks passed`);
