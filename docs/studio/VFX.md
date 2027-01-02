# VFX Standards

Source: `ART-STYLE.md` "Light, fruits and Haki" (grid, sizes, tones, edges, rhythm, glow, limits) and `strike.js` (ordinary hits: cuts, thrusts, balls, sparks, dust, smoke).

Essentials
- Big pixels, 8 or 16 fixed directions, no free rotation or scaling.
- Solid pixels; something fading gets smaller, thinner or holed, **not** see-through.
- Rhythm: gather 2-4 drawings, blow 1-2, end 3-5; 60-100 ms each.
- One leading colour per fruit. **Red on the ground is for warnings**; warnings keep shape, size and time and stay the brightest thing around.
- Budget per ability: 40 `drawImage`, 60 loose 2×2 particles, nothing painted from scratch on the impact frame. Every effect ends by itself.
- Drawing never changes game state or what goes online; friends must see it from what arrives.

Exception: the Admiral's light (`kizaru-fx.js`) is thin light with a soft veil, no dark edge.
UNDECIDED: blood (Q3), environmental weather.
