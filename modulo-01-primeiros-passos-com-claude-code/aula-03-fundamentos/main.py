"""Simple calculator with a Tkinter UI (Módulo 1 — Aula 3: Fundamentos).

Run with:  python main.py
"""

import ast
import math
import operator
import tkinter as tk

# Supported operators. Expressions are evaluated through Python's AST rather
# than eval(), so only arithmetic is allowed: no names, calls or attributes.
BINARY_OPS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
}
UNARY_OPS = {ast.UAdd: operator.pos, ast.USub: operator.neg}


def evaluate(expression: str) -> int | float:
    """Safely evaluate an arithmetic expression such as '2 + 3 * (4 - 1)'."""

    def _eval(node):
        # type() rather than isinstance(): bool is a subclass of int, so
        # isinstance would let "True + 1" through.
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value
        if isinstance(node, ast.BinOp) and type(node.op) in BINARY_OPS:
            left, right = _eval(node.left), _eval(node.right)
            if isinstance(node.op, ast.Pow):
                _check_power(left, right)
            result = BINARY_OPS[type(node.op)](left, right)
            if isinstance(result, complex):  # e.g. (0-8)^0.5
                raise ValueError("Complex result")
            return result
        if isinstance(node, ast.UnaryOp) and type(node.op) in UNARY_OPS:
            return UNARY_OPS[type(node.op)](_eval(node.operand))
        raise ValueError("Invalid expression")

    expression = expression.replace("×", "*").replace("÷", "/").replace("^", "**")
    result = _eval(ast.parse(expression, mode="eval").body)
    if isinstance(result, float) and not math.isfinite(result):  # 1e309, 1e309*0
        raise ValueError("Result too large")
    return result


MAX_EXPONENT = 1000
MAX_RESULT_DIGITS = 1000


def _check_power(base: int | float, exponent: int | float) -> None:
    """Refuse powers whose result would freeze the app.

    Bounding the exponent alone is not enough: ((9^999)^999)^999 uses only
    small exponents but produces about a billion digits. So the size of the
    result (exponent × digits of the base) is estimated before computing it.
    """
    if abs(exponent) > MAX_EXPONENT:
        raise ValueError("Exponent too large")
    if abs(base) > 1 and exponent > 0 and exponent * math.log10(abs(base)) > MAX_RESULT_DIGITS:
        raise ValueError("Result too large")


def format_result(value: int | float) -> str:
    """Show whole numbers without '.0' and trim long floats."""
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    return f"{value:.10g}" if isinstance(value, float) else str(value)


class Calculator(tk.Tk):
    BUTTONS = [
        ["C", "(", ")", "÷"],
        ["7", "8", "9", "×"],
        ["4", "5", "6", "-"],
        ["1", "2", "3", "+"],
        ["0", ".", "⌫", "="],
    ]

    def __init__(self):
        super().__init__()
        self.title("Calculadora")
        self.resizable(False, False)
        self.configure(bg="#1e1e1e", padx=10, pady=10)

        self.display = tk.StringVar(value="")
        entry = tk.Entry(
            self, textvariable=self.display, font=("Segoe UI", 24), justify="right",
            bd=0, bg="#2d2d2d", fg="white", insertbackground="white", width=14,
        )
        entry.grid(row=0, column=0, columnspan=4, sticky="nsew", pady=(0, 10), ipady=10)

        for r, row in enumerate(self.BUTTONS, start=1):
            for c, label in enumerate(row):
                color = "#ff9500" if label == "=" else "#3a3a3a" if label[0].isdigit() or label == "." else "#505050"
                tk.Button(
                    self, text=label, font=("Segoe UI", 18), width=4, height=1,
                    bg=color, fg="white", activebackground="#666", activeforeground="white",
                    bd=0, command=lambda l=label: self.on_press(l),
                ).grid(row=r, column=c, padx=3, pady=3, sticky="nsew")

        # Keyboard shortcuts
        self.bind("<Return>", lambda e: self.on_press("="))
        self.bind("<KP_Enter>", lambda e: self.on_press("="))
        self.bind("<Escape>", lambda e: self.on_press("C"))
        entry.focus_set()

    def on_press(self, key: str) -> None:
        text = self.display.get()
        if text == "Erro":
            text = ""

        if key == "C":
            self.display.set("")
        elif key == "⌫":
            self.display.set(text[:-1])
        elif key == "=":
            if not text.strip():
                return
            try:
                self.display.set(format_result(evaluate(text)))
            except (SyntaxError, ValueError, ZeroDivisionError, OverflowError):
                self.display.set("Erro")
        else:
            self.display.set(text + key)


def main() -> None:
    Calculator().mainloop()


if __name__ == "__main__":
    main()
