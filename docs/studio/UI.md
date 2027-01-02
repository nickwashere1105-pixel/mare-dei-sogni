# UI Design Guidelines

Source: `ART-STYLE.md` "Menus and HUD" and "Big figures"; code in `ui.css` (loaded last), `screens.js`, `*-ui.js`.

- Night theme (N): near black, thin pale lines, four small white squares on the chosen thing, headings Righteous, text Poppins, titles Damion, white key caps.
- HUD (N): map upper left, quest under it, life lower left, weapon / quick item / moves lower right.
- Inventory, Equipment, Map, Journal are one book (Tab / View turns the page).
- Text wraps, never cut with dots; no sideways scrolling. Colours on menus go through `ITEMS.ink`.
- Rarity, health, stamina, warnings keep their colours. Green = go, gold = are you sure.
- Every screen works with keyboard + mouse **and** controller; all keys come from `input.js` (rebindable).
- Update the DOM only when a value changes (`write()` in `game.js`).
- `node tools/test_menus.js` after menu changes.

UNDECIDED: touch/mobile layout, localisation (Q4), accessibility options (text size, colour-blind warnings).
