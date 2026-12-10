# Proxfall

A searchable, filterable view of the cards LiberProxies can print, cross-referenced with Scryfall and, if you want, with your own collection.

Everything runs in your browser. Nothing you load leaves your device.

**[Open it →](https://nikoonk.github.io/proxfall/)**

Works offline once loaded. On a phone or desktop, your browser will offer to install it as an app.

On an iPhone or iPad the home-screen app keeps its own storage. Open it once from the icon while you're online, then load your collection in there too. After that it works offline.

---

## What the data actually is

Please read this bit. It changes how you should interpret the results.

The card list is LiberProxies' own quality list, the file they publish at [liberproxies.com/qualities.txt](https://liberproxies.com/qualities.txt). It has one row per printing they offer at Retina Remaster, Remastered, New Set or Reprint quality.

Their ordering flow sorts every card into one of **five** qualities: Retina Remaster, Remastered, New Set, Reprint and Upscaled, and shows each card the best one that applies. Upscaled, the lowest, is not on the list.

Each printing here carries the quality it had when the list was last read, and the app shows how old that reading is. Quality belongs to a printing, not a card: the same card can be Retina in one set and Reprint in another.

So a card missing from this index is **not** a card you cannot have printed. It means that card wasn't on the list the day it was read, or only at Upscaled. For a current, authoritative answer, use **[their own quality check](https://liberproxies.com/qualitycheck)**. It takes a Moxfield deck link and answers card by card.

Card names, text, mana costs, printings, artists and prices come from Scryfall. Prices are a snapshot, not today's market.

## What it does

**Search and filter** every printing on the list. Colour and colour identity with at-least / exactly / at-most modes, mana value, type line, rarity, set, price, Commander legality, Reserved List, Game Changer, full art, promo, digital, language, artist, year, quality tier. Filters stack.

**Quality tiers.** Every printing carries the vendor's quality as a coloured mark. The Quality filter finds cards with a printing at any tier you tick, and a card's printings are grouped by tier, cheapest first.

**Your collection.** Load a CSV export and every row shows what you own and where. Then filter by owned, not owned, in a deck, or by a specific deck.

**Deck Check.** Paste a decklist (Moxfield, Archidekt or plain names) and see which cards are on the list and at what quality, which aren't, and which you already own. Or sweep every deck at once.

**Order basket.** Prices an order against LiberProxies' published volume tiers and shipping bands, including the point where an envelope becomes a parcel. It will tell you when ordering *more* cards costs *less*, and flags cards where buying the real one beats proxying it. It can also hold their pre-made decks, which count toward the order size.

**Pod order.** Several people, one order. Everyone exports their basket as text, the organiser pastes the lot into one panel, and gets a single list for the vendor and a split of who pays what, by Shapley value or per card.

**Keyboard.** Click a column heading to sort by it, again to reverse. `/` jumps to the search box and the down arrow steps from there into the results, where the arrows move, `Enter` opens a card, `B` baskets it and `W` stars it. Press `?` for the full list.

## Loading your collection

Hit **Collection ⟳** and drop in a CSV. It reads exports from ManaBox, Moxfield, Archidekt, Deckbox and most other trackers by matching column names rather than assuming a format.

Only a **card name** column is required. It shows you which columns it matched and lets you correct any of them, so an export it has never seen still works. Two optional extras:

- a **grouping** column (binder, folder, tags, deck) switches on the per-deck filters and Deck Check
- **set code** and **collector number** let it match the exact printing you own

Your file stays in your browser's local storage. It is never uploaded.

## The code

Plain HTML, CSS and JavaScript. No framework, no bundler, no dependencies, and no build step you need to run in order to read it.

```
index.html              the deployed app, with the card data embedded
manifest.webmanifest    makes it installable
sw.js                   offline caching
icons/                  app icons
LICENSE                 the MIT licence for the code
src/app.html            the source, before the data is injected
src/sw_template.js      the service worker before its version is stamped in
src/make_icons.py       draws the icons
```

`index.html` is `src/app.html` with its three placeholders filled in (a version string, the edition, and a gzipped, base64-encoded blob holding every card) and a small document wrapper around it. That blob is why the file is several megabytes and why opening `index.html` in an editor is miserable. **Read `src/app.html` instead.** It is the same code without the payload wedged into the middle of it.

The app unpacks that blob on load using `DecompressionStream`, then renders from memory. There is no server, no API and no analytics. The only network requests it ever makes are for card images (Scryfall's CDN) and the webfonts (Google Fonts).

## How it was made

Proxfall was built with Claude. I decided what it should do and checked the numbers. Claude wrote the code and its tests, over a long run of sessions. This repo starts from a single commit, so the history won't show any of that, and I would rather tell you here.

## Hosting your own copy

Static files, so any static host works. Push this repo to GitHub Pages, Netlify, Cloudflare Pages or your own web server.

It has to be served over **HTTPS** (or `localhost`) for offline mode and the install prompt to engage. That is a browser rule, not a choice this app makes. No build step, no server code, no database.

For GitHub Pages specifically: Settings, then Pages, then deploy from `main` and the root folder.

If you would rather not host anything, save `index.html` on its own and open it directly. It works from disk with everything intact except the offline caching and the install prompt, both of which browsers only grant to real origins.

## Building the data

The two data inputs are not in this repo, because they are not mine to redistribute:

1. LiberProxies' quality list, the live `qualities.txt`.
2. A Scryfall bulk data file (`default_cards`), from
   [scryfall.com/docs/api/bulk-data](https://scryfall.com/docs/api/bulk-data).

The scripts that build the catalogue are not in this repo either. One joins the two inputs on set code plus collector number and packs the result into the gzipped, base64 blob in `index.html`. Most of its complexity is in coping with the vendor list spelling those two keys in inconsistent ways. About every fortnight, a retier step reads the vendor's live `qualities.txt` and applies the new tiers, and an add step brings in printings the list has that the catalogue lacks. The same scripts also handle my own collection, which is why I have not published them.

You can check the data without them. The blob sits in the `payload` script tag of `index.html`: decode the base64, gunzip it, and you have the JSON the app reads. The tests are not here either, since they live in a private repo that also holds my own collection.

## Licence, and a caveat about the data

The **code** is MIT. See [LICENSE](LICENSE), or [mit-license.org](https://mit-license.org/) for the plain-language version.

The **data is not mine to license**, and the MIT text covers the code only. Card data is Scryfall's under their terms, the quality list is LiberProxies', and Magic itself belongs to Wizards of the Coast. The built `index.html` has all three embedded in it. Reuse the code freely, but go to the sources for the data.

## Contributing

Issues are welcome. So are pull requests, with one caveat: this repo is generated from a private source, so I will port a good patch across by hand rather than merge it as it stands, and credit you in the commit message. The code is written plainly rather than cleverly (ES5-ish, no tooling), because it has to stay readable as a single file, and because a bundler for one HTML page is a tax with no benefit.

## Credits

Card data from [Scryfall](https://scryfall.com), used under their terms. Not affiliated with, endorsed or sponsored by Scryfall.

Not affiliated with or endorsed by LiberProxies. This is an unofficial fan-made tool built on a list they published publicly. Pricing, tiers and availability are theirs to change, so always confirm on their site before ordering.

Proxfall is unofficial Fan Content permitted under the Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
