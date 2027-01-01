// Licensed under the Apache License, Version 2.0. See LICENSE.
// Starts the assistant inside the page. The page works without it.
const GREETING = "Paste a quote, budget or worked answer and I will check its sums. Or ask about the one on this page.";

function needsKey(engine) {
  return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
}

async function start() {
  const status = document.querySelector("#assistant-status");
  const base = new URL("./", import.meta.url).href;
  try {
    // OpenRouter's free router picks a free model that is up. One fixed free model is often busy.
    const {OpenRouterConnect} = await import("./runtime/openrouter-connect.js");
    OpenRouterConnect.MODEL = "openrouter/free";
    const {boot} = await import("./runtime/index.js");
    const {engine} = await boot("#agent-app", {
      originUrl: base,
      sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href,
    });
    if (needsKey(engine)) {
      status.textContent = "To use the assistant, add your own AI provider key under AI model settings. Checking the sheet above needs no key.";
    } else {
      status.textContent = "Ready. It can read and change the sheet above.";
      const first = document.querySelector("#ns-msgs .ns-msg.bot");
      if (first) {
        first.textContent = GREETING;
      }
    }
  } catch (error) {
    status.textContent = "The assistant could not load. Checking the sheet above still works.";
    console.error("Assistant startup failed", error);
  }
}

await start();
