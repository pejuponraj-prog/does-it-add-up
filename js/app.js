// Licensed under the Apache License, Version 2.0. See LICENSE.
// The page: the sheet, its result, the map and the "what if" form. The assistant's
// actions call the same methods as the buttons do.
import {EXAMPLES} from "./examples.js";
import {SheetError, change, check, corrected} from "./trace.js";
import {drawMap} from "./map.js";

const STATUS = {
  given: "Given",
  right: "Adds up",
  rounding: "Adds up, rounding only",
  wrong: "Wrong",
  follows: "Changes too",
  worked: "Worked out here",
  stuck: "Cannot be worked out",
};

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

class Page {
  constructor() {
    this.sheet = document.querySelector("#sheet");
    this.previous = null;
    this.tried = null;
    this.result = null;
    this.error = null;
  }

  start() {
    const list = document.querySelector("#examples");
    for (const example of EXAMPLES) {
      const button = el("button", {type: "button", textContent: example.title, title: example.note});
      button.addEventListener("click", () => this.put(example.text));
      list.append(button);
    }
    // index.html?example=contract opens that example, so a link can point at it.
    const asked = new URLSearchParams(location.search).get("example");
    this.sheet.value = (EXAMPLES.find((e) => e.id === asked) ?? EXAMPLES[0]).text;
    this.sheet.addEventListener("input", () => {
      this.previous = null;
      this.refresh();
    });
    document.querySelector("#correct").addEventListener("click", () => this.correct());
    document.querySelector("#undo").addEventListener("click", () => this.undo());
    document.querySelector("#whatif").addEventListener("submit", (event) => {
      event.preventDefault();
      this.tryChange(document.querySelector("#whatif-name").value, document.querySelector("#whatif-value").value);
    });
    document.querySelector("#whatif-clear").addEventListener("click", () => {
      this.tried = null;
      this.render();
    });
    this.refresh();
  }

  /** Replace the sheet. Undo brings the old one back. */
  put(text) {
    const before = this.sheet.value;
    let result;
    try {
      result = check(text);
    } catch (error) {
      if (error instanceof SheetError) {
        return {ok: false, reason: error.message};
      }
      throw error;
    }
    this.sheet.value = text;
    this.previous = before === text ? this.previous : before;
    this.refresh();
    return {ok: true, verdict: result.verdict, counts: result.counts, fixes: result.fixes};
  }

  correct() {
    return this.put(corrected(this.sheet.value));
  }

  undo() {
    if (this.previous !== null) {
      this.sheet.value = this.previous;
      this.previous = null;
      this.refresh();
    }
  }

  tryChange(name, value) {
    const say = document.querySelector("#whatif-error");
    try {
      this.tried = change(this.sheet.value, name, value);
      say.textContent = "";
    } catch (error) {
      if (!(error instanceof SheetError)) {
        throw error;
      }
      this.tried = null;
      say.textContent = error.message;
    }
    this.render();
    return this.tried;
  }

  getState() {
    return {
      calculation: this.sheet.value,
      error: this.error,
      verdict: this.result?.verdict ?? null,
      counts: this.result?.counts ?? null,
      fixes: this.result?.fixes ?? [],
      numbers: this.result?.rows.map(({name, shown, formula, status, reaches}) => ({name, shown, formula, status, reaches})) ?? [],
      examples: EXAMPLES.map(({title, note}) => ({title, note})),
    };
  }

  refresh() {
    this.tried = null;
    this.error = null;
    this.result = null;
    try {
      this.result = check(this.sheet.value);
    } catch (error) {
      if (!(error instanceof SheetError)) {
        throw error;
      }
      this.error = error.message;
    }
    const select = document.querySelector("#whatif-name");
    const chosen = select.value;
    select.replaceChildren(...(this.result?.rows ?? []).filter((r) => r.status === "given")
      .map((r) => el("option", {value: r.name, textContent: `${r.name} (now ${r.shown})`})));
    if ([...select.options].some((o) => o.value === chosen)) {
      select.value = chosen;
    }
    document.querySelector("#whatif-error").textContent = "";
    this.render();
  }

  render() {
    const {result, tried} = this;
    const verdict = document.querySelector("#verdict");
    verdict.className = this.error ? "is-error" : result.ok ? "is-ok" : "is-wrong";
    verdict.textContent = this.error
      || (tried ? tried.changes.length
        ? `If ${tried.name} becomes ${tried.changes[0].to}, ${tried.changes.length - 1} other ${tried.changes.length === 2 ? "number changes" : "numbers change"}. ${tried.unchanged} stay the same.`
        : `${tried.name} already has that value.`
        : result.verdict);
    // A long sheet hides the mistake far down the table, so name it here too.
    const fixes = tried ? [] : result?.fixes ?? [];
    const first = fixes.find((f) => f.why === "wrong");
    const last = fixes.at(-1);
    const where = document.querySelector("#where");
    where.hidden = !first;
    where.textContent = first ? `${first.name} shows ${first.from} and should be ${first.to}.${last !== first
      ? ` ${last.name} goes from ${last.from} to ${last.to}.` : ""}` : "";
    document.querySelector("#correct").hidden = !result?.fixes.length;
    document.querySelector("#undo").hidden = this.previous === null;
    document.querySelector("#whatif button[type=submit]").disabled = !result?.ok;
    document.querySelector("#whatif-hint").hidden = Boolean(result?.ok);
    document.querySelector("#whatif-clear").hidden = !tried;
    const moved = new Map((tried?.changes ?? []).map((c) => [c.name, c.to]));
    const body = document.querySelector("#rows");
    body.replaceChildren(...(result?.rows ?? []).map((row) => {
      const to = moved.get(row.name) ?? (tried ? null : row.expected);
      const state = tried ? (moved.has(row.name) ? "moves" : "still") : row.status;
      const value = el("td", {className: "num"});
      if (to && row.shown) {
        value.append(el("s", {textContent: row.shown}), " ", el("b", {textContent: to}));
      } else {
        value.append(to || row.shown || "–");
      }
      const line = el("tr", {className: state},
        el("th", {scope: "row"}, row.name, ...(row.formula ? [el("small", {textContent: row.formula})] : [])),
        value,
        el("td", {className: "state", textContent: tried ? (moved.has(row.name) ? "Changes" : "Stays") : STATUS[row.status]}));
      return line;
    }));
    document.querySelector("#result-table").hidden = !result;
    const map = document.querySelector("#map");
    map.replaceChildren();
    document.querySelector("#map-section").hidden = !result;
    if (result) {
      drawMap(map, result.rows, tried ? moved : null);
    }
  }
}

export class App {
  static page = null;
}

if (typeof document !== "undefined") {
  App.page = new Page();
  App.page.start();
}
