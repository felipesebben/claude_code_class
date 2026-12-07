/**
 * Simple calculator (Módulo 1 — Aula 3: Fundamentos), JavaScript version.
 *
 * Open index.html in a browser to use it. The math part also runs in Node:
 *   node -e "console.log(require('./main.js').evaluate('2+3*4'))"
 */

// ---------------------------------------------------------------------------
// Math engine
//
// Expressions are parsed by hand instead of using eval() or new Function(),
// so only arithmetic is accepted: anything else is an error, never run as code.
// ---------------------------------------------------------------------------

/** Split "12.5×(3-1)" into tokens: ["12.5", "*", "(", "3", "-", "1", ")"]. */
function tokenize(expression) {
  const text = expression.replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  const tokens = text.match(/\d+\.?\d*|\.\d+|[-+*/%^()]|./g) || [];
  for (const token of tokens) {
    if (!/^(\d+\.?\d*|\.\d+|[-+*/%^()])$/.test(token)) {
      throw new SyntaxError(`Invalid character: ${token}`);
    }
  }
  return tokens;
}

/**
 * Recursive-descent parser. Each function handles one precedence level,
 * from lowest to highest, mirroring Python's rules:
 *
 *   expression := term (("+" | "-") term)*
 *   term       := unary (("*" | "/" | "%") unary)*
 *   unary      := ("+" | "-") unary | power
 *   power      := primary ("^" unary)?          (right-associative: 2^3^2 = 2^9)
 *   primary    := number | "(" expression ")"
 */
function evaluate(expression) {
  const tokens = tokenize(expression);
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseExpression() {
    let value = parseTerm();
    while (peek() === "+" || peek() === "-") {
      value = next() === "+" ? value + parseTerm() : value - parseTerm();
    }
    return value;
  }

  function parseTerm() {
    let value = parseUnary();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = next();
      const right = parseUnary();
      if ((op === "/" || op === "%") && right === 0) {
        throw new RangeError("Division by zero");
      }
      if (op === "*") value *= right;
      else if (op === "/") value /= right;
      else value = ((value % right) + right) % right; // Python-style modulo: -7 % 3 = 2
    }
    return value;
  }

  function parseUnary() {
    if (peek() === "+") { next(); return parseUnary(); }
    if (peek() === "-") { next(); return -parseUnary(); }
    return parsePower();
  }

  function parsePower() {
    const base = parsePrimary();
    if (peek() === "^") {
      next();
      return base ** parseUnary();
    }
    return base;
  }

  function parsePrimary() {
    const token = next();
    if (token === "(") {
      const value = parseExpression();
      if (next() !== ")") throw new SyntaxError("Missing )");
      return value;
    }
    if (token !== undefined && /^[\d.]/.test(token)) return parseFloat(token);
    throw new SyntaxError("Invalid expression");
  }

  const result = parseExpression();
  if (pos < tokens.length) throw new SyntaxError("Unexpected input");
  if (!Number.isFinite(result)) throw new RangeError("Result too large");
  return result;
}

/**
 * Integers that a double holds exactly are shown in full (123456789012).
 * Everything else is rounded to 12 significant digits, which trims
 * floating-point noise: 0.1 + 0.2 shows "0.3", not "0.30000000000000004".
 * Numbers too big for that keep scientific notation (2^60 shows
 * "1.15292150461e+18"), so rounding never shows up as made-up digits.
 */
function formatResult(value) {
  if (Number.isSafeInteger(value)) return String(value);
  const rounded = value.toPrecision(12);
  if (rounded.includes("e")) return rounded.replace(/\.?0+e/, "e");
  return String(Number(rounded));
}

// ---------------------------------------------------------------------------
// User interface (only runs in a browser)
// ---------------------------------------------------------------------------

const BUTTONS = [
  ["C", "(", ")", "÷"],
  ["7", "8", "9", "×"],
  ["4", "5", "6", "-"],
  ["1", "2", "3", "+"],
  ["0", ".", "⌫", "="],
];

function setupUI() {
  const display = document.getElementById("display");
  const keypad = document.getElementById("keypad");

  function onPress(key) {
    let text = display.value === "Erro" ? "" : display.value;

    if (key === "C") {
      display.value = "";
    } else if (key === "⌫") {
      display.value = text.slice(0, -1);
    } else if (key === "=") {
      if (!text.trim()) return;
      try {
        display.value = formatResult(evaluate(text));
      } catch {
        display.value = "Erro";
      }
    } else {
      display.value = text + key;
    }
    display.focus();
  }

  for (const row of BUTTONS) {
    for (const label of row) {
      const button = document.createElement("button");
      button.textContent = label;
      button.className = label === "=" ? "equals" : /[\d.]/.test(label) ? "digit" : "operator";
      button.addEventListener("click", () => onPress(label));
      keypad.appendChild(button);
    }
  }

  // Keyboard shortcuts: Enter calculates, Escape clears.
  display.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); onPress("="); }
    if (event.key === "Escape") { event.preventDefault(); onPress("C"); }
  });
  display.focus();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", setupUI);
}

// Let Node import the math functions for testing.
if (typeof module !== "undefined") {
  module.exports = { evaluate, formatResult, tokenize };
}
