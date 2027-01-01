// Licensed under the Apache License, Version 2.0. See LICENSE.
// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import {EXAMPLES} from "../js/examples.js";
import {CHECK, TRACE} from "../js/shared-reads.js";
import {change, check, closure, corrected, notInSource, order, parse, readNumber, roundTo, successors} from "../js/trace.js";

test("each example says what its note promises", () => {
  const [marquee, trip, pump] = EXAMPLES.map((e) => check(e.text));
  assert.deepEqual(marquee.fixes[0], {name: "Chair hire", line: 7, from: "£303.00", to: "£330.00", why: "wrong"});
  assert.equal(marquee.fixes.at(-1).to, "£1,593.67");
  assert.equal(marquee.counts.follow, 7);
  assert.equal(trip.verdict, "All 5 results add up.");
  assert.deepEqual(pump.fixes.map((f) => f.to), ["23.2", "5.78", "8.03", "9.23"]);
});

test("one swapped digit in a building contract reaches two payments, not the first", () => {
  const {text} = EXAMPLES.find((e) => e.id === "contract");
  const result = check(text);
  assert.equal(result.verdict, "1 number is wrong. 12 more numbers use it and must change too. The other 15 results stand.");
  const to = new Map(result.fixes.map((f) => [f.name, f.to]));
  assert.equal(to.get("Slab concrete"), "56.70");
  assert.equal(to.get("Payment 2"), "£20,559.48");
  assert.equal(to.get("Payment 3"), "£41,629.94");
  assert.equal(to.get("Paid so far"), "£75,408.03");
  assert.equal(to.has("Payment 1"), false);
  assert.equal(to.has("Groundworks"), false);
  const moved = change(corrected(text), "Frame price", "£3,100.00").changes.map((c) => c.name);
  assert.ok(moved.includes("Payment 3") && !moved.includes("Payment 2"));
});

test("a corrected sheet adds up, and keeps its comments", () => {
  for (const {text} of EXAMPLES) {
    assert.equal(check(corrected(text)).ok, true);
  }
  assert.match(corrected("a = 1 # one\nb = a * 2 -> 3 # two"), /b = a \* 2 -> 2\s+# two/);
});

test("numbers are read as printed", () => {
  assert.equal(readNumber("£1,450.00").value, 1450);
  assert.equal(readNumber("20%").value, 0.2);
  assert.equal(readNumber("-3.5").value, -3.5);
  assert.equal(readNumber("1.2.3"), null);
  assert.equal(readNumber("12 chairs"), null);
  assert.equal(roundTo(531.225, 2), 531.23);
  assert.equal(roundTo(-1.005, 2), -1.01);
});

test("formulas follow the usual order of operations", () => {
  const value = (f) => check(`x = ${f} -> 0`).rows[0].expected;
  assert.equal(check("x = 2 + 3 * 4 -> 14").ok, true);
  assert.equal(check("x = -2 ^ 2 -> -4").ok, true);
  assert.equal(check("x = 2 ^ 3 ^ 2 -> 512").ok, true);
  assert.equal(check("x = 10 - 4 - 3 -> 3").ok, true);
  assert.equal(check("x = sum(1, 2, 3) + max(4, 5) -> 11").ok, true);
  assert.equal(value("(1 + 2) * 3"), "9");
});

test("rounding alone is not called a mistake", () => {
  const r = check("a = 1\nb = a / 3 -> 0.33\nc = b * 300 -> 100");
  assert.equal(r.ok, true);
  assert.equal(r.rows[2].status, "rounding");
  assert.equal(check("a = 1\nb = a / 3 -> 0.33\nc = b * 300 -> 103").ok, false);
});

test("bad lines get a reason, not a guess", () => {
  for (const [text, reason] of [
    ["", /no calculation/], ["x", /write a name/], ["a = 1\nA = 2", /already on line 1/],
    ["x = fish * 2", /"fish"/], ["x = 2 +", /not a complete formula/], ["x = 2 -> about 2", /not a number/],
    ["x = constructor(2)", /not a number/], ["x = 1 -> 1 -> 1", /name = formula/],
  ]) {
    assert.throws(() => check(text), reason, text);
  }
  assert.equal(check("a = b + 1 -> 2\nb = a - 1 -> 1").counts.stuck, 2);
  assert.equal(check("a = 1 / 0 -> 1").counts.stuck, 1);
});

test("closure is a closure operator", () => {
  const rows = parse(EXAMPLES[0].text);
  const after = successors(rows);
  const ids = [...rows.keys()];
  for (let i = 0; i < 300; i++) {
    const a = ids.filter(() => Math.random() < 0.2);
    const b = ids.filter(() => Math.random() < 0.2);
    const ca = closure(after, a);
    assert.ok(a.every((x) => ca.has(x)));
    assert.deepEqual(closure(after, ca), ca);
    assert.deepEqual(new Set([...ca, ...closure(after, b)]), new Set(closure(after, [...a, ...b])));
  }
  assert.equal(closure(after, []).size, 0);
});

/** A random calculation whose results are right. */
function randomSheet(n) {
  const lines = [];
  const values = [];
  for (let i = 0; i < n; i++) {
    if (i < 3 || Math.random() < 0.25) {
      values.push(1 + Math.floor(Math.random() * 90));
      lines.push(`n${i} = ${values[i]}`);
      continue;
    }
    const pick = () => Math.floor(Math.random() * i);
    const [a, b] = [pick(), pick()];
    const op = Math.random() < 0.6 ? "+" : "-";
    values.push(op === "+" ? values[a] + values[b] : values[a] - values[b]);
    lines.push(`n${i} = n${a} ${op} n${b} -> ${values[i]}`);
  }
  return {lines, values};
}

test("a planted mistake is found, and nothing outside its closure is touched", () => {
  for (let i = 0; i < 1500; i++) {
    const {lines, values} = randomSheet(14);
    assert.equal(check(lines.join("\n")).ok, true);
    const results = lines.map((l, k) => l.includes("->") ? k : -1).filter((k) => k >= 0);
    if (!results.length) {
      continue;
    }
    const at = results[Math.floor(Math.random() * results.length)];
    const bad = [...lines];
    bad[at] = bad[at].replace(/-> .*/, `-> ${values[at] + 7}`);
    const text = bad.join("\n");
    const result = check(text);
    const wrong = result.rows.filter((r) => r.status === "wrong").map((r) => r.name);
    // The lines that use it were worked out from the right value, so only it is wrong.
    assert.deepEqual(wrong, [`n${at}`]);
    assert.equal(result.counts.follow, 0);
    const rows = parse(text);
    const reach = closure(successors(rows), [`n${at}`]);
    for (const row of result.rows) {
      if (!reach.has(row.name)) {
        assert.equal(row.expected, null);
      }
    }
    assert.equal(check(corrected(text)).ok, true);
    assert.deepEqual(corrected(text), lines.join("\n"));
  }
});

test("a mistake that later lines were built on is one mistake", () => {
  const r = check("a = 10\nb = a * 2 -> 30\nc = b + 1 -> 31\nd = a * 2 + 1 -> 21");
  assert.deepEqual(r.rows.map((x) => x.status), ["given", "wrong", "follows", "right"]);
  assert.deepEqual(r.fixes.map((f) => f.to), ["20", "21"]);
});

test("changing a number gives what a full recalculation gives", () => {
  for (let i = 0; i < 800; i++) {
    const {lines} = randomSheet(12);
    const {changes} = change(lines.join("\n"), "n1", 1234);
    const got = new Map(changes.map((c) => [c.name, c.to]));
    const fresh = check(lines.map((l, k) => k === 1 ? "n1 = 1234" : l.replace(/ ->.*/, "")).join("\n"));
    for (const row of fresh.rows) {
      const now = got.get(row.name) ?? lines[Number(row.name.slice(1))].split(/->|=/).at(-1).trim();
      assert.equal(Number(now), row.value, row.name);
    }
  }
  assert.throws(() => change(EXAMPLES[0].text, "Guests", 90), /wrong number/);
  assert.throws(() => change(EXAMPLES[1].text, "Teachers", 9), /no number called/);
});

test("a number that the source does not hold is named", () => {
  assert.deepEqual(notInSource("a = 24\nb = a * 3.50 -> 84", "24 chairs at £3.50 is £84"), []);
  assert.deepEqual(notInSource("a = 24\nb = a * 3.55 -> 84", "24 chairs at £3.50 is £84"), [3.55]);
});

test("agents get a reason when the lines cannot be read", () => {
  assert.equal(CHECK.execute({calculation: "nonsense"}).ok, false);
  assert.equal(CHECK.execute({calculation: "a = 2\nb = a * 2 -> 5"}).corrections[0].to, "4");
  assert.equal(TRACE.execute({calculation: "a = 2\nb = a * 2 -> 4", name: "A", value: "3"}).changes[1].to, "6");
});

test("a long calculation is quick", () => {
  const lines = ["n0 = 1"];
  for (let i = 1; i < 300; i++) {
    lines.push(`n${i} = n${i - 1} + 1 -> ${i + 1}`);
  }
  const start = performance.now();
  assert.equal(check(lines.join("\n")).ok, true);
  assert.ok(performance.now() - start < 500);
  assert.equal(order(parse(lines.join("\n"))).length, 300);
});
