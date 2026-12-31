// Licensed under the Apache License, Version 2.0. See LICENSE.
// What other agent sites get when they call this network: the two checks. They use only
// what the caller sends, so every site may use them.
import {CHECK, TRACE} from "../js/shared-reads.js";

export function registerActions(actions) {
  for (const action of [CHECK, TRACE]) {
    actions.register({...action, availability: "bridge", callerOrigins: ["*"]});
  }
}
