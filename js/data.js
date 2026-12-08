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
