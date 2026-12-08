// 燼星之子 — game data: the family, metals, skills, enemies and the chapter 1 demo script.
'use strict';

const METALS = {
  emberiron:     { name: '燼鐵', icon: 'm_emberiron',     color: 0xe0502e, desc: '承受：防禦加倍，敵人只會打爸爸' },
  thundercobalt: { name: '雷鈷', icon: 'm_thundercobalt', color: 0x86ccff, desc: '爆發：攻擊力 ×1.5' },
  mossgold:      { name: '苔金', icon: 'm_mossgold',      color: 0xa8d84e, desc: '生長：全家每回合回復生命' },
  moonbismuth:   { name: '月鉍', icon: 'm_moonbismuth',   color: 0xeaa8ff, desc: '安撫：敵人攻擊力下降' },
  starsilver:    { name: '星銀', icon: 'm_starsilver',    color: 0xf2f4ff, desc: '光：魔力 ×1.5' },
  frostnickel:   { name: '霜鎳', icon: 'm_frostnickel',   color: 0x9fdcff, desc: '凝結：攻擊有機會凍住敵人' },
  rustcopper:    { name: '鏽銅', icon: 'm_rustcopper',    color: 0xe8903e, desc: '賦生：發條青蛙跟著一起打' },
  nighttin:      { name: '夜錫', icon: 'm_nighttin',      color: 0x9a7cff, desc: '影：影犬會替哥哥、媽媽、自己擋攻擊' },
};

const BURN_TURNS = 3;      // a swallowed flake burns for this many of the hero's own turns
const RUST_MAX = 6;        // rust pips; at RUST_FEVER or more the hero has metal fever
const RUST_FEVER = 5;

const HEROES = {
  jeff:   { name: 'Jeff',   title: '爸爸', role: '物攻坦', hp: 140, atk: 19, mag: 6,  def: 12, spd: 7,  scale: 3.0,  metals: ['emberiron', 'thundercobalt'], color: '#ffb36b' },
  erin:   { name: 'Erin',   title: '媽媽', role: '補師',   hp: 92,  atk: 9,  mag: 16, def: 8,  spd: 9,  scale: 2.95, metals: ['mossgold', 'moonbismuth'],    color: '#b9e88a' },
  josh:   { name: 'Josh',   title: '哥哥', role: '魔法師', hp: 78,  atk: 8,  mag: 21, def: 6,  spd: 11, scale: 2.6,  metals: ['starsilver', 'frostnickel'],  color: '#ff8f8f' },
  jasper: { name: 'Jasper', title: '弟弟', role: '召喚',   hp: 72,  atk: 9,  mag: 15, def: 6,  spd: 13, scale: 2.4,  metals: ['rustcopper', 'nighttin'],     color: '#ffd76b' },
};
const PARTY = ['jeff', 'josh', 'jasper', 'erin'];

// target: enemy | enemies | ally | allies | allyDown | none. need: a metal that must be burning.
const SKILLS = {
  jeff: [
    { id: 'shieldbash', name: '盾擊',     target: 'enemy',   desc: '用盾牌猛撞一個敵人（威力 1.4）' },
    { id: 'ironwall',   name: '鐵壁挑釁', target: 'enemy',   need: 'emberiron',     desc: '重擊並挑釁，家人這回合受到的傷害減半' },
    { id: 'quake',      name: '震地',     target: 'enemies', need: 'thundercobalt', desc: '大盾砸地，震傷全部敵人，可能暈眩' },
  ],
  erin: [
    { id: 'herb',       name: '草藥',     target: 'ally',    desc: '替一位家人治療' },
    { id: 'sprout',     name: '春芽',     target: 'allies',  need: 'mossgold',      desc: '治療全家，倒下的人也能站起來' },
    { id: 'lullaby',    name: '安眠曲',   target: 'enemies', need: 'moonbismuth',   desc: '讓敵人睡著，也替全家解除鏽痕 1 格' },
  ],
  josh: [
    { id: 'lightball',  name: '光彈',     target: 'enemy',   desc: '射出一顆光彈（魔法 1.1）' },
    { id: 'stararrow',  name: '星光箭',   target: 'enemy',   need: 'starsilver',    desc: '凝聚星光，一箭重創（魔法 2.4）' },
    { id: 'frostbloom', name: '霜華',     target: 'enemies', need: 'frostnickel',   desc: '冰晶綻放，傷害全部敵人並可能凍住' },
  ],
  jasper: [
    { id: 'gear',       name: '丟齒輪',   target: 'enemy',   desc: '丟出口袋裡的齒輪，打 1～3 下' },
    { id: 'toyarmy',    name: '玩具大軍', target: 'enemies', need: 'rustcopper',    desc: '玩具們一起衝鋒，隨機打 5 下' },
    { id: 'shadowbite', name: '影襲',     target: 'enemy',   need: 'nighttin',      desc: '影犬撲咬一個敵人（魔法 1.9）' },
  ],
};

// moves: [name, kind, power, weight, extra]; kind: hit | all | multi | rust | summon | kids
const ENEMIES = {
  coal_slime:    { name: '煤灰史萊姆', hp: 46,  atk: 10, def: 4,  spd: 5,  scale: 2.6, moves: [['撞擊', 'hit', 1.0, 3], ['煤灰噴', 'all', 0.5, 1]] },
  mine_rat:      { name: '礦坑鼠',     hp: 34,  atk: 11, def: 3,  spd: 12, scale: 2.4, moves: [['咬', 'hit', 1.0, 3], ['連咬', 'multi', 0.6, 1]] },
  rust_bat:      { name: '鏽蝕蝙蝠',   hp: 34,  atk: 10, def: 3,  spd: 15, scale: 2.6, fly: 40, moves: [['鏽咬', 'rust', 1.0, 2], ['俯衝', 'hit', 1.1, 1]] },
  lamp_wisp:     { name: '礦燈鬼火',   hp: 40,  atk: 12, def: 5,  spd: 9,  scale: 2.6, fly: 30, moves: [['鬼火', 'all', 0.6, 2], ['吸光', 'hit', 1.1, 1]] },
  tin_beetle:    { name: '鐵皮甲蟲',   hp: 72,  atk: 12, def: 16, spd: 4,  scale: 2.6, moves: [['頭槌', 'hit', 1.25, 1]] },
  patrol:        { name: '帝國巡查兵', hp: 84,  atk: 15, def: 9,  spd: 8,  scale: 2.7, moves: [['長槍突刺', 'hit', 1.2, 2], ['收爐令', 'kids', 1.0, 1]] },
  rat_king:      { name: '礦坑鼠王',   hp: 320, atk: 15, def: 7,  spd: 10, scale: 2.5, boss: true, moves: [['鼠群衝鋒', 'all', 0.7, 2], ['王之撕咬', 'hit', 1.6, 2], ['呼叫鼠群', 'summon', 0, 1, 'mine_rat']] },
  furnace_guardian: { name: '礦坑熔爐守衛', hp: 640, atk: 18, def: 10, spd: 6, scale: 2.9, boss: true, moves: [['鐵臂重擊', 'hit', 1.7, 3], ['熔爐吐息', 'all', 0.85, 2], ['鏽火', 'rust', 1.1, 1]] },
};

// The chapter 1 demo: dialogue, then a battle, in order.
// A line is [who, text]; who: a hero key, null for narration, or any other name.
const CHAPTER = [
  { bg: 'village', say: [
    [null, '灰風鎮，入夜。帝國的收爐官就要來了。'],
    ['jeff', '東西都帶了嗎？我們走礦坑舊道，天亮前出山。'],
    ['erin', '藥、乾糧、金屬囊……Jasper，你口袋裡那一包是什麼？'],
    ['jasper', '零件！還有一顆鏽銅糖，留著肚子餓的時候吃。'],
    ['josh', '那不是糖啦！就是你吃了那個，青蛙才會跳起來，我們才會被發現的！'],
    ['jasper', '……可是牠跳起來很帥啊。'],
    ['jeff', '好了好了。記住：金屬一次只吃一片，燒完要休息。燒過頭，身上會長鏽。'],
    ['erin', '有東西過來了——是吃煤灰長大的小怪。大家站到我身後……不對，站到爸爸身後。'],
    ['jeff', '交給我。'],
  ] },
  { battle: { bg: 'village', music: 'battle', enemies: ['coal_slime', 'mine_rat', 'coal_slime'] }, tip: true },
  { bg: 'village', say: [
    ['jasper', '贏了！我們好厲害！'],
    ['josh', '大部分是爸爸打的好不好。'],
    ['erin', '每個人都很棒。來，喝口水再走。'],
    [null, '一家人走進舊礦坑。坑道裡的礦燈，一盞一盞自己亮了起來。'],
  ], rest: true },
  { bg: 'mine', say: [
    ['josh', '那些燈……裡面有東西在動。'],
    ['erin', '小心蝙蝠。牠們咬人，身上的鏽痕會變多。'],
  ] },
  { battle: { bg: 'mine', music: 'battle', enemies: ['rust_bat', 'tin_beetle', 'lamp_wisp'] } },
  { bg: 'mine', say: [
    ['jeff', '這條坑道我二十年前走過一次。那時候，是你們媽媽拉著我的手逃出來的。'],
    ['josh', '爸……你們以前真的是嚐金者？'],
    ['erin', '是啊。所以我們比誰都清楚鑄塔是什麼地方。我們不會讓任何人把你們帶走。'],
    ['jasper', '那我也會保護媽媽！'],
    ['erin', '好，那就拜託你了，小騎士。'],
  ], rest: true },
  { bg: 'mine', say: [
    ['帝國巡查兵', '找到了！收爐官大人有令——兩個小孩帶走！'],
    ['jeff', '……你們可以試試看。'],
  ] },
  { battle: { bg: 'mine', music: 'battle', enemies: ['patrol', 'patrol'] } },
  { bg: 'mine', say: [
    ['josh', '他們追得好快。'],
    ['jeff', '收爐官瓦爾……他不會放棄的。走，往深處。'],
    [null, '坑道深處，傳來喀喀的啃咬聲。'],
    ['jasper', '好……好大一隻老鼠！牠頭上戴著礦燈當皇冠耶！'],
    ['礦坑鼠王', '吱——這裡的金屬，全都是朕的！'],
  ], rest: true },
  { battle: { bg: 'mine', music: 'battle', enemies: ['rat_king', 'mine_rat', 'mine_rat'] } },
  { bg: 'mine', say: [
    ['jasper', '牠的皇冠掉了……原來只是一盞破燈。'],
    ['erin', '牠大概也只是想守住自己的家吧。'],
    [null, '坑道盡頭，是一座早就熄火的古老熔爐。但是熔爐，正在發光。'],
  ], rest: true },
  { bg: 'furnace', say: [
    ['josh', '媽……那裡有一個人。'],
    ['erin', '不對……那是被金屬入骨的人。'],
    ['jeff', '……老周？是你嗎？以前在鎮口發糖給孩子們的那個老周？'],
    ['礦坑熔爐守衛', '……糖……孩子……不准……靠近……熔爐……'],
  ] },
  { battle: { bg: 'furnace', music: 'boss', enemies: ['furnace_guardian'],
    half: [
      ['礦坑熔爐守衛', '……快……逃……他們……要來了……'],
      ['jeff', '老周，你還記得我們！撐著點！'],
    ] } },
  { bg: 'furnace', end: true, say: [
    [null, '熔爐的光，慢慢暗了下去。'],
    ['老周', '……謝謝……你們……我好久……沒有這麼輕鬆了。'],
    ['老周', '小朋友……我的口袋裡……還有一顆糖……'],
    [null, 'Jasper 接過一顆小小的鏽銅糖。'],
    ['jasper', '……老爺爺，這一顆我會好好留著。我不吃。'],
    ['erin', '……（緊緊抱住 Jasper）'],
    ['jeff', '老周，安息吧。我們會走到無冠港的。替你走過去。'],
    [null, '礦坑的另一頭，透進了第一道晨光。'],
  ] },
];
