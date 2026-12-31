// Licensed under the Apache License, Version 2.0. See LICENSE.
// A small element any site can use to show that the sums in a quote or answer add up:
//
//   <script type="module" src="https://YOUR-COPY/js/adds-up-badge.js"></script>
//   <adds-up>
//     Beds = 3
//     Cost = Beds * 40 -> 120
//   </adds-up>
//
// It works out everything in the visitor's browser and sends nothing anywhere.
import {SheetError, check} from "./trace.js";

class AddsUp extends HTMLElement {
  connectedCallback() {
    // The element's text may not be there yet while the page is still loading.
    queueMicrotask(() => this.show());
  }

  show() {
    let text;
    let ok = false;
    try {
      const result = check(this.textContent);
      ({ok} = result);
      text = result.verdict;
    } catch (error) {
      if (!(error instanceof SheetError)) {
        throw error;
      }
      text = `Not checked. ${error.message}`;
    }
    const root = this.shadowRoot ?? this.attachShadow({mode: "open"});
    const style = document.createElement("style");
    style.textContent = `:host{display:block;border:1px solid ${ok ? "#2f7d4f" : "#c0261c"};border-radius:4px;padding:10px 14px;font:15px/1.45 system-ui,sans-serif}
      strong{color:${ok ? "#1f6b3f" : "#b3231a"}}pre{white-space:pre-wrap;margin:8px 0 0;font:13px/1.5 ui-monospace,monospace}`;
    const line = document.createElement("strong");
    line.textContent = text;
    const more = document.createElement("details");
    const label = document.createElement("summary");
    label.textContent = "Show the sums";
    const sums = document.createElement("pre");
    sums.textContent = this.textContent.trim().replace(/^[ \t]+/gm, "");
    more.append(label, sums);
    root.replaceChildren(style, line, more);
  }
}

if (!customElements.get("adds-up")) {
  customElements.define("adds-up", AddsUp);
}
