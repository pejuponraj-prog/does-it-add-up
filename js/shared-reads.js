// Licensed under the Apache License, Version 2.0. See LICENSE.
// The two checks that this page and every other agent site can ask for. They use only
// what the caller sends, so they need no page and keep nothing.
import {SheetError, change, check, notInSource} from "./trace.js";

const CALCULATION = {
  type: "string",
  maxLength: 20000,
  description: "The calculation, one number per line. A given number: 'Guests = 120'. A result: 'Chair hire = Guests * 2.75 -> 303.00', where the number after -> is the one the quote or answer shows. Leave out '-> ...' to have it worked out. Allowed: + - * / ^ ( ), sum, average, min, max, round, sqrt, 20%, currency signs, # comments.",
};

/** Give the reason when the calculation cannot be read, instead of throwing. */
function reasoned(run) {
  return (args) => {
    try {
      return run(args);
    } catch (error) {
      if (error instanceof SheetError) {
        return {ok: false, reason: error.message};
      }
      throw error;
    }
  };
}

export const CHECK = {
  name: "check_calculation",
  description: "Work out every line of a calculation again. Returns whether it adds up, each wrong number, what it should be, and every other number that must change with it, in the order to correct them. Call it before you repeat a total, quote or estimate that you or another agent worked out. Changes nothing.",
  effect: "read",
  inputSchema: {
    type: "object",
    properties: {
      calculation: CALCULATION,
      source: {
        type: "string",
        maxLength: 40000,
        description: "The text the numbers were copied from, word for word. Give it whenever there is one: the result then lists each number that is not in that text.",
      },
    },
    required: ["calculation"],
    additionalProperties: false,
  },
  execute: reasoned(({calculation, source}) => {
    const {ok, verdict, counts, fixes, rows} = check(calculation);
    return {
      ok: true,
      adds_up: ok,
      verdict,
      counts,
      corrections: fixes,
      worked_out: rows.filter((r) => r.status === "worked").map((r) => ({name: r.name, value: r.expected})),
      ...(source ? {numbers_not_in_source: notInSource(calculation, source)} : {}),
      cannot_tell: "Whether the given numbers are true, or whether each formula is the right one to use.",
    };
  }),
};

export const TRACE = {
  name: "trace_change",
  description: "Change one number in a calculation that adds up. Returns every number that changes with it, with old and new values, and how many stay the same. Use it for a question such as 'what if 30 people come?'. Changes nothing.",
  effect: "read",
  inputSchema: {
    type: "object",
    properties: {
      calculation: CALCULATION,
      name: {type: "string", description: "The number to change, by its name in the calculation."},
      value: {type: "string", description: "Its new value, such as '30', '£9.50' or '15%'."},
    },
    required: ["calculation", "name", "value"],
    additionalProperties: false,
  },
  execute: reasoned(({calculation, name, value}) => change(calculation, name, value)),
};
