export type AngleMode = "DEG" | "RAD";

type Token =
  | { type: "number"; value: number }
  | { type: "op"; value: string }
  | { type: "func"; value: string }
  | { type: "lparen" }
  | { type: "rparen" };

const FUNCTIONS = new Set(["sin", "cos", "tan", "asin", "acos", "atan", "sqrt", "log", "ln", "abs"]);

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

const PRECEDENCE: Record<string, number> = {
  "+": 1,
  "-": 1,
  "*": 2,
  "/": 2,
  "%": 2,
  "^": 3,
  "u-": 4, // unary negation
  "!": 5,  // postfix factorial
};

const RIGHT_ASSOC = new Set(["^", "u-"]);

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0) throw new Error("Faktorial hanya untuk bilangan ≥ 0");
  if (!Number.isInteger(n)) throw new Error("Faktorial hanya untuk bilangan bulat");
  if (n > 170) throw new Error("Angka terlalu besar");
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function normalizeExpression(raw: string): string {
  return raw
    .trim()
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-")
    .replaceAll("π", "pi")
    .replaceAll("√(", "sqrt(")
    .replaceAll("√", "sqrt")
    .replaceAll(",", ".")
    .toLowerCase();
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let dotCount = 0;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === ".") dotCount++;
        if (dotCount > 1) throw new Error("Format angka tidak valid");
        numStr += expr[i++];
      }
      // Scientific notation e.g. 1e-5
      if (i < expr.length && expr[i] === "e" && (expr[i + 1] === "+" || expr[i + 1] === "-" || /[0-9]/.test(expr[i + 1] ?? ""))) {
        numStr += expr[i++];
        if (expr[i] === "+" || expr[i] === "-") numStr += expr[i++];
        let expDigits = "";
        while (i < expr.length && /[0-9]/.test(expr[i])) expDigits += expr[i++];
        if (!expDigits) throw new Error("Format notasi ilmiah tidak valid");
        numStr += expDigits;
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) throw new Error("Angka tidak valid");
      tokens.push({ type: "number", value });
      continue;
    }

    if (/[a-z]/.test(ch)) {
      let word = "";
      while (i < expr.length && /[a-z]/.test(expr[i])) {
        word += expr[i++];
      }
      if (FUNCTIONS.has(word)) {
        // Handle shorthand like sqrt9 -> sqrt(9) handled naturally in shunting-yard
        const prev = tokens[tokens.length - 1];
        if (prev && (prev.type === "number" || prev.type === "rparen" || (prev.type === "op" && prev.value === "!"))) {
          tokens.push({ type: "op", value: "*" });
        }
        tokens.push({ type: "func", value: word });
      } else if (word in CONSTANTS) {
        const prev = tokens[tokens.length - 1];
        if (prev && (prev.type === "number" || prev.type === "rparen" || (prev.type === "op" && prev.value === "!"))) {
          tokens.push({ type: "op", value: "*" });
        }
        tokens.push({ type: "number", value: CONSTANTS[word] });
      } else {
        throw new Error(`Fungsi atau konstanta tidak dikenal: "${word}"`);
      }
      continue;
    }

    if (ch === "(") {
      const prev = tokens[tokens.length - 1];
      if (prev && (prev.type === "number" || prev.type === "rparen" || (prev.type === "op" && prev.value === "!"))) {
        tokens.push({ type: "op", value: "*" });
      }
      tokens.push({ type: "lparen" });
      i++;
      continue;
    }

    if (ch === ")") {
      tokens.push({ type: "rparen" });
      i++;
      continue;
    }

    if ("+-*/%^!".includes(ch)) {
      const prev = tokens[tokens.length - 1];
      const isUnaryPosition =
        !prev || prev.type === "lparen" || (prev.type === "op" && prev.value !== "!") || prev.type === "func";
      if (ch === "-" && isUnaryPosition) {
        tokens.push({ type: "op", value: "u-" });
      } else if (ch === "+" && isUnaryPosition) {
        // Skip unary plus
      } else {
        tokens.push({ type: "op", value: ch });
      }
      i++;
      continue;
    }

    throw new Error(`Karakter tidak valid: "${ch}"`);
  }

  return tokens;
}

function toRpn(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const stack: Token[] = [];

  for (const token of tokens) {
    if (token.type === "number") {
      output.push(token);
    } else if (token.type === "func") {
      stack.push(token);
    } else if (token.type === "op") {
      if (token.value === "!") {
        output.push(token);
        continue;
      }
      while (stack.length > 0) {
        const top = stack[stack.length - 1];
        if (
          top.type === "func" ||
          (top.type === "op" &&
            (PRECEDENCE[top.value] > PRECEDENCE[token.value] ||
              (PRECEDENCE[top.value] === PRECEDENCE[token.value] && !RIGHT_ASSOC.has(token.value))))
        ) {
          output.push(stack.pop()!);
        } else {
          break;
        }
      }
      stack.push(token);
    } else if (token.type === "lparen") {
      stack.push(token);
    } else if (token.type === "rparen") {
      let foundLeft = false;
      while (stack.length > 0) {
        const top = stack.pop()!;
        if (top.type === "lparen") {
          foundLeft = true;
          break;
        }
        output.push(top);
      }
      if (!foundLeft) throw new Error("Kurung tidak seimbang");
      if (stack.length > 0 && stack[stack.length - 1].type === "func") {
        output.push(stack.pop()!);
      }
    }
  }

  while (stack.length > 0) {
    const top = stack.pop()!;
    if (top.type === "lparen" || top.type === "rparen") {
      throw new Error("Kurung tidak seimbang");
    }
    output.push(top);
  }

  return output;
}

function evalFunc(name: string, x: number, angleMode: AngleMode): number {
  const toRad = (v: number) => (angleMode === "DEG" ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === "DEG" ? (v * 180) / Math.PI : v);

  switch (name) {
    case "sin":
      return Math.sin(toRad(x));
    case "cos":
      return Math.cos(toRad(x));
    case "tan": {
      const c = Math.cos(toRad(x));
      if (Math.abs(c) < 1e-14) throw new Error("Nilai tan tidak terdefinisi");
      return Math.tan(toRad(x));
    }
    case "asin":
      if (x < -1 || x > 1) throw new Error("Input asin harus antara -1 dan 1");
      return fromRad(Math.asin(x));
    case "acos":
      if (x < -1 || x > 1) throw new Error("Input acos harus antara -1 dan 1");
      return fromRad(Math.acos(x));
    case "atan":
      return fromRad(Math.atan(x));
    case "sqrt":
      if (x < 0) throw new Error("Akar bilangan negatif tidak valid");
      return Math.sqrt(x);
    case "log":
      if (x <= 0) throw new Error("Logaritma hanya untuk angka > 0");
      return Math.log10(x);
    case "ln":
      if (x <= 0) throw new Error("Ln hanya untuk angka > 0");
      return Math.log(x);
    case "abs":
      return Math.abs(x);
    default:
      throw new Error(`Fungsi tidak dikenal: ${name}`);
  }
}

export function evaluateExpression(raw: string, angleMode: AngleMode = "DEG"): number {
  const normalized = normalizeExpression(raw);
  if (!normalized) throw new Error("Masukkan ekspresi matematika");

  const tokens = tokenize(normalized);
  if (tokens.length === 0) throw new Error("Masukkan ekspresi matematika");

  const rpn = toRpn(tokens);
  const stack: number[] = [];

  for (const token of rpn) {
    if (token.type === "number") {
      stack.push(token.value);
    } else if (token.type === "func") {
      const a = stack.pop();
      if (a === undefined) throw new Error("Argumen fungsi kurang");
      stack.push(evalFunc(token.value, a, angleMode));
    } else if (token.type === "op") {
      if (token.value === "u-") {
        const a = stack.pop();
        if (a === undefined) throw new Error("Ekspresi tidak lengkap");
        stack.push(-a);
      } else if (token.value === "!") {
        const a = stack.pop();
        if (a === undefined) throw new Error("Ekspresi tidak lengkap");
        stack.push(factorial(a));
      } else {
        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error("Ekspresi tidak lengkap");
        let res: number;
        switch (token.value) {
          case "+":
            res = a + b;
            break;
          case "-":
            res = a - b;
            break;
          case "*":
            res = a * b;
            break;
          case "/":
            if (b === 0) throw new Error("Tidak bisa membagi dengan nol");
            res = a / b;
            break;
          case "%":
            res = a % b;
            break;
          case "^":
            res = Math.pow(a, b);
            break;
          default:
            throw new Error(`Operator tidak dikenal: ${token.value}`);
        }
        if (!Number.isFinite(res)) throw new Error("Hasil perhitungan tidak terdefinisi");
        stack.push(res);
      }
    }
  }

  if (stack.length !== 1) throw new Error("Ekspresi tidak valid");
  const result = stack[0];
  // Clean floating point noise like 0.1 + 0.2 = 0.30000000000000004
  return Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
}

export function formatCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return "Error";
  if (value === 0) return "0";
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-7) {
    return value.toExponential(6).replace(/\.?0+e/, "e");
  }
  return String(Number(value.toPrecision(12)));
}

export function calcDiscount(originalPrice: number, discountPct: number, extraTaxPct = 0) {
  if (originalPrice < 0 || discountPct < 0 || extraTaxPct < 0) {
    throw new Error("Nilai tidak boleh negatif");
  }
  const saved = originalPrice * (discountPct / 100);
  const afterDiscount = originalPrice - saved;
  const tax = afterDiscount * (extraTaxPct / 100);
  const finalPrice = afterDiscount + tax;
  return { saved, afterDiscount, tax, finalPrice };
}

export function calcPercentOf(percent: number, base: number): number {
  return (percent / 100) * base;
}

export function calcPercentChange(from: number, to: number): number {
  if (from === 0) throw new Error("Nilai awal tidak boleh nol");
  return ((to - from) / Math.abs(from)) * 100;
}
