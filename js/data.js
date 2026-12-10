// 燼星之子 — game data: metals, the family (levels, growth, skills), alloys, team links, items and every enemy.
'use strict';

// ---------------------------------------------------------------- metals
// form: what a metal does when it is swallowed FIRST in an alloy; qual: what it adds when swallowed SECOND.
const METALS = {
  emberiron:     { name: '燼鐵', icon: 'm_emberiron',     color: 0xe0502e, form: '壁', qual: '鐵', desc: '承受：防禦加倍，敵人比較會打你' },
  thundercobalt: { name: '雷鈷', icon: 'm_thundercobalt', color: 0x86ccff, form: '擊', qual: '雷', desc: '爆發：攻擊力 ×1.4' },
  mossgold:      { name: '苔金', icon: 'm_mossgold',      color: 0xa8d84e, form: '芽', qual: '春', desc: '生長：全家每回合回復生命' },
  moonbismuth:   { name: '月鉍', icon: 'm_moonbismuth',   color: 0xeaa8ff, form: '謠', qual: '夢', desc: '安撫：敵人攻擊力下降' },
  starsilver:    { name: '星銀', icon: 'm_starsilver',    color: 0xf2f4ff, form: '箭', qual: '星', desc: '光：魔力 ×1.4，比較容易會心' },
  frostnickel:   { name: '霜鎳', icon: 'm_frostnickel',   color: 0x9fdcff, form: '晶', qual: '霜', desc: '凝結：攻擊有機會凍住敵人' },
  rustcopper:    { name: '鏽銅', icon: 'm_rustcopper',    color: 0xe8903e, form: '偶', qual: '鏽', desc: '賦生：玩具小兵跟著一起打' },
  nighttin:      { name: '夜錫', icon: 'm_nighttin',      color: 0x9a7cff, form: '影', qual: '夜', desc: '影：影子替你閃開攻擊' },
};
const METAL_KEYS = Object.keys(METALS);
const FORM_DESC = {
  emberiron: '壁：全家護盾兩回合（傷害 -40%），敵人打過來就吃到「質」',
  thundercobalt: '擊：單體重擊（威力 2.4）＋「質」',
  mossgold: '芽：全家回復 35%＋持續回復，敵人吃到「質」',
  moonbismuth: '謠：全體敵人攻擊下降三回合＋「質」',
  starsilver: '箭：無視防禦、必定會心的貫穿（威力 2.0）＋「質」',
  frostnickel: '晶：全體冰晶（威力 1.1）＋「質」',
  rustcopper: '偶：召喚玩具三回合，每回合出手並附帶「質」',
  nighttin: '影：四段影擊打隨機敵人＋自己閃避兩回合',
};
const QUAL_DESC = {
  emberiron: '鐵：破甲（防禦 -30%）', thundercobalt: '雷：暈眩；打到鏽蝕的敵人會「電解」', mossgold: '春：替全家回血',
  moonbismuth: '夢：睡眠', starsilver: '星：標記（下一個家人必定會心 ×1.5）', frostnickel: '霜：凍結',
  rustcopper: '鏽：疊鏽蝕（降防、每回合扣血）', nighttin: '夜：致盲（攻擊常常落空）',
};

const BURN_TURNS = 3;      // a swallowed flake burns for this many of the hero's own turns
const BURN_SLOTS = 2;      // two metals can burn at once; together they can make an alloy
const RUST_MAX = 6;        // rust pips; at RUST_FEVER or more the hero has metal fever
const RUST_FEVER = 5;
const MAX_LV = 40;

// ---------------------------------------------------------------- the family
// base = level 1; grow = gained per level.
const HEROES = {
  jeff:   { name: 'Jeff',   title: '爸爸', role: '物攻坦', scale: 3.0,  metals: ['emberiron', 'thundercobalt'], color: '#ffb36b',
    base: { hp: 140, mp: 20, atk: 19, mag: 6, def: 12, spd: 7 },  grow: { hp: 12, mp: 1.3, atk: 2.4, mag: 0.6, def: 1.8, spd: 0.35 } },
  erin:   { name: 'Erin',   title: '媽媽', role: '補師',   scale: 2.95, metals: ['mossgold', 'moonbismuth'],    color: '#b9e88a',
    base: { hp: 92, mp: 40, atk: 9, mag: 16, def: 8, spd: 9 },    grow: { hp: 7.5, mp: 2.8, atk: 0.9, mag: 2.0, def: 1.1, spd: 0.45 } },
  josh:   { name: 'Josh',   title: '哥哥', role: '魔法師', scale: 2.6,  metals: ['starsilver', 'frostnickel'],  color: '#ff8f8f',
    base: { hp: 78, mp: 36, atk: 8, mag: 21, def: 6, spd: 11 },   grow: { hp: 6.5, mp: 2.6, atk: 0.7, mag: 2.6, def: 0.8, spd: 0.5 } },
  jasper: { name: 'Jasper', title: '弟弟', role: '召喚',   scale: 2.4,  metals: ['rustcopper', 'nighttin'],     color: '#ffd76b',
    base: { hp: 72, mp: 30, atk: 9, mag: 15, def: 6, spd: 13 },   grow: { hp: 7, mp: 2.2, atk: 1.1, mag: 1.9, def: 0.9, spd: 0.65 } },
};
const PARTY = ['jeff', 'josh', 'jasper', 'erin'];
const STAT_NAMES = { hp: '生命', mp: '精神', atk: '攻擊', mag: '魔力', def: '防禦', spd: '速度' };
function statAt(k, s, lv) { const h = HEROES[k]; return Math.round(h.base[s] + h.grow[s] * (lv - 1)); }
function expNeed(lv) { return Math.round(14 * Math.pow(lv, 1.75)); }   // exp to go from lv to lv+1

// family metals learned through the story (chapter -> metal)
const LEARN = {
  2: { jeff: 'mossgold', erin: 'emberiron', josh: 'rustcopper', jasper: 'starsilver' },
  3: { jeff: 'frostnickel', erin: 'starsilver', josh: 'thundercobalt', jasper: 'moonbismuth' },
  4: { jeff: 'nighttin', erin: 'rustcopper', josh: 'moonbismuth', jasper: 'emberiron' },
};

// ---------------------------------------------------------------- skills
// target: enemy | enemies | ally | allies | self | down (a fallen family member)
// dmg: { pow, phys, hits (-3 = 1..3), rand (each hit picks a random enemy), pierce }
// heal: { pow (x mag), flat, pct (of max hp), revive }   q: [quality metal, chance], qn: stacks
// buff / buff2: { key, turns, v } on the targets   debuff: { key, turns } on enemies   special: handled in code
const SKILLS = {
  jeff: [
    { id: 'shieldbash', name: '盾擊', lv: 1, mp: 5, target: 'enemy', fx: 'melee', dmg: { pow: 1.45, phys: true }, desc: '用盾牌猛撞一個敵人' },
    { id: 'roar', name: '怒吼', lv: 8, mp: 4, target: 'self', fx: 'roar', buff: { key: 'taunt', turns: 2 }, buff2: { key: 'def', turns: 2, v: 1.4 }, desc: '吸引全部攻擊兩回合，防禦提升' },
    { id: 'hammer', name: '重錘', lv: 16, mp: 9, target: 'enemy', fx: 'melee', dmg: { pow: 2.2, phys: true }, q: ['emberiron', 0.5], desc: '高高舉起盾牌往下砸（威力 2.2，可能破甲）' },
    { id: 'cover', name: '守護', lv: 24, mp: 7, target: 'ally', fx: 'roar', buff: { key: 'cover', turns: 2 }, desc: '兩回合內替一位家人挨打' },
    { id: 'ironwall', name: '鐵壁挑釁', metal: 'emberiron', lv: 1, mp: 0, target: 'enemy', fx: 'melee', dmg: { pow: 1.5, phys: true }, special: 'ironwall', desc: '重擊並挑釁，家人這回合受到的傷害減半' },
    { id: 'counter', name: '熔鐵反擊', metal: 'emberiron', lv: 6, mp: 3, target: 'self', fx: 'roar', buff: { key: 'counter', turns: 2 }, buff2: { key: 'taunt', turns: 2 }, desc: '兩回合內被打就用燒紅的盾反擊' },
    { id: 'ironhill', name: '鐵山', metal: 'emberiron', lv: 14, mp: 6, target: 'allies', fx: 'roar', buff: { key: 'def', turns: 3, v: 1.5 }, desc: '全家防禦提升三回合' },
    { id: 'endure', name: '不倒', metal: 'emberiron', lv: 22, mp: 8, target: 'allies', fx: 'roar', buff: { key: 'endure', turns: 3 }, desc: '三回合內，全家受到致命一擊時會撐住 1 點生命' },
    { id: 'quake', name: '震地', metal: 'thundercobalt', lv: 1, mp: 0, target: 'enemies', fx: 'quake', dmg: { pow: 1.15, phys: true }, q: ['thundercobalt', 0.35], desc: '大盾砸地，震傷全部敵人，可能暈眩' },
    { id: 'thrust', name: '雷霆突', metal: 'thundercobalt', lv: 5, mp: 3, target: 'enemy', fx: 'melee', dmg: { pow: 2.2, phys: true }, q: ['thundercobalt', 0.5], desc: '帶著雷光的衝撞（威力 2.2，可能暈眩）' },
    { id: 'chainbolt', name: '連雷', metal: 'thundercobalt', lv: 12, mp: 6, target: 'enemies', fx: 'bolt', dmg: { pow: 0.95, phys: true, hits: 3, rand: true }, q: ['thundercobalt', 0.25], desc: '三道雷打隨機敵人' },
    { id: 'skybolt', name: '天雷落', metal: 'thundercobalt', lv: 20, mp: 10, target: 'enemies', fx: 'bolt', dmg: { pow: 1.8, phys: true }, q: ['thundercobalt', 0.45], desc: '召來天雷打全部敵人' },
    { id: 'smithmoss', name: '鐵匠的苔', metal: 'mossgold', lv: 1, mp: 4, target: 'self', fx: 'heal', heal: { pct: 0.35 }, buff: { key: 'regen', turns: 3, v: 0.08 }, desc: '用苔金把自己的傷口「焊」起來：回復 35%＋持續回復' },
    { id: 'frostbash', name: '冰盾擊', metal: 'frostnickel', lv: 1, mp: 4, target: 'enemy', fx: 'melee', dmg: { pow: 1.7, phys: true }, q: ['frostnickel', 0.6], desc: '結冰的盾牌一擊（可能凍結）' },
    { id: 'shadeshield', name: '影盾', metal: 'nighttin', lv: 1, mp: 5, target: 'allies', fx: 'shadow', buff: { key: 'evade', turns: 2, v: 0.35 }, desc: '盾牌的影子罩住全家：兩回合閃避提升' },
  ],
  erin: [
    { id: 'herb', name: '草藥', lv: 1, mp: 6, target: 'ally', fx: 'heal', heal: { pow: 2.4, flat: 10 }, desc: '替一位家人治療' },
    { id: 'vial', name: '藥瓶', lv: 6, mp: 5, target: 'ally', fx: 'heal', heal: { pow: 1.2, flat: 6 }, rust: -2, desc: '小治療，並退掉 2 格鏽痕' },
    { id: 'herbs', name: '群藥', lv: 12, mp: 14, target: 'allies', fx: 'heal', heal: { pow: 1.7, flat: 10 }, desc: '治療全家' },
    { id: 'dew', name: '苔露', lv: 18, mp: 16, target: 'down', fx: 'heal', heal: { revive: 0.5 }, desc: '扶起一位倒下的家人（回復一半）' },
    { id: 'sprout', name: '春芽', metal: 'mossgold', lv: 1, mp: 0, target: 'allies', fx: 'heal', heal: { pow: 1.9, flat: 8, revive: 0.35 }, desc: '治療全家，倒下的人也能站起來' },
    { id: 'mossmail', name: '苔鎧', metal: 'mossgold', lv: 7, mp: 4, target: 'allies', fx: 'heal', buff: { key: 'regen', turns: 3, v: 0.07 }, buff2: { key: 'def', turns: 3, v: 1.25 }, desc: '全家持續回復＋防禦提升三回合' },
    { id: 'bloom', name: '百花', metal: 'mossgold', lv: 15, mp: 10, target: 'allies', fx: 'heal', heal: { pct: 0.7, revive: 0.5 }, desc: '全家回復 70%，倒下的人也能站起來' },
    { id: 'lifetree', name: '生命之樹', metal: 'mossgold', lv: 24, mp: 16, target: 'allies', fx: 'heal', heal: { pct: 1, revive: 0.8 }, buff: { key: 'regen', turns: 3, v: 0.1 }, rust: -2, desc: '全家完全回復、持續回復、鏽痕 -2' },
    { id: 'lullaby', name: '安眠曲', metal: 'moonbismuth', lv: 1, mp: 0, target: 'enemies', fx: 'song', q: ['moonbismuth', 0.7], rustAll: -1, desc: '讓敵人睡著，也替全家退掉 1 格鏽痕' },
    { id: 'moonveil', name: '月光紗', metal: 'moonbismuth', lv: 5, mp: 3, target: 'enemies', fx: 'song', debuff: { key: 'atkdn', turns: 3 }, desc: '全體敵人攻擊下降三回合' },
    { id: 'calm', name: '靜心', metal: 'moonbismuth', lv: 11, mp: 6, target: 'allies', fx: 'song', rust: -3, desc: '全家鏽痕 -3，解除金屬熱' },
    { id: 'moondream', name: '月下夢', metal: 'moonbismuth', lv: 20, mp: 12, target: 'enemies', fx: 'song', dmg: { pow: 0.8 }, q: ['moonbismuth', 0.9], desc: '月光打全體，幾乎一定會睡著' },
    { id: 'mothershield', name: '母親的盾', metal: 'emberiron', lv: 1, mp: 5, target: 'ally', fx: 'roar', buff: { key: 'barrier', turns: 3 }, desc: '下一次受到的傷害變成 0（三回合內）' },
    { id: 'starheal', name: '星光療', metal: 'starsilver', lv: 1, mp: 6, target: 'ally', fx: 'heal', heal: { pow: 2.2, flat: 10 }, special: 'starheal', desc: '治療一位家人，同時用星光打一個敵人' },
    { id: 'vialbot', name: '藥瓶小兵', metal: 'rustcopper', lv: 1, mp: 6, target: 'self', fx: 'summon', toy: { kind: 'heal', turns: 3 }, desc: '藥瓶活過來，三回合每回合治療最虛弱的家人' },
  ],
  josh: [
    { id: 'lightball', name: '光彈', lv: 1, mp: 4, target: 'enemy', fx: 'shot', dmg: { pow: 1.1 }, desc: '射出一顆光彈（魔法 1.1）' },
    { id: 'pagewind', name: '書頁風', lv: 6, mp: 8, target: 'enemies', fx: 'wind', dmg: { pow: 0.85 }, desc: '翻開書，書頁變成風刃打全體' },
    { id: 'focus', name: '專注', lv: 12, mp: 5, target: 'self', fx: 'roar', buff: { key: 'mag', turns: 3, v: 1.35 }, desc: '魔力提升三回合' },
    { id: 'meteor', name: '流星雨', lv: 22, mp: 20, target: 'enemies', fx: 'meteor', dmg: { pow: 1.6 }, desc: '小小的流星落下，打全體' },
    { id: 'stararrow', name: '星光箭', metal: 'starsilver', lv: 1, mp: 0, target: 'enemy', fx: 'arrow', dmg: { pow: 2.4 }, desc: '凝聚星光，一箭重創（魔法 2.4）' },
    { id: 'starmark', name: '星標', metal: 'starsilver', lv: 5, mp: 2, target: 'enemy', fx: 'shot', dmg: { pow: 1.0 }, q: ['starsilver', 1], desc: '打中的敵人被標記：下一個家人打它必定會心 ×1.5' },
    { id: 'galaxy', name: '星河', metal: 'starsilver', lv: 13, mp: 7, target: 'enemies', fx: 'meteor', dmg: { pow: 1.5 }, desc: '一整條星河打全體' },
    { id: 'sirius', name: '天狼', metal: 'starsilver', lv: 21, mp: 12, target: 'enemy', fx: 'arrow', dmg: { pow: 3.6, pierce: true }, desc: '最亮的那顆星：無視防禦的一箭（3.6）' },
    { id: 'frostbloom', name: '霜華', metal: 'frostnickel', lv: 1, mp: 0, target: 'enemies', fx: 'ice', dmg: { pow: 1.25 }, q: ['frostnickel', 0.35], desc: '冰晶綻放，傷害全部敵人並可能凍住' },
    { id: 'icicle', name: '冰錐', metal: 'frostnickel', lv: 6, mp: 3, target: 'enemy', fx: 'ice', dmg: { pow: 1.8 }, q: ['frostnickel', 0.6], desc: '冰錐刺穿一個敵人（很容易凍住）' },
    { id: 'timefreeze', name: '時凍', metal: 'frostnickel', lv: 14, mp: 10, target: 'enemies', fx: 'ice', q: ['frostnickel', 0.75], desc: '把時間凍慢：全體敵人很可能被凍住' },
    { id: 'zero', name: '絕對零度', metal: 'frostnickel', lv: 23, mp: 14, target: 'enemies', fx: 'ice', dmg: { pow: 2.0 }, q: ['frostnickel', 0.6], desc: '萬物靜止的寒冷（2.0），很容易凍住' },
    { id: 'bookbot', name: '書本小兵', metal: 'rustcopper', lv: 1, mp: 6, target: 'self', fx: 'summon', toy: { kind: 'hit', turns: 3, pow: 0.9 }, desc: '最愛的書長出腳，三回合幫忙打' },
    { id: 'boltball', name: '雷光彈', metal: 'thundercobalt', lv: 1, mp: 4, target: 'enemy', fx: 'bolt', dmg: { pow: 2.0 }, q: ['thundercobalt', 0.45], desc: '帶電的光彈（2.0，可能暈眩）' },
    { id: 'bedtime', name: '晚安故事', metal: 'moonbismuth', lv: 1, mp: 5, target: 'enemy', fx: 'song', q: ['moonbismuth', 0.95], desc: '念一個很無聊的故事：敵人幾乎一定睡著' },
  ],
  jasper: [
    { id: 'gear', name: '丟齒輪', lv: 1, mp: 4, target: 'enemy', fx: 'gear', dmg: { pow: 0.62, hits: -3 }, desc: '丟出口袋裡的齒輪，打 1～3 下' },
    { id: 'sling', name: '彈弓', lv: 5, mp: 4, target: 'enemy', fx: 'gear', dmg: { pow: 1.35, phys: true }, desc: '彈弓打得又準又痛' },
    { id: 'pocket', name: '口袋寶物', lv: 10, mp: 6, target: 'self', fx: 'roar', special: 'pocket', desc: '從口袋掏出隨便一個東西……會發生什麼呢？' },
    { id: 'repair', name: '玩具修理', lv: 18, mp: 8, target: 'allies', fx: 'heal', heal: { pow: 1.0, flat: 10 }, special: 'repair', desc: '修玩具也修家人：全家回復，召喚物延長兩回合' },
    { id: 'toyarmy', name: '玩具大軍', metal: 'rustcopper', lv: 1, mp: 0, target: 'enemies', fx: 'army', dmg: { pow: 0.55, hits: 5, rand: true }, desc: '玩具們一起衝鋒，隨機打 5 下' },
    { id: 'windup', name: '發條加速', metal: 'rustcopper', lv: 6, mp: 3, target: 'self', fx: 'summon', special: 'windup', desc: '幫發條青蛙上緊發條：青蛙馬上連跳兩次' },
    { id: 'junkgiant', name: '廢鐵巨人', metal: 'rustcopper', lv: 14, mp: 10, target: 'self', fx: 'summon', toy: { kind: 'giant', turns: 3, pow: 1.6 }, desc: '廢鐵組成巨人，三回合每回合重擊' },
    { id: 'rusttide', name: '鏽之潮', metal: 'rustcopper', lv: 22, mp: 12, target: 'enemies', fx: 'army', dmg: { pow: 1.2 }, q: ['rustcopper', 1], qn: 3, desc: '鏽之潮淹過全體（1.2）＋鏽蝕 3 層' },
    { id: 'shadowbite', name: '影襲', metal: 'nighttin', lv: 1, mp: 0, target: 'enemy', fx: 'dog', dmg: { pow: 1.9 }, desc: '影犬撲咬一個敵人（魔法 1.9）' },
    { id: 'shadowclone', name: '影分身', metal: 'nighttin', lv: 7, mp: 4, target: 'allies', fx: 'shadow', buff: { key: 'evade', turns: 2, v: 0.4 }, desc: '每個人身邊都多了一個影子：兩回合閃避提升' },
    { id: 'howl', name: '影犬咆哮', metal: 'nighttin', lv: 13, mp: 6, target: 'enemies', fx: 'dog', dmg: { pow: 0.9 }, q: ['nighttin', 0.8], desc: '影犬咆哮（0.9），敵人很容易被致盲' },
    { id: 'nightking', name: '夜之王', metal: 'nighttin', lv: 21, mp: 12, target: 'enemies', fx: 'dog', dmg: { pow: 0.95, hits: 5, rand: true }, desc: '影犬變得好大好大，連咬 5 下' },
    { id: 'stickers', name: '星星貼紙', metal: 'starsilver', lv: 1, mp: 5, target: 'enemies', fx: 'shot', q: ['starsilver', 1], desc: '在每個敵人身上貼星星：全體標記' },
    { id: 'cradle', name: '搖籃', metal: 'moonbismuth', lv: 1, mp: 5, target: 'ally', fx: 'song', heal: { pow: 1.6, flat: 8 }, rust: -1, desc: '哼著媽媽的歌：治療一位家人、鏽痕 -1' },
    { id: 'ironfrog', name: '鐵皮青蛙', metal: 'emberiron', lv: 1, mp: 5, target: 'self', fx: 'summon', special: 'ironfrog', desc: '青蛙長出鐵皮：兩回合替全家擋下一半的攻擊' },
  ],
};

// ---------------------------------------------------------------- team links (two people) and family combos (all four)
const LINKS = [
  { id: 'icebolt', name: '冰雷碎', a: ['josh', 'frostnickel'], b: ['jeff', 'thundercobalt'], ch: 2, desc: 'Josh 把全體凍住，Jeff 一錘全部敲碎' },
  { id: 'ironmoss', name: '鐵與苔', a: ['jeff', 'emberiron'], b: ['erin', 'mossgold'], ch: 2, desc: '全家護盾＋回復一半＋扶起倒下的人' },
  { id: 'frogknight', name: '青蛙騎士', a: ['jasper', 'rustcopper'], b: ['jeff', 'emberiron'], ch: 3, desc: 'Jeff 騎上巨大青蛙：挑釁＋單體巨擊＋全家護盾' },
  { id: 'shadowstar', name: '影星', a: ['jasper', 'nighttin'], b: ['josh', 'starsilver'], ch: 3, desc: '星光照出影子：全體標記＋三段影擊' },
  { id: 'goodnight', name: '晚安曲', a: ['erin', 'moonbismuth'], b: ['jasper', 'nighttin'], ch: 4, desc: '全體睡眠，影犬一個一個咬（必定會心）' },
  { id: 'starsprout', name: '星芽', a: ['erin', 'mossgold'], b: ['josh', 'starsilver'], ch: 4, desc: '全家回復一半＋星光打全體' },
];
const COMBOS = [
  { id: 'dinner', name: '晚餐時間', ch: 1, desc: '全家一起出手！傷害全部敵人、全家回復一半生命' },
  { id: 'portrait', name: '全家福', ch: 2, desc: '喀嚓！全家完全回復、鏽痕歸零、攻防魔力提升三回合' },
  { id: 'parade', name: '夜市大遊行', ch: 3, desc: '八種金屬輪流出場：八段攻擊，每段都帶那種金屬的「質」' },
  { id: 'scarf', name: '暖暖圍巾', ch: 4, desc: '大家擠在同一條圍巾裡：三回合幾乎不受傷，被打就反擊' },
  { id: 'emberchild', name: '燼星之子', ch: 5, desc: '墜星的光從孩子們身上亮起：毀天滅地的一擊' },
];

// ---------------------------------------------------------------- items (no equipment; coins buy these)
const ITEMS = {
  herb:    { name: '藥草',     price: 12, target: 'ally', desc: '回復一位家人 60 生命', use: { heal: 60 } },
  bigherb: { name: '大藥草',   price: 45, target: 'ally', desc: '回復一位家人 220 生命', use: { heal: 220 } },
  tea:     { name: '精神茶',   price: 30, target: 'ally', desc: '回復一位家人 25 精神', use: { mp: 25 } },
  candy:   { name: '去鏽糖',   price: 25, target: 'ally', desc: '退掉 3 格鏽痕（阿嬤說很難吃）', use: { rust: -3 } },
  dew:     { name: '苔金露',   price: 80, target: 'down', desc: '扶起一位倒下的家人，回復一半', use: { revive: 0.5 } },
  bread:   { name: '湯姆的麵包', price: 0, target: 'allies', desc: '全家回復 40%（形狀很奇怪）', use: { pct: 0.4 } },
};
const FLAKE_PRICE = 40;   // one metal flake at a shop

// ---------------------------------------------------------------- enemies
// level drives the stats; weak / res: metals whose quality hurts x1.5 / x0.5.
// moves: [name, kind, power, weight, extra]
// kind: hit | all | multi | rust | summon | kids | drain | heal | buff | sleep | blind | steal
function EN(name, lv, o = {}) {
  const b = !!o.boss;
  return {
    name, lv, scale: o.scale || 2.6, fly: o.fly || 0, boss: b,
    hp: Math.round((o.hp || 1) * (30 + 8 * lv) * (b ? 9 : 1)),
    atk: Math.round((o.atk || 1) * (9 + 2.3 * lv) * (b ? 1.1 : 1)),
    def: Math.round((o.def || 1) * (3 + 1.3 * lv)),
    spd: Math.round((o.spd || 1) * (6 + 0.45 * lv)),
    exp: Math.round((o.exp || 1) * (6 + 5 * lv) * (b ? 8 : 1)),
    coins: Math.round((o.coins || 1) * (4 + 2.5 * lv) * (b ? 6 : 1)),
    weak: o.weak || [], res: o.res || [],
    moves: o.moves || [['撞擊', 'hit', 1.0, 3]],
    drop: o.drop || null, mech: o.mech || null,
  };
}
const ENEMIES = {
  // ---- chapter 1: 灰風鎮與礦坑 (lv 1-6)
  coal_slime:   EN('煤灰史萊姆', 1, { hp: 1.1, weak: ['frostnickel'], res: ['emberiron'], moves: [['撞擊', 'hit', 1.0, 3], ['煤灰噴', 'blind', 0.5, 1]] }),
  mine_rat:     EN('礦坑鼠', 1, { spd: 1.6, hp: 0.8, scale: 2.4, weak: ['thundercobalt'], moves: [['咬', 'hit', 1.0, 3], ['連咬', 'multi', 0.6, 1]] }),
  rust_bat:     EN('鏽蝕蝙蝠', 2, { fly: 40, spd: 1.8, hp: 0.8, weak: ['starsilver', 'thundercobalt'], res: ['rustcopper'], moves: [['鏽咬', 'rust', 1.0, 2], ['俯衝', 'hit', 1.1, 1]] }),
  lamp_wisp:    EN('礦燈鬼火', 2, { fly: 30, weak: ['frostnickel', 'moonbismuth'], res: ['starsilver'], moves: [['鬼火', 'all', 0.6, 2], ['吸光', 'drain', 1.0, 1]] }),
  rubble_lizard:EN('碎石蜥蜴', 3, { def: 1.4, weak: ['thundercobalt', 'emberiron'], moves: [['甩尾', 'hit', 1.1, 3], ['碎石雨', 'all', 0.55, 1]] }),
  tin_beetle:   EN('鐵皮甲蟲', 3, { hp: 1.5, def: 2.2, spd: 0.6, weak: ['rustcopper', 'thundercobalt'], res: ['emberiron', 'starsilver'], moves: [['頭槌', 'hit', 1.25, 1]] }),
  patrol:       EN('帝國巡查兵', 4, { hp: 1.6, atk: 1.1, scale: 2.7, weak: ['moonbismuth'], moves: [['長槍突刺', 'hit', 1.2, 2], ['收爐令', 'kids', 1.0, 1]] }),
  rat_king:     EN('礦坑鼠王', 4, { boss: true, hp: 0.62, scale: 2.5, weak: ['thundercobalt', 'moonbismuth'], moves: [['鼠群衝鋒', 'all', 0.7, 2], ['王之撕咬', 'hit', 1.6, 2], ['呼叫鼠群', 'summon', 0, 1, 'mine_rat']] }),
  furnace_guardian: EN('礦坑熔爐守衛', 6, { boss: true, hp: 0.85, scale: 2.9, weak: ['frostnickel', 'moonbismuth'], res: ['emberiron'], mech: 'furnace', moves: [['鐵臂重擊', 'hit', 1.7, 3], ['熔爐吐息', 'all', 0.85, 2], ['鏽火', 'rust', 1.1, 1]] }),

  // ---- chapter 2: 銅鈴麥原 (lv 6-13)
  scarecrow:    EN('稻草人', 6, { scale: 2.7, weak: ['emberiron', 'thundercobalt'], res: ['moonbismuth'], moves: [['稻草鞭', 'hit', 1.0, 3], ['嚇人！', 'blind', 0.5, 1]] }),
  wheat_fox:    EN('麥穗狐', 7, { spd: 1.6, weak: ['frostnickel'], moves: [['麥芒咬', 'multi', 0.65, 3], ['狐火', 'all', 0.5, 1]] }),
  mill_moth:    EN('風車蛾', 7, { fly: 40, hp: 0.8, weak: ['starsilver', 'emberiron'], moves: [['鱗粉', 'sleep', 0.4, 2], ['撲翅', 'hit', 1.0, 2]] }),
  moss_snail:   EN('金苔蝸牛', 8, { hp: 1.5, def: 2.0, spd: 0.5, weak: ['rustcopper', 'thundercobalt'], res: ['mossgold'], moves: [['黏液', 'hit', 0.9, 2], ['苔金殼', 'heal', 0.3, 1]] }),
  cheese_mouse: EN('發霉起司鼠', 9, { spd: 1.4, weak: ['emberiron', 'starsilver'], moves: [['臭臭攻擊', 'rust', 0.9, 2], ['啃', 'hit', 1.0, 2]] }),
  mouse_knight: EN('田鼠騎士', 10, { hp: 1.3, atk: 1.1, def: 1.4, weak: ['moonbismuth', 'nighttin'], moves: [['騎士突刺', 'hit', 1.3, 3], ['為了起司！', 'buff', 0, 1]] }),
  wheat_serpent:EN('麥浪蛇', 11, { hp: 1.3, weak: ['frostnickel', 'emberiron'], moves: [['纏繞', 'hit', 1.2, 2], ['麥浪', 'all', 0.7, 2]] }),
  crow_thief:   EN('麥田大烏鴉', 9, { boss: true, hp: 0.6, fly: 30, scale: 2.6, weak: ['starsilver', 'thundercobalt'], res: ['nighttin'], mech: 'crow', moves: [['啄', 'multi', 0.8, 3], ['羽毛風暴', 'all', 0.75, 2], ['亮晶晶！', 'steal', 0, 1]] }),
  straw_reaper: EN('稻草收割者', 13, { boss: true, hp: 0.85, scale: 2.9, weak: ['emberiron', 'frostnickel'], res: ['mossgold'], mech: 'reaper', moves: [['收割', 'all', 0.9, 3], ['苔鐮', 'rust', 1.3, 2]] }),

  // ---- chapter 3: 齒輪夜市城 (lv 13-21)
  clock_soldier:EN('發條士兵', 13, { def: 1.3, weak: ['rustcopper', 'thundercobalt'], res: ['emberiron'], moves: [['刺刀', 'hit', 1.1, 3], ['齊步走', 'multi', 0.6, 1]] }),
  marionette:   EN('斷線木偶', 14, { spd: 1.4, weak: ['starsilver', 'emberiron'], moves: [['亂舞', 'multi', 0.65, 2], ['拉線', 'sleep', 0.4, 1]] }),
  box_clown:    EN('跳跳箱小丑', 15, { weak: ['frostnickel', 'nighttin'], moves: [['彈簧拳', 'hit', 1.3, 2], ['驚嚇盒', 'blind', 0.6, 1], ['笑聲', 'all', 0.6, 1]] }),
  block_golem:  EN('積木魔像', 16, { hp: 1.7, def: 2.0, spd: 0.5, weak: ['thundercobalt', 'rustcopper'], res: ['emberiron', 'frostnickel'], moves: [['積木砸', 'hit', 1.4, 2], ['重新組合', 'heal', 0.2, 1]] }),
  music_box:    EN('走音八音盒', 17, { weak: ['emberiron', 'thundercobalt'], res: ['moonbismuth'], moves: [['走音曲', 'all', 0.65, 2], ['催眠旋律', 'sleep', 0.5, 2]] }),
  lanterns:     EN('紙燈籠群', 18, { fly: 30, hp: 0.9, weak: ['frostnickel', 'nighttin'], res: ['starsilver'], moves: [['燈火', 'all', 0.6, 2], ['燃燒', 'rust', 1.0, 1]] }),
  carousel_horse:EN('壞掉的旋轉木馬', 19, { hp: 1.4, spd: 1.3, weak: ['frostnickel', 'moonbismuth'], moves: [['衝撞', 'hit', 1.3, 2], ['轉圈圈', 'all', 0.7, 2]] }),
  spin_top:     EN('陀螺兵', 14, { spd: 1.6, weak: ['rustcopper', 'nighttin'], moves: [['旋轉斬', 'multi', 0.6, 3], ['轉暈你', 'blind', 0.5, 1]] }),
  tin_dog:      EN('發條鐵皮狗', 14, { spd: 1.3, weak: ['rustcopper', 'thundercobalt'], res: ['emberiron'], moves: [['鐵牙', 'hit', 1.2, 3], ['汪汪汪', 'all', 0.5, 1]] }),
  shadow_puppet:EN('皮影將軍', 16, { weak: ['starsilver', 'emberiron'], res: ['nighttin'], moves: [['影刀', 'hit', 1.3, 2], ['燈後一閃', 'blind', 0.6, 1], ['戲台亂舞', 'multi', 0.6, 1]] }),
  tumbler:      EN('不倒翁', 15, { hp: 1.5, def: 1.8, spd: 0.6, weak: ['thundercobalt', 'moonbismuth'], res: ['emberiron'], moves: [['搖搖撞', 'hit', 1.2, 2], ['站起來', 'heal', 0.25, 1]] }),
  riddle_fox:   EN('燈謎狐', 17, { spd: 1.4, weak: ['starsilver', 'frostnickel'], res: ['moonbismuth'], moves: [['猜猜看', 'sleep', 0.5, 1], ['狐火', 'all', 0.65, 2], ['偷金屬', 'steal', 0, 1]] }),
  sugar_dragon: EN('吹糖小龍', 16, { fly: 25, weak: ['emberiron', 'thundercobalt'], res: ['frostnickel'], moves: [['黏黏糖', 'hit', 1.1, 2], ['焦糖吐息', 'rust', 1.0, 2]] }),
  kite_swallow: EN('紙鳶燕', 15, { fly: 40, hp: 0.8, spd: 1.8, weak: ['frostnickel', 'emberiron'], moves: [['俯衝', 'hit', 1.2, 2], ['風箏線', 'multi', 0.55, 2]] }),
  ticket_imp:   EN('彩券小鬼', 13, { hp: 0.7, spd: 1.7, coins: 3, weak: ['starsilver', 'nighttin'], moves: [['撒紙花', 'blind', 0.5, 2], ['摸口袋', 'steal', 0, 1], ['頭獎！', 'hit', 1.4, 1]] }),
  lantern_dragon:EN('夜市紙龍燈', 18, { boss: true, hp: 0.65, fly: 20, scale: 2.7, weak: ['frostnickel', 'nighttin'], res: ['starsilver', 'emberiron'], mech: 'dragon', moves: [['龍火', 'all', 0.85, 3], ['紙龍咬', 'hit', 1.5, 2], ['燈籠分身', 'summon', 0, 1, 'lanterns']] }),
  puppet_king:  EN('發條傀儡王', 21, { boss: true, hp: 0.85, scale: 2.9, weak: ['starsilver', 'rustcopper'], res: ['moonbismuth'], mech: 'puppet', moves: [['操線', 'sleep', 0.6, 2], ['王之發條拳', 'hit', 1.7, 3], ['齒輪風暴', 'all', 0.9, 2], ['叫來士兵', 'summon', 0, 1, 'clock_soldier']] }),

  // ---- chapter 4: 霜信森林 (lv 21-29)
  snow_letter:  EN('雪信封', 21, { fly: 30, hp: 0.9, weak: ['emberiron', 'starsilver'], res: ['frostnickel'], moves: [['紙割', 'multi', 0.6, 3], ['冷冷的字', 'sleep', 0.4, 1]] }),
  ink_wolf:     EN('墨水狼', 22, { spd: 1.5, weak: ['starsilver', 'mossgold'], res: ['nighttin'], moves: [['墨牙', 'hit', 1.2, 3], ['墨水潑', 'blind', 0.6, 1]] }),
  ice_deer:     EN('冰燈鹿', 23, { weak: ['emberiron', 'thundercobalt'], res: ['frostnickel'], moves: [['冰角', 'hit', 1.2, 2], ['寒光', 'all', 0.7, 2]] }),
  postbox:      EN('空郵筒', 24, { hp: 1.6, def: 2.0, spd: 0.5, weak: ['rustcopper', 'thundercobalt'], res: ['emberiron'], moves: [['吞信', 'drain', 1.1, 2], ['郵戳', 'hit', 1.3, 2]] }),
  snowman:      EN('雪人守衛', 25, { hp: 1.5, atk: 1.1, weak: ['emberiron', 'mossgold'], res: ['frostnickel'], moves: [['雪球', 'all', 0.7, 2], ['大雪拳', 'hit', 1.4, 2]] }),
  photo_spirit: EN('褪色的照片精', 26, { fly: 30, weak: ['starsilver', 'moonbismuth'], res: ['nighttin'], moves: [['回憶閃光', 'blind', 0.6, 2], ['褪色', 'rust', 1.0, 2]] }),
  frost_owl:    EN('霜鎳貓頭鷹', 27, { fly: 40, spd: 1.5, weak: ['emberiron', 'thundercobalt'], res: ['frostnickel'], moves: [['冰羽', 'all', 0.7, 2], ['夜襲', 'hit', 1.3, 2]] }),
  frost_hare:   EN('霜毛兔', 21, { spd: 1.8, hp: 0.8, weak: ['emberiron', 'thundercobalt'], res: ['frostnickel'], moves: [['冰兔踢', 'multi', 0.6, 3], ['雪花眼', 'blind', 0.5, 1]] }),
  wax_seal:     EN('封蠟怪', 22, { hp: 1.3, weak: ['frostnickel', 'starsilver'], res: ['emberiron'], moves: [['封口', 'sleep', 0.5, 2], ['熱蠟', 'rust', 1.0, 2]] }),
  stamp_bug:    EN('郵票蟲', 23, { def: 1.6, weak: ['emberiron', 'rustcopper'], moves: [['蓋章', 'hit', 1.3, 3], ['齒孔咬', 'multi', 0.6, 1]] }),
  umbrella:     EN('破紙傘', 24, { spd: 1.2, weak: ['emberiron', 'thundercobalt'], res: ['frostnickel'], moves: [['傘骨戳', 'hit', 1.3, 2], ['落雪', 'all', 0.7, 2]] }),
  ink_crow:     EN('墨鴉', 25, { fly: 40, spd: 1.5, weak: ['starsilver', 'mossgold'], res: ['nighttin'], moves: [['墨羽', 'all', 0.65, 2], ['啄字', 'hit', 1.2, 2], ['墨點', 'blind', 0.6, 1]] }),
  icicle_bat:   EN('冰柱蝙蝠', 21, { fly: 40, hp: 0.8, spd: 1.6, weak: ['emberiron', 'thundercobalt'], res: ['frostnickel'], moves: [['冰柱落', 'multi', 0.6, 3], ['超音波', 'sleep', 0.4, 1]] }),
  snow_mole:    EN('雪地鼴鼠', 21, { def: 1.4, weak: ['emberiron', 'mossgold'], moves: [['鑽地撞', 'hit', 1.2, 3], ['雪花噴', 'blind', 0.5, 1]] }),
  mitten:       EN('咬人手套', 22, { spd: 1.3, weak: ['emberiron', 'starsilver'], moves: [['手套咬', 'hit', 1.25, 3], ['拍拍', 'multi', 0.55, 1], ['偷金屬', 'steal', 0, 1]] }),
  pinecone_imp: EN('松果小鬼', 22, { weak: ['emberiron', 'thundercobalt'], res: ['mossgold'], moves: [['松果丟', 'all', 0.6, 2], ['刺刺', 'hit', 1.1, 2]] }),
  aurora_jelly: EN('極光水母', 24, { fly: 40, weak: ['thundercobalt', 'nighttin'], res: ['starsilver'], moves: [['極光觸手', 'multi', 0.6, 2], ['催眠光', 'sleep', 0.5, 2], ['發光', 'heal', 0.2, 1]] }),
  lamp_ghost:   EN('凍燈鬼', 24, { fly: 30, hp: 0.9, weak: ['emberiron', 'starsilver'], res: ['frostnickel'], moves: [['冷光', 'blind', 0.6, 2], ['寒焰', 'all', 0.7, 2]] }),
  yeti_cub:     EN('小雪怪', 23, { hp: 1.6, atk: 1.1, spd: 0.7, weak: ['emberiron', 'moonbismuth'], res: ['frostnickel'], moves: [['大熊抱', 'hit', 1.4, 2], ['打呵欠', 'buff', 0, 1], ['雪崩', 'all', 0.75, 1]] }),
  snowglobe:    EN('雪球魔像', 25, { hp: 1.5, def: 2.0, spd: 0.5, weak: ['thundercobalt', 'rustcopper'], res: ['frostnickel'], moves: [['搖一搖', 'all', 0.7, 2], ['玻璃撞', 'hit', 1.3, 2]] }),
  ink_alpha:    EN('墨水狼王', 26, { boss: true, hp: 0.7, scale: 2.8, weak: ['starsilver', 'mossgold'], res: ['nighttin'], mech: 'inkwolf', moves: [['狼王咬', 'hit', 1.7, 3], ['墨夜', 'blind', 0.7, 2], ['狼嚎', 'summon', 0, 1, 'ink_wolf']] }),
  unsent_letters:EN('未寄之信', 29, { boss: true, hp: 0.9, fly: 20, scale: 2.9, weak: ['emberiron', 'starsilver'], res: ['frostnickel'], mech: 'letters', moves: [['信紙風暴', 'all', 0.9, 3], ['沒說出口的話', 'sleep', 0.7, 2], ['退件', 'hit', 1.6, 2]] }),

  // ---- anywhere
  metalbound:   EN('金屬入骨者', 12, { hp: 1.8, def: 1.6, weak: ['moonbismuth', 'mossgold'], res: ['emberiron'], moves: [['沉重的手', 'hit', 1.4, 3], ['鏽', 'rust', 1.0, 1]] }),
  stardust_sprite: EN('星屑精靈', 10, { fly: 40, hp: 0.6, spd: 2.2, def: 2.5, exp: 6, coins: 4, drop: 'flake', moves: [['閃閃', 'blind', 0.4, 1], ['想逃跑', 'buff', 0, 1]] }),

  // ---- finale: 燼心邊境 (lv 29-35)
  furnace_warden:EN('帝國收爐衛兵', 30, { hp: 1.5, atk: 1.1, def: 1.4, weak: ['moonbismuth', 'nighttin'], moves: [['鎮壓', 'hit', 1.3, 3], ['收爐令', 'kids', 1.1, 1], ['盾陣', 'buff', 0, 1]] }),
  foundry_hound:EN('鑄塔機械犬', 31, { spd: 1.6, weak: ['rustcopper', 'frostnickel'], res: ['emberiron'], moves: [['機械咬', 'multi', 0.7, 3], ['熔渣', 'rust', 1.1, 1]] }),
  slag_beast:   EN('熔渣獸', 31, { hp: 1.8, def: 1.5, spd: 0.7, weak: ['frostnickel', 'mossgold'], res: ['emberiron'], moves: [['熔岩爪', 'hit', 1.5, 3], ['熔渣潑', 'rust', 1.2, 2]] }),
  rust_wraith:  EN('鏽魂', 30, { fly: 30, weak: ['starsilver', 'moonbismuth'], res: ['rustcopper'], moves: [['鏽之手', 'rust', 1.1, 3], ['嘆息', 'sleep', 0.5, 1], ['吸鐵', 'drain', 1.0, 1]] }),
  iron_moth:    EN('鐵翅蛾', 29, { fly: 40, spd: 1.4, weak: ['thundercobalt', 'rustcopper'], res: ['frostnickel'], moves: [['鐵粉', 'all', 0.7, 2], ['燼眼', 'blind', 0.6, 1], ['撲擊', 'hit', 1.2, 2]] }),
  drone:        EN('帝國偵察機', 29, { fly: 40, spd: 1.5, hp: 0.8, weak: ['thundercobalt', 'rustcopper'], res: ['nighttin'], moves: [['紅光掃描', 'blind', 0.6, 2], ['雷射', 'hit', 1.2, 2], ['呼叫支援', 'summon', 0, 1, 'furnace_warden']] }),
  crucible_imp: EN('坩堝小鬼', 29, { weak: ['frostnickel', 'mossgold'], res: ['emberiron'], moves: [['熔鐵潑', 'rust', 1.1, 2], ['火花', 'all', 0.7, 2]] }),
  chain_hound:  EN('鎖鏈獵犬', 30, { spd: 1.5, weak: ['rustcopper', 'thundercobalt'], res: ['emberiron'], moves: [['鎖鏈纏', 'sleep', 0.5, 1], ['鐵咬', 'multi', 0.7, 3]] }),
  ember_golem:  EN('燼爐魔像', 32, { hp: 2.0, def: 1.8, spd: 0.5, weak: ['frostnickel', 'rustcopper'], res: ['emberiron', 'thundercobalt'], moves: [['熔爐拳', 'hit', 1.6, 3], ['爐心爆', 'all', 0.9, 1], ['添煤', 'heal', 0.2, 1]] }),
  slag_slug:    EN('熔渣蛞蝓', 29, { hp: 1.4, spd: 0.4, weak: ['frostnickel', 'moonbismuth'], moves: [['熔渣黏', 'rust', 1.0, 3], ['慢慢爬', 'buff', 0, 1]] }),
  crossbowman:  EN('帝國弩手', 31, { atk: 1.1, weak: ['nighttin', 'moonbismuth'], moves: [['鐵弩', 'hit', 1.4, 3], ['連射', 'multi', 0.65, 2], ['收爐令', 'kids', 1.0, 1]] }),
  meteor_shard: EN('隕星碎片', 33, { fly: 30, weak: ['moonbismuth', 'mossgold'], res: ['starsilver', 'emberiron'], moves: [['燼光', 'all', 0.85, 2], ['碎裂', 'hit', 1.5, 2]] }),
  smoke_wraith: EN('煙魂', 30, { fly: 30, hp: 0.9, spd: 1.3, weak: ['frostnickel', 'starsilver'], res: ['nighttin'], moves: [['濃煙', 'blind', 0.7, 2], ['嗆', 'all', 0.7, 2]] }),
  cage_walker:  EN('收爐巨車', 30, { boss: true, hp: 0.8, scale: 2.8, weak: ['rustcopper', 'thundercobalt'], res: ['emberiron', 'frostnickel'], mech: 'cage', moves: [['鐵爪抓', 'hit', 1.6, 3], ['收爐令', 'kids', 1.3, 2], ['蒸氣噴', 'all', 0.85, 2], ['放出衛兵', 'summon', 0, 1, 'furnace_warden']] }),
  vahl_bound:   EN('金屬入骨的瓦爾', 35, { boss: true, hp: 0.75, scale: 2.9, mech: 'bound', moves: [['鐵爪', 'hit', 1.6, 3], ['燼晶爆', 'all', 0.95, 2], ['金屬在哭', 'rust', 1.1, 2]] }),
  vahl:         EN('收爐官・瓦爾', 34, { boss: true, hp: 1.0, scale: 2.8, mech: 'vahl', moves: [['鐵冠拳', 'hit', 1.8, 3], ['收爐令', 'kids', 1.4, 2], ['熔鑄', 'all', 1.0, 2], ['強燒', 'buff', 0, 1]] }),
};
