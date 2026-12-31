// Licensed under the Apache License, Version 2.0. See LICENSE.
// What the assistant on this page can do. Each action calls the code the buttons use.
import {App} from "./js/app.js";
import {CHECK, TRACE} from "./js/shared-reads.js";

export function registerActions(actions) {
  actions.register({
    name: "get_sheet",
    description: "Read the calculation on the page, its result, each number's name, and the examples. Call it before you answer about 'this', 'my sheet' or 'the page', and again in each turn that needs it: the visitor can edit it.",
    effect: "read",
    inputSchema: {type: "object", properties: {}, additionalProperties: false},
    execute: () => App.page.getState(),
  });
  actions.register(CHECK);
  actions.register(TRACE);
  actions.register({
    name: "put_sheet",
    description: "Put a calculation on the page in place of the one there, so the visitor sees the result table and the map. The visitor can press Undo. Call it after website_check_calculation accepts the same calculation, when the visitor pasted something to check or asked for a change on the page.",
    effect: "write",
    inputSchema: {
      type: "object",
      properties: {calculation: CHECK.inputSchema.properties.calculation},
      required: ["calculation"],
      additionalProperties: false,
    },
    execute: ({calculation}) => App.page.put(calculation),
  });
}
