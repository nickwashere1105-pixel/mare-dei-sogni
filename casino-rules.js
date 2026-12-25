// Mare dei Sogni: the casino of the dome (grove 33). Here are only the rules: what each table takes, what it draws, what it gives back. No pictures, no purse.
// Every `back` is what returns to your hand for one Berry of stake, stake included: 2 = you get your Berry and one more, 0 = it is gone. tools/check_casino.js counts all of them
'use strict';
window.CASINO = (() => {
  const { floor, round } = Math, LOW = [10, 50, 100, 250, 500], HIGH = [500, 1000, 2500, 5000];
  // the tables of the hall. chips = what you may put down at once
  const TABLES = {
    slots: { game: 'slots', name: 'Bubble Reels', chips: LOW }, roulette: { game: 'roulette', name: 'Roulette', chips: LOW }, blackjack: { game: 'blackjack', name: 'Blackjack', chips: LOW }, dice: { game: 'dice', name: 'Cup and Dice', chips: LOW },
    'roulette-high': { game: 'roulette', name: 'Roulette, high table', chips: HIGH }, 'blackjack-high': { game: 'blackjack', name: 'Blackjack, high table', chips: HIGH },
  };

  // ================= the reels =================
  // w = how often it is on a reel · three / two = back for three or exactly two of them on the middle line
  const REEL = [{ id: 'bubble', w: 2, three: 200, two: 5 }, { id: 'star', w: 3, three: 60, two: 2 }, { id: 'shell', w: 4, three: 25, two: 0 }, { id: 'fish', w: 6, three: 14, two: 0 }, { id: 'anchor', w: 7, three: 9, two: 0 }, { id: 'coin', w: 8, three: 6, two: 2 }], WEIGHT = REEL.reduce((n, q) => n + q.w, 0);
  const one = (r = Math.random()) => { let k = floor(r * WEIGHT); for (let i = 0; i < REEL.length; i++) { k -= REEL[i].w; if (k < 0) return i; } return REEL.length - 1; };
  const reels = (rnd = Math.random) => [one(rnd()), one(rnd()), one(rnd())];
  const reelBack = ([a, b, c]) => (a === b && b === c ? REEL[a].three : a === b || a === c ? REEL[a].two : b === c ? REEL[b].two : 0);

  // ================= roulette =================
  const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]), WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  // bets have a name: n0 … n36 one number · d1 d2 d3 a dozen · low high odd even red black
  const holds = (bet, n) => { if (bet[0] === 'n') return +bet.slice(1) === n; if (!n) return false; switch (bet) { case 'd1': return n < 13; case 'd2': return n > 12 && n < 25; case 'd3': return n > 24; case 'low': return n < 19; case 'high': return n > 18; case 'odd': return n % 2 === 1; case 'even': return n % 2 === 0; case 'red': return RED.has(n); case 'black': return !RED.has(n); } return false; };
  const wheelBack = (bet) => (bet[0] === 'n' ? 36 : bet[0] === 'd' ? 3 : 2), BETS = [...Array(37).keys()].map((n) => 'n' + n).concat(['d1', 'd2', 'd3', 'low', 'even', 'red', 'black', 'odd', 'high']);
  const spin = (rnd = Math.random) => floor(rnd() * 37), table = (bets, n) => Object.entries(bets).reduce((s, [b, v]) => s + (holds(b, n) ? v * wheelBack(b) : 0), 0);

  // ================= two dice in a cup =================
  const DICE = { under: { name: 'Under 7', back: 2.3, on: (s) => s < 7 }, odd: { name: 'Odd', back: 1.9, on: (s) => s % 2 === 1 }, seven: { name: 'Seven', back: 5.7, on: (s) => s === 7 }, even: { name: 'Even', back: 1.9, on: (s) => s % 2 === 0 }, over: { name: 'Over 7', back: 2.3, on: (s) => s > 7 } };
  const cast = (rnd = Math.random) => [1 + floor(rnd() * 6), 1 + floor(rnd() * 6)], diceBack = (bet, [a, b]) => (DICE[bet].on(a + b) ? DICE[bet].back : 0);

  // ================= blackjack =================
  // a card = { r: 1 … 13, s: 0 … 3 }. Four decks, mixed again when a quarter is left. The dealer stops at 17; a blackjack brings 2.5 back; you can double on your first two cards
  const deck = (rnd = Math.random) => { const L = []; for (let d = 0; d < 4; d++) for (let s = 0; s < 4; s++) for (let r = 1; r < 14; r++) L.push({ r, s }); for (let i = L.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const worth = (L) => { let t = 0, a = 0; for (const c of L) { t += Math.min(10, c.r); if (c.r === 1) a++; } const soft = a > 0 && t + 10 <= 21; return { t: soft ? t + 10 : t, soft }; }, natural = (L) => L.length === 2 && worth(L).t === 21;
  function deal(shoe) { const h = { shoe, p: [shoe.pop()], d: [shoe.pop()], on: true, double: false, back: null, why: '' }; h.p.push(shoe.pop()); h.d.push(shoe.pop()); if (natural(h.p) || natural(h.d)) end(h); return h; }
  function end(h) { h.on = false; const p = worth(h.p).t, d = () => worth(h.d).t; if (p > 21) { h.back = 0; h.why = 'Over 21'; return h; } if (natural(h.p) || natural(h.d)) { h.back = natural(h.p) ? (natural(h.d) ? 1 : 2.5) : 0; h.why = h.back === 1 ? 'Two blackjacks' : h.back ? 'Blackjack!' : 'The dealer has a blackjack'; return h; } while (d() < 17) h.d.push(h.shoe.pop()); h.back = d() > 21 || p > d() ? 2 : p === d() ? 1 : 0; h.why = d() > 21 ? 'The dealer is over 21' : `${p} against ${d()}`; return h; }
  function hit(h) { if (!h.on) return h; h.p.push(h.shoe.pop()); const t = worth(h.p).t; if (t >= 21) end(h); return h; }
  const stand = (h) => (h.on ? end(h) : h); function twice(h) { if (!h.on || h.p.length !== 2) return h; h.double = true; h.p.push(h.shoe.pop()); return end(h); }

  const pays = (stake, back) => round(stake * back); // always whole Berry
  return { TABLES, LOW, HIGH, REEL, WEIGHT, reels, one, reelBack, RED, WHEEL, BETS, holds, wheelBack, spin, table, DICE, cast, diceBack, deck, worth, natural, deal, hit, stand, twice, pays };
})();
