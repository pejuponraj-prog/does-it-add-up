// Licensed under the Apache License, Version 2.0. See LICENSE.
// Draws which number is worked out from which. Points at a number to see its closure.
const NS = "http://www.w3.org/2000/svg";
const BOX = {w: 156, h: 46, gapX: 46, gapY: 14};
const LANE = 10; // height kept free where an arc passes a column

function svg(tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function short(text, n) {
  return text.length > n ? `${text.slice(0, n - 1)}…` : text;
}

export function drawMap(holder, rows, moved) {
  if (rows.length > 60) {
    holder.append(Object.assign(document.createElement("p"), {textContent: "The map is shown for up to 60 numbers. The table above has them all."}));
    return;
  }
  const byName = new Map(rows.map((r) => [r.name, r]));
  const layer = new Map();
  const depth = (row, path = new Set()) => {
    if (layer.has(row.name)) {
      return layer.get(row.name);
    }
    if (path.has(row.name)) {
      return 0;
    }
    path.add(row.name);
    const d = row.uses.length ? 1 + Math.max(...row.uses.map((u) => depth(byName.get(u), path))) : 0;
    path.delete(row.name);
    layer.set(row.name, d);
    return d;
  };
  rows.forEach((r) => depth(r));
  // A starting number sits just before the first result that uses it.
  for (const r of rows) {
    if (!r.uses.length) {
      const users = rows.filter((x) => x.uses.includes(r.name)).map((x) => layer.get(x.name));
      layer.set(r.name, users.length ? Math.max(0, Math.min(...users) - 1) : 0);
    }
  }
  // An arc that passes a column gets its own lane there, so no box hides it.
  const columns = [];
  const lanes = new Map();
  for (const r of rows) {
    (columns[layer.get(r.name)] ??= []).push({row: r, h: BOX.h, from: r.uses});
  }
  for (const r of rows) {
    for (const u of new Set(r.uses)) {
      const via = [];
      let from = [u];
      for (let i = layer.get(u) + 1; i < layer.get(r.name); i++) {
        const lane = {h: LANE, from};
        (columns[i] ??= []).push(lane);
        via.push(lane);
        from = [lane];
      }
      lanes.set(`${u}\n${r.name}`, via);
    }
  }
  const spot = new Map();
  const size = (column) => column.reduce((sum, c) => sum + c.h + BOX.gapY, -BOX.gapY);
  const height = Math.max(...columns.map(size)) + 8;
  const middle = (c) => typeof c === "string" ? spot.get(c).y + BOX.h / 2 : c.y + c.h / 2;
  columns.forEach((column, i) => {
    // Put each number near the ones it is worked out from.
    const pull = new Map(column.map((c, n) => [c, c.from.length && i
      ? c.from.filter((f) => typeof f !== "string" || spot.has(f)).reduce((sum, f, _, all) => sum + middle(f) / all.length, 0)
      : n * (BOX.h + BOX.gapY)]));
    column.sort((c, d) => pull.get(c) - pull.get(d));
    let y = (height - size(column)) / 2;
    for (const c of column) {
      Object.assign(c, {x: 4 + i * (BOX.w + BOX.gapX), y});
      if (c.row) {
        spot.set(c.row.name, c);
      }
      y += c.h + BOX.gapY;
    }
  });
  const width = columns.length * (BOX.w + BOX.gapX) - BOX.gapX + 8;
  const root = svg("svg", {viewBox: `0 0 ${width} ${height}`, width, height, role: "img",
    "aria-label": "A map of which number is worked out from which. The table above says the same in words."});
  const arcs = svg("g", {class: "arcs"});
  const boxes = svg("g", {class: "boxes"});
  const state = (r) => moved ? (moved.has(r.name) ? "moves" : "still") : r.status;
  const hot = (r) => ["wrong", "follows", "moves"].includes(state(r));
  const drawn = [];
  for (const r of rows) {
    for (const u of new Set(r.uses)) {
      const points = [spot.get(u), ...(lanes.get(`${u}\n${r.name}`) ?? []), spot.get(r.name)];
      let d = "";
      points.forEach((q, n) => {
        const yq = q.y + q.h / 2;
        if (n) {
          const x0 = points[n - 1].x + BOX.w;
          const y0 = points[n - 1].y + points[n - 1].h / 2;
          const mid = Math.max(18, (q.x - x0) / 2);
          d += `C${x0 + mid} ${y0} ${q.x - mid} ${yq} ${q.x} ${yq}`;
        }
        d += n === 0 ? `M${q.x + BOX.w} ${yq}` : n < points.length - 1 ? `H${q.x + BOX.w}` : "";
      });
      const path = svg("path", {d, class: hot(byName.get(u)) && hot(r) ? "hot" : ""});
      arcs.append(path);
      drawn.push({from: u, to: r.name, path});
    }
  }
  const groups = new Map();
  for (const r of rows) {
    const {x, y} = spot.get(r.name);
    const value = moved ? moved.get(r.name) ?? r.shown ?? r.expected : r.expected ?? r.shown;
    const box = svg("g", {class: state(r), transform: `translate(${x} ${y})`},
      svg("title", {}, `${r.name}: ${value ?? ""}. ${r.reaches ? `${r.reaches} numbers depend on it.` : "Nothing depends on it."}`),
      svg("rect", {width: BOX.w, height: BOX.h, rx: 3}),
      svg("text", {x: 10, y: 19, class: "name"}, short(r.name, 21)),
      svg("text", {x: 10, y: 37, class: "value"}, short(value ?? "–", 18)));
    box.addEventListener("pointerenter", () => light(r.name));
    box.addEventListener("pointerleave", () => light(null));
    groups.set(r.name, box);
    boxes.append(box);
  }
  function light(name) {
    root.classList.toggle("pointing", name !== null);
    const reach = new Set(name ? [name] : []);
    for (const n of reach) {
      drawn.filter((d) => d.from === n).forEach((d) => reach.add(d.to));
    }
    groups.forEach((g, n) => g.classList.toggle("lit", reach.has(n)));
    drawn.forEach((d) => d.path.classList.toggle("lit", reach.has(d.from) && reach.has(d.to)));
  }
  root.append(arcs, boxes);
  holder.append(root);
}
