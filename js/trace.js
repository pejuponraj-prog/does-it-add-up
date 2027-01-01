// Licensed under the Apache License, Version 2.0. See LICENSE.
// Checks a calculation written as plain lines, and finds what a wrong or changed
// number reaches. No dependencies and no page: other sites can import this file.
//
//   Guests = 120
//   Chair hire = Guests * 2.75 -> 303.00
//
// The numbers are the vertices of a digraph, with an arc u -> v when v is worked out
// from u. closure(A) is the set of numbers reachable from A. It is a closure operator,
// so it defines a topology on the numbers. When the numbers in A change, closure(A) is
// exactly the set that may have to change with them, and nothing outside it can.

export const LIMITS = {characters: 20000, lines: 300};
const FUNCTIONS = {
  sum: (...a) => a.reduce((x, y) => x + y, 0),
  min: Math.min,
  max: Math.max,
  average: (...a) => a.reduce((x, y) => x + y, 0) / a.length,
  sqrt: Math.sqrt,
  round: (x, d = 0) => roundTo(x, d),
};
const NUMBER = /^(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)(?:[eE]([+-]?\d+))?\s*(%)?/;
const CURRENCY = /[£$€₹¥]/g;

export class SheetError extends Error {}

/** Round half away from zero, ignoring binary noise such as 531.2249999999999. */
export function roundTo(x, digits) {
  const scale = 10 ** digits;
  const y = Math.abs(x) * scale;
  return Math.sign(x) * Math.floor(y + 0.5 + 1e-9 * Math.max(1, y)) / scale;
}

/** Read a printed number: its value and how many decimals of the value it shows. */
export function readNumber(text) {
  let rest = text.replace(CURRENCY, "").trim();
  const sign = /^[-−]/.test(rest) ? -1 : 1;
  rest = rest.replace(/^[-−+]\s*/, "");
  const match = NUMBER.exec(rest);
  if (!match || match[0].length !== rest.length) {
    return null;
  }
  const digits = match[1].replaceAll(",", "");
  const shift = Number(match[2] || 0) - (match[3] ? 2 : 0);
  const decimals = (digits.split(".")[1] || "").length - shift;
  return {
    value: sign * Number(`${digits}e${shift}`),
    decimals: Math.min(Math.max(decimals, -12), 15),
    percent: Boolean(match[3]),
  };
}

function key(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Split a formula into tokens. Names may hold spaces, so the longest known name wins. */
function tokens(text, names, line) {
  const out = [];
  let rest = text.replace(CURRENCY, "").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-");
  while ((rest = rest.trimStart())) {
    const lower = rest.toLowerCase();
    const name = names.find((n) => lower.startsWith(n) && !/^[\p{L}\p{N}_]/u.test(lower.slice(n.length)));
    // "3 beds * 2" must read the name "3 beds", so names come before numbers.
    if (name) {
      out.push({type: "name", value: name});
      rest = rest.slice(name.length);
      continue;
    }
    const number = NUMBER.exec(rest);
    if (number) {
      out.push({type: "number", value: readNumber(number[0]).value});
      rest = rest.slice(number[0].length);
      continue;
    }
    const call = /^([a-z]+)\s*\(/i.exec(rest);
    if (call && Object.hasOwn(FUNCTIONS, call[1].toLowerCase())) {
      out.push({type: "call", value: call[1].toLowerCase()});
      rest = rest.slice(call[1].length);
      continue;
    }
    if ("+-*/^(),".includes(rest[0])) {
      out.push({type: rest[0]});
      rest = rest.slice(1);
      continue;
    }
    const word = /^[^+\-*/^(),]+/.exec(rest)?.[0].trim() || rest[0];
    throw new SheetError(`Line ${line}: "${word}" is not a number or the name of another line.`);
  }
  return out;
}

/** Turn a formula into a function of a getter, and list the names it uses. */
function compile(text, names, line) {
  const list = tokens(text, names, line);
  const deps = [];
  let at = 0;
  let depth = 0;
  const peek = () => list[at]?.type;
  const need = (type) => {
    if (peek() !== type) {
      throw new SheetError(`Line ${line}: "${text.trim()}" is not a complete formula.`);
    }
    return list[at++];
  };
  function binary(next, ops) {
    let left = next();
    while (peek() in ops) {
      const op = ops[list[at++].type];
      const a = left;
      const b = next();
      left = (get) => op(a(get), b(get));
    }
    return left;
  }
  const expression = () => binary(term, {"+": (a, b) => a + b, "-": (a, b) => a - b});
  const term = () => binary(unary, {"*": (a, b) => a * b, "/": (a, b) => a / b});
  function unary() {
    if (++depth > 200) {
      throw new SheetError(`Line ${line}: the formula is too deep.`);
    }
    try {
      if (peek() === "-") {
        at++;
        const x = unary();
        return (get) => -x(get);
      }
      const base = atom();
      if (peek() === "^") {
        at++;
        const power = unary();
        return (get) => base(get) ** power(get);
      }
      return base;
    } finally {
      depth--;
    }
  }
  function atom() {
    if (peek() === "number") {
      const {value} = list[at++];
      return () => value;
    }
    if (peek() === "name") {
      const {value} = list[at++];
      if (!deps.includes(value)) {
        deps.push(value);
      }
      return (get) => get(value);
    }
    if (peek() === "call") {
      const fn = FUNCTIONS[list[at++].value];
      need("(");
      const args = [expression()];
      while (peek() === ",") {
        at++;
        args.push(expression());
      }
      need(")");
      return (get) => fn(...args.map((a) => a(get)));
    }
    need("(");
    const inner = expression();
    need(")");
    return inner;
  }
  const run = expression();
  if (at < list.length) {
    throw new SheetError(`Line ${line}: "${text.trim()}" is not a complete formula.`);
  }
  return {deps, run};
}

/** Read the lines of a calculation. Throws SheetError with a reason a person can use. */
export function parse(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new SheetError("There is no calculation yet. Write one line for each number.");
  }
  if (text.length > LIMITS.characters) {
    throw new SheetError(`The calculation is longer than ${LIMITS.characters} characters.`);
  }
  const rows = new Map();
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.replace(/(^|\s)#.*$/, "").trim();
    if (!line) {
      return;
    }
    const cut = line.indexOf("=");
    if (cut < 1) {
      throw new SheetError(`Line ${i + 1}: write a name, then "=", then a number or a formula.`);
    }
    const name = line.slice(0, cut).trim().replace(/\s+/g, " ");
    if (!/\p{L}/u.test(name) || /[+*/^(),=]|->/.test(name)) {
      throw new SheetError(`Line ${i + 1}: "${name}" cannot be a name. Use words without + * / ^ ( ) or commas.`);
    }
    const id = key(name);
    if (rows.has(id)) {
      throw new SheetError(`Line ${i + 1}: "${name}" is already on line ${rows.get(id).line}. Give each number its own name.`);
    }
    const [formula, printed, more] = line.slice(cut + 1).split(/->|→/);
    if (more !== undefined || !formula.trim()) {
      throw new SheetError(`Line ${i + 1}: write "name = formula -> the number shown".`);
    }
    rows.set(id, {id, name, line: i + 1, formula: formula.trim(), printed: printed?.trim()});
  });
  if (!rows.size) {
    throw new SheetError("There is no calculation yet. Write one line for each number.");
  }
  if (rows.size > LIMITS.lines) {
    throw new SheetError(`The calculation has more than ${LIMITS.lines} numbers.`);
  }
  const names = [...rows.keys()].sort((a, b) => b.length - a.length);
  for (const row of rows.values()) {
    const plain = row.printed === undefined ? readNumber(row.formula) : null;
    if (plain) {
      Object.assign(row, plain, {input: true, deps: [], shown: row.formula});
      continue;
    }
    const {deps, run} = compile(row.formula, names, row.line);
    Object.assign(row, {input: false, deps, run});
    if (row.printed === undefined) {
      continue; // worked out here, nothing to compare it with
    }
    const shown = readNumber(row.printed);
    if (!shown) {
      throw new SheetError(`Line ${row.line}: "${row.printed}" after the arrow is not a number.`);
    }
    Object.assign(row, shown, {shown: row.printed});
  }
  return rows;
}

export function successors(rows) {
  const after = new Map([...rows.keys()].map((id) => [id, []]));
  for (const row of rows.values()) {
    for (const dep of row.deps) {
      after.get(dep).push(row.id);
    }
  }
  return after;
}

/** The smallest set that holds the starting numbers and is closed under following arcs. */
export function closure(after, start) {
  const found = new Set(start);
  const todo = [...found];
  while (todo.length) {
    for (const next of after.get(todo.pop())) {
      if (!found.has(next)) {
        found.add(next);
        todo.push(next);
      }
    }
  }
  return found;
}

/** Inputs first. What is left over sits on or behind a circle. */
export function order(rows) {
  const after = successors(rows);
  const waiting = new Map([...rows.values()].map((r) => [r.id, r.deps.length]));
  const done = [...rows.keys()].filter((id) => waiting.get(id) === 0);
  for (let i = 0; i < done.length; i++) {
    for (const next of after.get(done[i])) {
      waiting.set(next, waiting.get(next) - 1);
      if (waiting.get(next) === 0) {
        done.push(next);
      }
    }
  }
  return done;
}

/** Write a value the way the original number was written. */
export function format(value, row) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "cannot be worked out";
  }
  const symbol = /[£$€₹¥]/.exec(row?.shown || "")?.[0] || "";
  if (row?.percent) {
    return `${(value * 100).toFixed(Math.max(row.decimals - 2, 0))}%`;
  }
  const commas = (row?.shown || "").includes(",") || Math.abs(value) >= 100000;
  const digits = row?.decimals === undefined ? guessDecimals(value) : Math.max(row.decimals, 0);
  const text = commas
    ? Math.abs(value).toLocaleString("en-GB", {minimumFractionDigits: digits, maximumFractionDigits: digits})
    : Math.abs(value).toFixed(digits);
  return `${value < 0 && Number(text.replaceAll(",", "")) !== 0 ? "-" : ""}${symbol}${text}`;
}

function guessDecimals(value) {
  for (let d = 0; d < 6; d++) {
    if (Math.abs(value - roundTo(value, d)) < 1e-9 * Math.max(1, Math.abs(value))) {
      return d;
    }
  }
  return Math.abs(value) >= 100 ? 2 : 4;
}

/**
 * Work out every number again from `start` on, keeping everything outside its closure.
 * Each new value is rounded as the original was, as a person correcting it would do.
 */
function spread(rows, base, start, given) {
  const reach = closure(successors(rows), start);
  const values = new Map(base);
  for (const id of order(rows)) {
    if (!reach.has(id)) {
      continue;
    }
    const row = rows.get(id);
    if (given.has(id)) {
      values.set(id, given.get(id));
    } else if (row.run) {
      const exact = row.run((d) => values.get(d));
      values.set(id, Number.isFinite(exact) && row.decimals !== undefined ? roundTo(exact, row.decimals) : exact);
    }
  }
  return {reach, values};
}

/** The values as written, with the lines that show none worked out from the others. */
function asWritten(rows) {
  const values = new Map();
  for (const id of order(rows)) {
    const row = rows.get(id);
    values.set(id, row.value ?? row.run((d) => values.get(d)));
  }
  return values;
}

/**
 * How far rounding alone can move a result: half a last digit of its own, plus what half
 * a last digit in each rounded number before it can do.
 */
function roundingSlack(rows, row, values) {
  const exact = row.run((d) => values.get(d));
  let slack = 0;
  for (const dep of row.deps) {
    const before = rows.get(dep);
    if (before.input || before.decimals === undefined) {
      continue;
    }
    const half = 0.5 * 10 ** -before.decimals;
    const moved = [half, -half].map((h) => Math.abs(row.run((d) => values.get(d) + (d === dep ? h : 0)) - exact));
    slack += Math.max(...moved.filter(Number.isFinite), 0);
  }
  return slack;
}

/** "right" or "rounding" when the number shown fits its formula, else null. */
function fits(rows, row, values, exact) {
  const gap = Math.abs(exact - row.value);
  const own = 0.5 * 10 ** -row.decimals + 1e-9 * Math.max(1e-6, Math.abs(exact), Math.abs(row.value));
  if (gap <= own) {
    return "right";
  }
  return gap <= own + roundingSlack(rows, row, values) ? "rounding" : null;
}

/**
 * Check a calculation.
 * Returns {ok, verdict, counts, rows, fixes, circular}. Each row has a status:
 *   given    a starting number, which nothing here can check
 *   right    the formula gives the number shown
 *   rounding only rounding separates them
 *   wrong    the formula does not give the number shown
 *   follows  it fits its own formula, but uses a wrong number, so it changes too
 *   worked   the line showed no number; this is what the formula gives
 *   stuck    it depends on itself, or cannot be worked out
 */
export function check(text) {
  const rows = parse(text);
  const after = successors(rows);
  const sorted = order(rows);
  const place = new Map(sorted.map((id, i) => [id, i]));
  const values = asWritten(rows);
  const status = new Map();
  const now = new Map(); // each value once the wrong ones are corrected
  for (const row of rows.values()) {
    if (!place.has(row.id)) {
      status.set(row.id, "stuck");
    }
  }
  for (const id of sorted) {
    const row = rows.get(id);
    if (row.input) {
      status.set(id, "given");
      now.set(id, row.value);
      continue;
    }
    const exact = row.run((d) => values.get(d));
    const fixed = row.run((d) => now.get(d));
    if (!Number.isFinite(exact) || !Number.isFinite(fixed)) {
      status.set(id, "stuck");
      now.set(id, NaN);
      continue;
    }
    if (row.value === undefined) {
      status.set(id, "worked");
      now.set(id, fixed);
      continue;
    }
    const moved = row.deps.some((d) => now.get(d) !== values.get(d));
    const before = fits(rows, row, values, exact);
    if (moved) {
      // The number may already have been worked out from the right value.
      const after = fits(rows, row, now, fixed);
      status.set(id, after || (before ? "follows" : "wrong"));
      now.set(id, after ? row.value : roundTo(fixed, row.decimals));
    } else {
      status.set(id, before || "wrong");
      now.set(id, before ? row.value : roundTo(fixed, row.decimals));
    }
  }
  const out = [...rows.values()].map((row) => {
    const state = status.get(row.id);
    const next = now.get(row.id);
    return {
      name: row.name, line: row.line, formula: row.input ? null : row.formula,
      shown: row.shown ?? null, status: state, value: values.get(row.id) ?? null,
      expected: ["wrong", "follows", "worked"].includes(state) ? format(next, row) : null,
      uses: row.deps.map((d) => rows.get(d).name),
      reaches: closure(after, [row.id]).size - 1,
    };
  });
  const by = (s) => out.filter((r) => r.status === s).length;
  const counts = {
    numbers: out.length, given: by("given"), wrong: by("wrong"), follow: by("follows"),
    right: by("right") + by("rounding"), worked: by("worked"), stuck: by("stuck"),
  };
  const checked = counts.wrong + counts.right + counts.follow;
  const fixes = out.filter((r) => r.status === "wrong" || r.status === "follows")
    .sort((a, b) => place.get(key(a.name)) - place.get(key(b.name)))
    .map((r) => ({name: r.name, line: r.line, from: r.shown, to: r.expected,
      why: r.status === "wrong" ? "wrong" : "uses a corrected number"}));
  return {
    ok: counts.wrong === 0 && counts.stuck === 0,
    verdict: verdict(counts, checked),
    counts: {...counts, checked},
    rows: out,
    fixes,
  };
}

function plural(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

function verdict(counts, checked) {
  if (counts.wrong) {
    const follow = counts.follow
      ? ` ${plural(counts.follow, "more number")} ${counts.follow === 1 ? "uses" : "use"} it and must change too.`
        .replace(" it ", counts.wrong === 1 ? " it " : " them ")
      : " Nothing else changes with it.".replace("it.", counts.wrong === 1 ? "it." : "them.");
    const stand = counts.follow && counts.right
      ? ` The other ${counts.right === 1 ? "result stands" : `${counts.right} results stand`}.` : "";
    return `${plural(counts.wrong, "number is", "numbers are")} wrong.${follow}${stand}`;
  }
  if (counts.stuck) {
    return `${plural(counts.stuck, "number")} cannot be worked out.`;
  }
  if (!checked) {
    return "There is nothing to check yet. Add a formula and the number it should give.";
  }
  return checked === 1 ? "The one result adds up." : `All ${checked} results add up.`;
}

/** Change one number and find everything that has to change with it. */
export function change(text, name, value) {
  const rows = parse(text);
  const row = rows.get(key(String(name)));
  if (!row) {
    throw new SheetError(`There is no number called "${name}". The names are: ${[...rows.values()].map((r) => r.name).join(", ")}.`);
  }
  const wanted = typeof value === "number" && Number.isFinite(value)
    ? {value, decimals: guessDecimals(value)} : readNumber(String(value));
  if (!wanted) {
    throw new SheetError(`"${value}" is not a number.`);
  }
  const stuck = rows.size - order(rows).length;
  if (stuck) {
    throw new SheetError("Some numbers depend on themselves. Correct that first.");
  }
  if (!check(text).ok) {
    throw new SheetError("The calculation has a wrong number. Correct it first, or the change would build on it.");
  }
  const base = asWritten(rows);
  const {reach, values} = spread(rows, base, [row.id], new Map([[row.id, wanted.value]]));
  const place = new Map(order(rows).map((id, i) => [id, i]));
  const changes = [];
  for (const id of [...reach].sort((a, b) => place.get(a) - place.get(b))) {
    const r = rows.get(id);
    const digits = {...r, decimals: id === row.id ? Math.max(wanted.decimals, r.decimals ?? 0) : r.decimals};
    const from = base.get(id);
    const to = values.get(id);
    if (!(Math.abs(to - from) <= 1e-9 * Math.max(1e-6, Math.abs(from)))) {
      changes.push({name: r.name, line: r.line, from: format(from, r), to: format(to, digits)});
    }
  }
  return {
    ok: true,
    name: row.name,
    changes,
    reaches: reach.size - 1,
    unchanged: rows.size - changes.length,
    replaces_formula: !row.input,
  };
}

/**
 * Numbers in a calculation that its source text does not contain, so an agent that read
 * the text cannot slip in a number of its own.
 */
export function notInSource(text, source) {
  const list = (s) => (s.replace(CURRENCY, "").match(/\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+/g) || [])
    .map((n) => Number(n.replaceAll(",", "")));
  const known = new Set(list(source));
  const lines = text.split(/\r?\n/).map((l) => l.replace(/(^|\s)#.*$/, "")
    .slice(l.indexOf("=") + 1)).join("\n");
  return [...new Set(list(lines))].filter((n) => !known.has(n));
}

/** The calculation with every correction typed in. */
export function corrected(text) {
  const {fixes} = check(text);
  const to = new Map(fixes.map((f) => [f.line, f.to]));
  return text.split(/\r?\n/).map((line, i) => to.has(i + 1)
    ? line.replace(/(->|→)\s*[^#]*?(\s*(?:\s#.*)?)$/, (_, arrow, tail) => `${arrow} ${to.get(i + 1)}${tail}`)
    : line).join("\n");
}
