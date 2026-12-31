// Licensed under the Apache License, Version 2.0. See LICENSE.
// Fills in the page's own address, so the snippets work wherever a copy is hosted.
const base = new URL("../", import.meta.url).href;
document.querySelector("#network-url").textContent = `${base}does_it_add_up`;
document.querySelector("#badge-code").textContent = `<script type="module" src="${base}js/adds-up-badge.js"></script>
<adds-up>
  Beds = 3
  Cost = Beds * 40 -> 120
</adds-up>`;
document.querySelector("#import-code").textContent = `import {check} from "${base}js/trace.js";
check("Beds = 3\\nCost = Beds * 40 -> 130").verdict;`;
