# Does It Add Up

Agents pass each other quotes, budgets and estimates, and their sums are
sometimes wrong. Does It Add Up works out every sum again before anyone relies
on it, and shows every number that one mistake reaches.

It is an open agentic website, made for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). People
use the page. Other sites' agents call the same checks.

## What it does

Write a calculation with one number per line. After `->` goes the number that
the quote or answer shows:

    Guests = 120
    Chair hire = Guests * 2.75 -> 303.00

The page marks each result that does not follow from its formula, gives the
right value, and follows it to every number that must change too. **Correct the
sheet** types the corrections in. When everything adds up, change a given number
to see what moves with it and what stays.

The **Building contract** example (`?example=contract`) follows 49 numbers from the
drawings of a made-up warehouse extension, through volumes and prices, to three
monthly payments with 5% kept back and VAT. Two digits are swapped in one volume of
concrete. That one slip overpays the builder by £1,867.32. The checker shows that
payments 2 and 3 must change, and that payment 1 stands.

You can also paste ordinary text to the assistant. It turns the text into lines
and calls the checker. It never does a sum itself, and the checker lists any
number that is not in the text you pasted, so a misread number shows.

## What it cannot tell

Whether the given numbers are true, whether a price is fair, or whether a
formula is the right one to use.

## How it finds what a mistake reaches

The numbers form a directed graph, with an arc from u to v when v is worked out
from u. The numbers that can be reached from a set A form its closure. This is a
closure operator, so it defines a topology on the numbers of the calculation.
When the numbers in A change, only the numbers in the closure of A can change.
The checker works those out again, inputs first, and leaves the rest alone.

A result that differs only because earlier numbers were rounded is not called a
mistake.

## Use it from your site

Replace `SITE` with the address where a copy is hosted.

- **Your agents.** Add `SITE/does_it_add_up` to an agent's `tools` and the site's
  origin to `allowed_peers`. Your agents get two reads: `check_calculation` and
  `trace_change`. They use only what the caller sends.
- **Your page.** Show that a price adds up:

      <script type="module" src="SITE/js/adds-up-badge.js"></script>
      <adds-up>
        Beds = 3
        Cost = Beds * 40 -> 120
      </adds-up>

- **Your code.** `import {check} from "SITE/js/trace.js"`. It is one file with no
  dependencies.

## The site it can ask

When a visitor asks who is behind a bill, the assistant can ask
[Counterparty Check](https://foxapis.com/agentic/), another team's site, what is on
public record under a company's name, mostly in the United States. The network is
`https://foxapis.com/agentic/counterparty_check`. A card shows the question first, and
nothing goes there before the visitor allows it. **Always allow** skips the card for that
host until the page is reloaded. The assistant is told to send the company's name only.
Its agents run in the visitor's browser on the visitor's key, and its free checks count
against the visitor's own browser.

## Run it

You need Node.js 22 or newer, npm, git and tar.

    sh build.sh
    npx http-server --cors -p 8080

`build.sh` copies in the browser runtime from
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web)
at a fixed revision, and the fonts, and writes the published agent files. Open
http://127.0.0.1:8080. Checking a sheet needs no key. The assistant uses your own
AI provider key, which you add under AI model settings. Your messages and the
sheet go to that provider.

Tests:

    node --test "tests/*.test.mjs"

## Files

| Path | What it holds |
| --- | --- |
| `js/trace.js` | The checker: reading, closure, corrections, changes |
| `js/shared-reads.js` | The two checks that agents call |
| `js/app.js`, `js/map.js` | The page and its map |
| `js/adds-up-badge.js` | The `<adds-up>` element |
| `does_it_add_up.hocon` | The agent network: `sum_checker` and `sum_reader` |
| `site-actions.js`, `bridge/bridge-actions.js` | What agents may call, on this page and from other sites |
| `agent-manifest.json`, `links.json` | The public agent files |

## Licence

Apache License 2.0. The runtime is Apache License 2.0, by Cognizant. IBM Plex is
under the SIL Open Font License.
