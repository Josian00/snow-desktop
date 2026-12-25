// SPDX-License-Identifier: GPL-2.0-or-later
// Stars, the collection, wishes and achievements: everything there is to work
// towards. It is shared by all monitors and saved with the scene.
import {describe, KINDS, RARITIES} from './wardrobe.js';

// ---- Things you may want to tweak ----
const FIRST_WISH = [60, 120];       // seconds until somebody wishes for something
const WISH_PAUSE = [180, 360];      // seconds between a granted wish and the next
const WISH_STARS = 12;
const PAGE_STARS = 50;              // for a full page of the book
// Stars for things that happen in the scene
const FEAST = {rare: 5, epic: 12};  // extra stars for feeding the cat something better
const STARS = {
    santa: 2, robbed: 3, naughty: 5, deer: 1, rudolph: 3,
    fed: 3, overboard: 2, long: 2, visitor: 5, ball: 1, animal: 2, skier: 2,
};
// Buildings have three levels: what each costs, compared to the first, and how
// much more it earns.
export const LEVELS = {price: [1, 3, 10], income: [1, 2, 4]};
// What the village earns by itself: [the building, at least, at most]
const INCOME = {
    skater: ['rink', 1, 1], train: ['train', 3, 8], longship: ['longship', 2, 5], dragon: ['castle', 5, 10],
    ride: ['cable', 3, 5],
};
const TREASURE = {chance: 0.08, stars: 25};     // sometimes the Viking ship finds one
const BLESSING = [0.1, 0.2, 0.35];              // the church adds this share to everything that's earned
// Seconds for a star from the lighthouse, how long it goes on while nobody is there, and after how long that's worth a banner
const LAMP = {every: 60, hours: 3, welcome: 900};
// Santa's pauses go by this much faster with fireworks. With the time he flies, that makes 10, 20 or 30% more visits.
const EAGER = [1.12, 1.23, 1.35];
const FALLING = [10, 30];                       // stars for a shooting star
const MAIL = {common: 2, rare: 5, epic: 12, legendary: 40};     // what the mail ship pays for the angler's catch
const BELL_REST = 60;                    // minutes until Santa can be called again
const HATCHES = 10;                      // fish until the egg hatches
const GIFT = {seconds: 1800, fish: 0.1};        // until the sea serpent brings something, and what share of that a fish is worth
const WINTER = 0.25;                            // every new winter adds this share to everything that's earned
// What a present costs in the shop
export const PRESENT_PRICES = {common: 10, rare: 30, epic: 80, legendary: 200};
export const FISH_PRICE = 4;
// What an item is worth when it's traded in
export const TRADE = {common: 2, rare: 5, epic: 15, legendary: 40};
// The village. The order is the order in the shop. about: what it does at a level.
const span = (id, level) => INCOME[id].slice(1).map(n => n * LEVELS.income[level - 1]).join(' to ');
export const UPGRADES = [
    {id: 'rink', name: 'Skating rink', price: 100, about: n => `Skaters come and go, and each pays ${LEVELS.income[n - 1]} ★ to get in`},
    {id: 'lighthouse', name: 'Lighthouse', price: 150, about: n => `Earns ${LEVELS.income[n - 1]} ★ a minute, even while you are away`},
    {id: 'longship', name: 'Viking ship', price: 200, about: n => `Brings home ${span('longship', n)} ★ each time, or a treasure`},
    {id: 'church', name: 'Stave church', price: 300, about: n => `Its blessing adds ${Math.round(BLESSING[n - 1] * 100)}% to all the stars you earn`},
    {id: 'castle', name: 'Castle', price: 800, about: n => `Its ${n > 2 ? 'dragons bring' : 'dragon brings'} ${span('dragon', n)} ★ in gold from every flight`},
    {id: 'train', name: 'Mountain train', price: 400, about: n => `Sells tickets for ${span('train', n)} ★ each time it leaves`},
    {id: 'fireworks', name: 'Fireworks', price: 500, about: n => `Santa sees them and comes ${n * 10}% more often`},
];
// The really big things
export const WONDERS = [
    {id: 'cable', name: 'Cable car', price: 1500, about: `Skiers pay ${INCOME.ride.slice(1).join(' to ')} ★ a ride and race down. Mind your snowballs!`},
    {id: 'workshop', name: "Santa's workshop", price: 2500, about: 'The elves give away a present now and then, and a bell calls Santa'},
    {id: 'observatory', name: 'Observatory', price: 3500, about: `Finds shooting stars. Click one for ${FALLING.join(' to ')} ★`},
    {id: 'mailship', name: 'Mail ship', price: 5000, about: 'Buys everything the angler has caught since its last visit'},
    {id: 'serpent', name: 'Mysterious egg', price: 8000, about: 'It seems to like fish. What could be in it?'},
    {id: 'statue', name: 'Golden cat', price: 15000, about: 'Completely useless. But everybody can see that you made it'},
];
const FOR_GOOD = ['serpent', 'statue'];         // stay when a new winter begins
// Things to choose from. Without a price they're free, needs: comes with a find.
export const STYLES = {
    boat: [
        {id: 'row', name: 'Rowing boat', about: 'The good old one'},
        {id: 'sail', name: 'Sailing boat', price: 250, about: 'Bites come a third more often'},
        {id: 'swan', name: 'Swan boat', price: 400, about: 'As often, and nearly twice the luck'},
        {id: 'cutter', name: 'Fishing cutter', price: 700, about: 'Twice as many bites, twice the luck'},
    ],
    paint: [
        {id: 'wood', name: 'Unpainted'},
        {id: 'red', name: 'Red and white', price: 60},
        {id: 'blue', name: 'Fjord blue', price: 60},
        {id: 'pink', name: 'Candy pink', price: 80},
        {id: 'viking', name: 'Viking shields', price: 150},
        {id: 'rose', name: 'Rosemaling', price: 200},
        {id: 'lights', name: 'Fairy lights', price: 250},
        {id: 'gold', name: 'Pure gold', price: 600},
    ],
    tree: [
        {id: 'classic', name: 'Christmas tree'},
        {id: 'slim', name: 'Slim spruce', price: 60},
        {id: 'snowy', name: 'Snowed in', price: 80},
        {id: 'birch', name: 'Birch', price: 120},
        {id: 'silver', name: 'Silver fir', price: 160},
        {id: 'candy', name: 'Candy cane', price: 200},
        {id: 'palm', name: 'Lost palm', price: 250},
        {id: 'gold', name: 'Golden tree', price: 400},
        {id: 'aurora', name: 'Aurora tree', price: 600},
    ],
    aurora: [
        {id: 'green', name: 'Green'},
        {id: 'rose', name: 'Rose', needs: 'ornament-aurora'},
        {id: 'ice', name: 'Ice blue', price: 120},
        {id: 'violet', name: 'Violet', price: 120},
        {id: 'ember', name: 'Embers', price: 180},
        {id: 'gold', name: 'Gold', price: 180},
        {id: 'rainbow', name: 'Rainbow', price: 350},
        {id: 'drift', name: 'Ever changing', price: 400},
    ],
};
// --------------------------------------

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = list => list[Math.floor(Math.random() * list.length)];

// What the angler can pull out of the lake.
export const CATCHES = {
    'catch-fish': {name: 'Trout', rarity: 'common'},
    'catch-boot': {name: 'Old boot', rarity: 'common'},
    'catch-herring': {name: 'Herring', rarity: 'common'},
    'catch-perch': {name: 'Perch', rarity: 'common'},
    'catch-big': {name: 'Monster cod', rarity: 'rare'},
    'catch-salmon': {name: 'Salmon', rarity: 'rare'},
    'catch-flounder': {name: 'Flounder', rarity: 'rare'},
    'catch-bottle': {name: 'Message in a bottle', rarity: 'rare'},
    'catch-lobster': {name: 'Lobster', rarity: 'epic'},
    'catch-puffer': {name: 'Pufferfish', rarity: 'epic'},
    'catch-lantern': {name: 'Lantern fish', rarity: 'epic'},
    'catch-gold': {name: 'Golden fish', rarity: 'legendary'},
};

const ofSlot = slot => KINDS.filter(k => describe(k).slot === slot);
export const PAGES = [
    {id: 'hats', name: 'Hats', kinds: ofSlot('hat'), reward: 'a golden sleigh for Santa'},
    {id: 'scarves', name: 'Scarves', kinds: ofSlot('scarf'), reward: 'scarves for the reindeer'},
    {id: 'jackets', name: 'Jackets', kinds: ofSlot('jacket'), reward: 'a red jumper for the angler'},
    {id: 'arms', name: 'Arms', kinds: ofSlot('arms'), reward: 'Santa leaves a present on every visit'},
    {id: 'noses', name: 'Noses', kinds: ofSlot('nose'), reward: 'glowing noses for all reindeer'},
    {id: 'buttons', name: 'Buttons', kinds: ofSlot('buttons'), reward: 'snowballs that burst into glitter'},
    {id: 'ornaments', name: 'Ornaments', kinds: ofSlot('ornament'), reward: 'dancing lights on the trees'},
    {id: 'catches', name: 'Catches', kinds: Object.keys(CATCHES), reward: 'a crown for the cat'},
];
const COLLECTABLE = PAGES.flatMap(p => p.kinds);

// goal: how often it has to happen (the count of the same name), default once.
export const ACHIEVEMENTS = [
    {id: 'nose', name: 'Lights out', about: "Hit Rudolph's nose", stars: 10},
    {id: 'naughty', name: 'Naughty list', about: 'Make Santa throw back', stars: 10},
    {id: 'overboard', name: 'Man overboard', about: 'Knock the angler into the lake', stars: 10},
    {id: 'wreck', name: 'Wrecking ball', about: 'Destroy a snowman with one big throw', stars: 10},
    {id: 'long', name: 'Long shot', about: 'Hit Santa or a snowman from half a screen away', stars: 15},
    {id: 'giant', name: 'Snowball effect', about: 'Roll a ball as big as they get', stars: 15},
    {id: 'five', name: 'High five', about: 'Build a snowman out of five balls', stars: 20},
    {id: 'eight', name: 'Snow tower', about: 'Build a snowman out of eight balls', stars: 40},
    {id: 'dressed', name: 'Best dressed', about: 'A snowman with hat, scarf, jacket and new arms', stars: 20},
    {id: 'trim', name: 'Fully trimmed', about: 'Hang eight ornaments on one tree', stars: 25},
    {id: 'peaks', name: 'Summit fever', about: 'Put a hat on every mountain top', stars: 60},
    {id: 'presents', name: 'Unwrapped', about: 'Open 25 presents', stars: 25, goal: 25},
    {id: 'legend', name: 'Struck gold', about: 'Open a legendary present', stars: 30},
    {id: 'fed', name: 'Best friends', about: 'Feed the cat ten times', stars: 30, goal: 10},
    {id: 'feast', name: 'Cat café', about: 'Feed the cat fifty times', stars: 80, goal: 50},
    {id: 'moose', name: 'Never again', about: 'Annoy a moose until it fights back', stars: 25},
    {id: 'grove', name: 'Tree collector', about: 'Have five different kinds of tree at once', stars: 40},
    {id: 'layers', name: 'Dressed for the north', about: 'A snowman with three jackets', stars: 30},
    {id: 'wishes', name: 'Good neighbour', about: 'Grant ten wishes', stars: 40, goal: 10},
    {id: 'visitors', name: 'Wild encounters', about: 'Catch the fox, the moose and the troll', stars: 40, goal: 3},
    {id: 'village', name: 'Mayor', about: 'Build everything in the village', stars: 100, goal: UPGRADES.length},
    {id: 'levels', name: 'Metropolis', about: 'Raise the whole village to level 3', stars: 500, goal: UPGRADES.length},
    {id: 'caught', name: 'Stargazer', about: 'Catch ten shooting stars', stars: 100, goal: 10},
    {id: 'skier', name: 'Avalanche', about: 'Hit a skier with a snowball', stars: 20},
    {id: 'hatched', name: 'Something fishy', about: 'Find out what is in the egg', stars: 150},
    {id: 'wonders', name: 'Wonder of the north', about: 'Own all six wonders', stars: 1000, goal: WONDERS.length},
    {id: 'winter', name: 'Another winter', about: 'Start over with everything you have learned', stars: 100},
    {id: 'collector', name: 'Collector', about: 'Fill the whole book', stars: 200, goal: COLLECTABLE.length},
];

export const itemName = kind => (CATCHES[kind] ?? describe(kind)).name;
export const itemRarity = kind => (CATCHES[kind] ?? describe(kind)).rarity;

// ---- What a scene looks like, for wishes and achievements ----

function stacks(scene) {
    return scene.balls.filter(b => !b.parent && b.child && !b.fragile).map(root => {
        const balls = [];
        for (let b = root; b; b = b.child)
            balls.push(b);
        return balls;
    }).filter(balls => balls.length >= 3);
}

const wearsAll = balls => {
    const head = balls.at(-1), torso = balls.at(-2);
    return !!(head.hat && head.scarf && torso.jacket && torso.arms);
};
const wears = (scene, kind) => scene.balls.some(b =>
    ['hat', 'scarf', 'jacket', 'arms', 'nose', 'buttons'].some(slot => b[slot]?.kind === kind) && b.role);
const hung = (scene, kind) => scene.loot.items.some(i => i.kind === kind && i.tree);
const peaks = scene => scene.loot.items.filter(i => i.summit >= 0).length;

// Wishes are saved as {who, type, arg}. text: what they say. met: whether it's
// fulfilled; those without met wait for an event of the same name.
const WISHES = {
    wear: {
        who: 'villager', args: found => found.filter(k => /^(hat|scarf|jacket|arms|nose|buttons)-/.test(k)),
        text: k => `A snowman with this would be lovely: ${itemName(k)}!`,
        met: (scene, k) => wears(scene, k),
    },
    hang: {
        who: 'villager', args: found => found.filter(k => k.startsWith('ornament-')),
        text: k => `Could you hang this on a tree: ${itemName(k)}?`,
        met: (scene, k) => hung(scene, k),
    },
    tall: {
        who: 'villager', args: () => [4, 5, 6],
        text: n => `Can you build a snowman out of ${n} balls?`,
        met: (scene, n) => stacks(scene).some(s => s.length >= n),
    },
    peak: {
        who: 'villager', args: () => [1],
        text: () => 'The mountains look cold. A hat on a summit, please!',
        met: scene => peaks(scene) > 0,
    },
    pair: {
        who: 'villager', args: () => [2],
        text: () => 'Our snowman is lonely. Could there be two of them?',
        met: scene => stacks(scene).length >= 2,
    },
    fed: {who: 'cat', args: () => [1], text: () => 'Mjau? (A fish, please!)'},
    santa: {who: 'cat', args: () => [1], text: () => 'Mrrr. (Hit Santa with a snowball!)'},
};

export class Game {
    constructor(saved) {
        const ids = (list, known) => new Set((Array.isArray(list) ? list : []).filter(x => known.includes(x)));
        const s = saved ?? {};
        this.stars = Number.isFinite(s.stars) ? Math.max(0, Math.floor(s.stars)) : 0;
        this.found = ids(s.found, COLLECTABLE);
        this.pages = ids(s.pages, PAGES.map(p => p.id));
        this.built = ids(s.built, [...UPGRADES, ...WONDERS].map(u => u.id));
        this.done = ids(s.done, ACHIEVEMENTS.map(a => a.id));
        this.met = ids(s.met, ['fox', 'moose', 'troll']);
        this.counts = {};
        for (const key of ['presents', 'fed', 'shared', 'wishes', 'caught'])
            this.counts[key] = Number.isFinite(s.counts?.[key]) ? s.counts[key] : 0;
        // What was bought, as 'tree-palm', and what's in use
        this.owned = ids(s.owned, Object.entries(STYLES).flatMap(([type, list]) => list.map(({id}) => `${type}-${id}`)));
        this.chosen = {boat: 'row', paint: 'wood', aurora: 'green'};
        for (const type of Object.keys(this.chosen)) {
            if (this.owns(type, s.chosen?.[type]))
                this.chosen[type] = s.chosen[type];
        }
        this.wish = this._validWish(s.wish) ? s.wish : null;
        const {lamp, blessing} = s;
        this._lamp = Number.isFinite(lamp) && lamp <= Date.now() ? lamp : Date.now();     // the lighthouse has paid until then
        this._blessing = blessing > 0 && blessing < 1 ? blessing : 0;   // a part of a star
        const number = (n, most = Infinity) => Number.isFinite(n) && n > 0 ? Math.min(n, most) : 0;
        this.levels = {};           // of the buildings that have been raised
        for (const {id} of UPGRADES) {
            const level = Math.floor(number(s.levels?.[id], LEVELS.price.length));
            if (level > 1 && this.built.has(id))
                this.levels[id] = level;
        }
        this.winters = Math.floor(number(s.winters));
        this.hold = Math.floor(number(s.hold));         // what the mail ship will pay
        this.serpent = {fed: Math.floor(number(s.serpent?.fed)), gift: number(s.serpent?.gift, 1)};
        this._bell = number(s.bell, Date.now());        // when it was rung
        this._payer = null;         // the scene whose village earns, so that several monitors don't pay twice
        this._awake = 0;
        this.greeted = s.greeted === true;      // has been told about the star
        this._hello = 10;           // not right away, after logging in
        this._wishWait = rand(...FIRST_WISH);
        this._look = 0;
        this.version = 0;           // goes up with every change
        this.onChange = null;       // the top bar and the scenes listen here
        this._changed();
    }

    serialize() {
        return {
            stars: this.stars, found: [...this.found], pages: [...this.pages],
            built: [...this.built], done: [...this.done], met: [...this.met],
            owned: [...this.owned], chosen: this.chosen,
            counts: this.counts, wish: this.wish, greeted: this.greeted,
            lamp: this._lamp, blessing: this._blessing,
            levels: this.levels, winters: this.winters, hold: this.hold, serpent: this.serpent, bell: this._bell,
        };
    }

    _changed() {
        this.counts.visitors = this.met.size;
        const have = list => list.filter(({id}) => this.built.has(id)).length;
        this.counts.village = have(UPGRADES);
        this.counts.wonders = have(WONDERS);
        this.counts.levels = UPGRADES.filter(({id}) => this.level(id) === LEVELS.price.length).length;
        this.counts.collector = this.found.size;
        this.counts.feast = this.counts.fed;
        this.version++;
        this.onChange?.();
    }

    // Changes whenever the scenes have to show something else.
    get look() {
        return JSON.stringify([[...this.built], this.levels, this.winters, this.serpent.fed, this.pages.size, this.chosen, this.counts.fed]);
    }

    count(achievement) {
        return this.counts[achievement.id] ?? 0;
    }

    // ---- Stars ----

    earn(stars, scene, x, y) {
        const all = this._gain(stars);
        scene?.float(`+${all} ★`, x, y);
        this._changed();
    }

    // How much is added to everything that's earned
    get bonus() {
        return (BLESSING[this.level('church') - 1] ?? 0) + WINTER * this.winters;
    }

    // Adds stars and the bonus. Returns how many it were.
    _gain(stars) {
        this._blessing += stars * this.bonus;
        const extra = Math.floor(this._blessing + 1e-6);
        this._blessing = Math.max(0, this._blessing - extra);
        this.stars += stars + extra;
        return stars + extra;
    }

    // Returns false if there aren't enough.
    spend(stars) {
        if (this.stars < stars)
            return false;
        this.stars -= stars;
        this._changed();
        return true;
    }

    tradeIn(item, scene) {
        const stars = this.worth(item);
        if (stars)
            this.earn(stars, scene, item.x, item.y - 20);
    }

    // Copies from the book and unopened presents are worth nothing.
    worth(item) {
        return item.copy || item.slot === 'present' ? 0 : TRADE[item.rarity];
    }

    // Sells things that lie around: a list of {item, scene}.
    sell(goods) {
        const scenes = new Set(goods.map(g => g.scene));
        for (const scene of scenes) {
            const items = goods.filter(g => g.scene === scene).map(g => g.item);
            const stars = items.reduce((sum, i) => sum + this.worth(i), 0);
            const x = items.reduce((sum, i) => sum + i.x, 0) / items.length;
            if (stars)
                this.earn(stars, scene, x, items[0].y - 60);
            scene.clear(items);
        }
        this._changed();
    }

    // ---- The book ----

    // Marks something as found. A scene is given if it's worth a mention.
    find(kind, scene = null, x = 0, y = 0) {
        if (!COLLECTABLE.includes(kind) || this.found.has(kind))
            return false;
        this.found.add(kind);
        scene?.float(`New: ${itemName(kind)}`, x, y, RARITIES[itemRarity(kind)].colour);
        this._changed();
        for (const page of PAGES) {
            if (!this.pages.has(page.id) && page.kinds.every(k => this.found.has(k))) {
                this.pages.add(page.id);
                const stars = this._gain(PAGE_STARS);
                this._changed();
                scene?.announce(`${page.name} complete!  +${stars} ★`, `Your reward: ${page.reward}`);
            }
        }
        this._countUp('collector', scene);
        return true;
    }

    // ---- Achievements ----

    achieve(id, scene) {
        if (this.done.has(id))
            return;
        const a = ACHIEVEMENTS.find(b => b.id === id);
        this.done.add(id);
        const stars = this._gain(a.stars);
        this._changed();
        scene?.announce(`${a.name}  +${stars} ★`, a.about);
    }

    _countUp(id, scene) {
        if (this.count({id}) >= ACHIEVEMENTS.find(a => a.id === id).goal)
            this.achieve(id, scene);
    }

    // ---- The village ----

    // 0 if it isn't there yet
    level(id) {
        return this.built.has(id) ? this.levels[id] ?? 1 : 0;
    }

    // What it costs to build or to raise by a level; null if there's nothing more to do.
    nextPrice(id) {
        const wonder = WONDERS.find(w => w.id === id);
        if (wonder)
            return this.built.has(id) ? null : wonder.price;
        const times = LEVELS.price[this.level(id)];
        return times ? UPGRADES.find(u => u.id === id).price * times : null;
    }

    build(id, scene) {
        const {name, about} = [...UPGRADES, ...WONDERS].find(u => u.id === id), price = this.nextPrice(id);
        if (price === null || !this.spend(price))
            return false;
        const level = this.level(id) + 1;
        this.built.add(id);
        if (level > 1)
            this.levels[id] = level;
        else if (id === 'lighthouse')
            this._lamp = Date.now();
        this._changed();
        const text = typeof about === 'string' ? about : about(level);
        scene?.announce(level > 1 ? `${name}: level ${level}!` : id === 'serpent' ? 'An egg?!' : `${name} built!`, text);
        for (const goal of ['village', 'levels', 'wonders'])
            this._countUp(goal, scene);
        return true;
    }

    // Is this the scene whose village earns?
    earns(scene) {
        return scene === this._payer;
    }

    // How eagerly Santa comes
    get eager() {
        return EAGER[this.level('fireworks') - 1] ?? 1;
    }

    // ---- A new winter ----

    get winterBonus() {
        return WINTER;
    }

    get canStartWinter() {
        return [...UPGRADES, ...WONDERS].every(({id}) => this.built.has(id));
    }

    startWinter() {
        if (!this.canStartWinter)
            return;
        this.built = new Set(FOR_GOOD);
        this.levels = {};
        this.hold = 0;
        this.winters++;
        this._changed();
        this._payer?.announce(`Your winter no. ${this.winters + 1} begins`, `Everything you earn is now worth ${WINTER * 100 * this.winters}% more`);
        this.achieve('winter', this._payer);
    }

    // ---- The wonders ----

    // Minutes until the bell of the workshop can be rung
    get bellRests() {
        return Math.max(0, Math.ceil(BELL_REST - (Date.now() - this._bell) / 60000));
    }

    // Calls Santa. Returns false if he has only just been called.
    ring(scene = this._payer) {
        if (!this.built.has('workshop') || this.bellRests || !scene?.callSanta())
            return false;
        this._bell = Date.now();
        this._changed();
        return true;
    }

    get eggNeeds() {
        return HATCHES;
    }

    get hatched() {
        return this.serpent.fed >= HATCHES;
    }

    // A fish for the egg or for what came out of it
    feedSerpent(rarity, scene) {
        const before = this.hatched;
        this.serpent.fed += {rare: 2, epic: 3}[rarity] ?? 1;
        if (before)
            this.serpent.gift = Math.min(1, this.serpent.gift + GIFT.fish);
        this._changed();
        if (this.hatched && !before) {
            scene.announce('It has hatched!', 'A sea serpent. It brings you presents, sooner if it gets fish');
            this.achieve('hatched', scene);
        }
    }

    // Is it time for a present from the sea serpent?
    giftDue(dt) {
        this.serpent.gift += dt / GIFT.seconds;
        if (this.serpent.gift < 1)
            return false;
        this.serpent.gift = 0;
        this._changed();
        return true;
    }

    // Something in the village has brought in money.
    _income(event, scene, x, y) {
        if (!this.earns(scene))
            return;
        const [id, least, most] = INCOME[event], times = LEVELS.income[this.level(id) - 1] ?? 1;
        if (event === 'longship' && Math.random() < TREASURE.chance) {
            scene.announce(`A treasure!  +${this._gain(TREASURE.stars * times)} ★`, 'The Viking ship has found it far away');
            this._changed();
            return;
        }
        this.earn(Math.floor(rand(least, most + 1)) * times, scene, x, y);
    }

    // The lighthouse goes by the clock, so it also earns while nothing runs.
    _shine() {
        const now = Date.now();
        if (!this.built.has('lighthouse') || this._lamp > now)
            this._lamp = now;       // or somebody has set the clock back
        const due = Math.floor((now - this._lamp) / 1000 / LAMP.every);
        if (!due || !this._payer)
            return;
        this._lamp += due * LAMP.every * 1000;
        const stars = Math.min(due, LAMP.hours * 3600 / LAMP.every) * LEVELS.income[this.level('lighthouse') - 1];
        if (due * LAMP.every < LAMP.welcome) {
            this.earn(stars, this._payer, ...this._payer.village.lantern);
            return;
        }
        this._payer.announce(`Welcome back!  +${this._gain(stars)} ★`, 'The lighthouse kept shining while you were away');
        this._changed();
    }

    // ---- Boats, paint, trees and northern lights ----

    owns(type, id) {
        const style = STYLES[type].find(x => x.id === id);
        return !!style && ((!style.price && !style.needs) || this.owned.has(`${type}-${id}`) ||
            this.found.has(style.needs));
    }

    buyStyle(type, id) {
        const {price} = STYLES[type].find(x => x.id === id);
        if (this.owns(type, id) || !price || !this.spend(price))
            return false;
        this.owned.add(`${type}-${id}`);
        if (type in this.chosen)
            this.chosen[type] = id;
        this._changed();
        return true;
    }

    choose(type, id) {
        if (this.owns(type, id)) {
            this.chosen[type] = id;
            this._changed();
        }
    }

    // ---- What happens in the scenes ----

    // Everything interesting is reported here, with the place it happened at.
    tell(event, scene, x, y, data = {}) {
        if (event in INCOME)
            this._income(event, scene, x, y);
        if (event in STARS)
            this.earn(STARS[event] + (event === 'fed' ? FEAST[data.rarity] ?? 0 : 0), scene, x, y);
        switch (event) {
        case 'rudolph':
            this.achieve('nose', scene);
            break;
        case 'naughty':
        case 'overboard':
        case 'wreck':
        case 'long':
        case 'giant':
        case 'moose':
        case 'skier':
            this.achieve(event, scene);
            break;
        case 'starlight':       // the aurora star on a tree, unless another colour is on
            if (this.chosen.aurora === 'green')
                this.choose('aurora', 'rose');
            break;
        case 'opened':
            this.counts.presents++;
            this._countUp('presents', scene);
            if (data.rarity === 'legendary')
                this.achieve('legend', scene);
            this.find(data.kind, scene, x, y);
            this._changed();
            break;
        case 'fed':
            this.counts.fed++;
            this._changed();                    // before the goals are checked
            this._countUp('fed', scene);
            this._countUp('feast', scene);
            scene.float(`Fish no. ${this.counts.fed} ♥`, x, y, '#ffb3c7');
            break;
        case 'shared':
            this.counts.shared++;
            this._changed();
            break;
        case 'catch':
            this.find(`catch-${data.prey}`, scene, x, y);
            if (this.built.has('mailship') && this.earns(scene)) {
                this.hold += MAIL[CATCHES[`catch-${data.prey}`].rarity];
                this._changed();
            }
            if (data.prey === 'gold')
                this.earn(25, scene, x, y);
            break;
        case 'mail':
            if (this.earns(scene) && this.hold) {
                const stars = this._gain(this.hold);
                this.hold = 0;
                scene.float(`Catch sold: +${stars} ★`, x, y);
                this._changed();
            }
            break;
        case 'star':
            this.counts.caught++;
            this.earn(Math.floor(rand(FALLING[0], FALLING[1] + 1)), scene, x, y);
            this._countUp('caught', scene);
            break;
        case 'visitor':
            this.met.add(data.who);
            this._changed();
            this._countUp('visitors', scene);
            break;
        }
        const wished = ['santa', 'robbed', 'naughty'].includes(event) ? 'santa' : event;
        if (this.wish?.type === wished && !WISHES[wished].met)
            this._grant(scene);
    }

    // ---- Wishes ----

    _validWish(wish) {
        const type = WISHES[wish?.type];
        return !!type && type.args([...this.found]).includes(wish.arg);
    }

    get wishText() {
        return this.wish ? WISHES[this.wish.type].text(this.wish.arg) : null;
    }

    get wishFrom() {
        return this.wish ? WISHES[this.wish.type].who : null;
    }

    get wishStars() {
        return WISH_STARS;
    }

    // Makes a wish that isn't fulfilled already and isn't the last one again.
    newWish(scenes) {
        const last = this.wish?.type ?? this._lastWish;
        const options = Object.entries(WISHES).flatMap(([type, {args, met}]) => {
            const open = args([...this.found]).filter(arg => !met || !scenes.some(s => met(s, arg)));
            return open.length && type !== last ? [{type, arg: pick(open)}] : [];
        });
        this.wish = options.length ? pick(options) : null;
        this._changed();
        if (this.wish)
            scenes.forEach(s => s.showWish(true));
    }

    _grant(scene) {
        const who = this.wishFrom;
        this._lastWish = this.wish.type;
        this.wish = null;
        this._wishWait = rand(...WISH_PAUSE);
        const stars = this._gain(WISH_STARS);
        this.counts.wishes++;
        this._changed();
        scene.thank(who, `${who === 'cat' ? 'Purrrr ♥' : pick(['Tusen takk! ♥', 'How lovely! ♥', 'Thank you! ♥'])}  +${stars} ★`);
        this._countUp('wishes', scene);
    }

    // Called every frame with the scenes that can be seen.
    step(dt, scenes) {
        if (!this.greeted && scenes.length && (this._hello -= dt) <= 0) {
            this.greeted = true;
            scenes[0].announce('Your stars and your collection', 'Click the golden ★ at the right end of the top bar');
            this._changed();
        }
        const wishing = scenes.filter(s => s.fisher.visible);
        this._payer = wishing[0] ?? null;
        this._awake += dt;
        if (!this.wish && wishing.length && (this._wishWait -= dt) <= 0) {
            this._wishWait = 30;        // if there's nothing to wish for
            this.newWish(wishing);
        }
        if ((this._look += dt) < 0.7)
            return;
        this._look = 0;
        if (this._awake > 4)            // not right away, after logging in
            this._shine();
        scenes.forEach(s => this._inspect(s));
    }

    _inspect(scene) {
        if (scene.busy)                 // wait until it has been let go
            return;
        for (const balls of stacks(scene)) {
            const fresh = balls.filter(b => !b.paid && b.r >= 24);
            fresh.forEach(b => (b.paid = true));
            if (fresh.length)
                this.earn(fresh.length * STARS.ball, scene, balls.at(-1).x, balls.at(-1).y - balls.at(-1).r - 30);
            if (balls.length >= 5)
                this.achieve('five', scene);
            if (balls.length >= 8)
                this.achieve('eight', scene);
            if (wearsAll(balls))
                this.achieve('dressed', scene);
            if (balls.filter(b => b.jacket).length >= 3)
                this.achieve('layers', scene);
        }
        if (new Set(scene.trees.map(t => t.style)).size >= 5)
            this.achieve('grove', scene);
        const onTrees = scene.loot.items.filter(i => i.slot === 'ornament' && i.tree);
        if (onTrees.some(i => onTrees.filter(j => j.tree === i.tree).length >= 8))
            this.achieve('trim', scene);
        if (scene.fisher.summits().length && peaks(scene) >= scene.fisher.summits().length)
            this.achieve('peaks', scene);
        const wish = this.wish && WISHES[this.wish.type];
        if (wish?.met?.(scene, this.wish.arg))
            this._grant(scene);
    }
}
