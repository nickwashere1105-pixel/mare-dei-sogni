// the game has no weapons for now: the tests that hold one add this stand-in to the page, to keep checking that fruits work with a weapon in hand
'use strict';
module.exports = (page) => page.evaluate(() => window.ITEMS.add([['cutlass', 100], ['katana', 95], ['pistol', 110], ['greatsword', 138], ['spear', 98]].map(([id, dmg]) => ({ id, name: 'Test ' + id, cat: 'weapon', base: id, kind: id, cls: 'Test', dmg, speed: 'Medium', stam: 18, weight: 3, scale: { dex: 'C' }, rarity: 'common', desc: 'Only for tests.', upgrade: 0 }))));
