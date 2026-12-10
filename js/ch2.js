// 燼星之子 — chapter 2 銅鈴麥原（家）: the windmill farm, the old windmill, the wheat maze and the moss field.
'use strict';
(() => {
  const E = window.EMBER;
  const { MS, CS, R, S, ORDER } = E.FK;
  const MAPS = E.MAPS;
  const sprite = (f, key, x, y, dir, sc = 1) => f.add.sprite(x * MS, y * MS, `n_${key}_rot`, S(dir)).setOrigin(0.5, 0.9).setScale(CS * sc).setDepth(y * MS + 1);
  const tween = (f, cfg) => new Promise((r) => f.tweens.add({ ...cfg, onComplete: r }));
  const faceAll = (f, d) => { for (const h of f.heroes) h.dir = d; f.animate(false); };

  // ---------------------------------------------------------------- 米拉的風車農場
  MAPS.farm = {
    ch: 2, lv: 7, bg: 'bg_map_farm', music: 'mu_farm', musicVol: 0.35, ambient: 0xffd890, start: [266, 496, 'north'],
    walk: [R(238, 0, 300, 150), R(176, 140, 370, 330), R(300, 156, 400, 250), R(196, 320, 336, 512), R(150, 96, 240, 124), R(60, 88, 170, 126), R(150, 280, 200, 312)],
    blocks: [R(234, 252, 276, 292), R(272, 256, 320, 318), R(218, 276, 236, 298), R(128, 118, 252, 238), R(372, 196, 482, 312), R(60, 318, 222, 452), R(318, 318, 462, 452), R(304, 100, 326, 186), R(92, 60, 132, 106)],
    npcs: [
      { key: 'mila', x: 330, y: 214, dir: 'south-west', talk(first) { return TALK.mila.call(this, first); } },
      { key: 'tom', x: 178, y: 300, dir: 'east', talk(first) { return TALK.tom.call(this, first); } },
      { key: 'fu', x: 300, y: 352, dir: 'west', talk(first) { return TALK.fu.call(this, first); } },
    ],
    spots: [
      { key: 'statue', x: 112, y: 114, talk(first) { return TALK.statue.call(this, first); } },
      { key: 'porch', x: 352, y: 240, rest: true, talk(first) { return { lines: first ? [[null, '米拉家的門廊。坐在這裡，可以看到整片麥田。'], ['erin', '在這裡歇一下吧。']] : [['jasper', '風車轉得好慢，好想睡……']] }; } },
    ],
    zones: [
      // the harvest dance, then the crow
      { id: 'dance', rect: R(200, 150, 360, 330), when() { return this.flags.mila && this.flags.tom; }, async run() { await EVENTS.dance.call(this); } },
      // back from the windmill with the necklace: the statue remembers
      { id: 'memory', rect: R(60, 88, 240, 126), when() { return this.flags.crow; }, async run() { await EVENTS.memory.call(this); } },
      // back from the moss field
      { id: 'farewell', rect: R(60, 88, 240, 126), when() { return this.flags.reaper; }, async run() { await EVENTS.farewell.call(this); } },
      { id: 'vahl', rect: R(176, 140, 370, 330), when() { return this.flags.farewell; }, async run() { await EVENTS.vahl.call(this); } },
    ],
    exits: [
      { rect: R(340, 156, 392, 176), to: 'mill', need() { return this.flags.crowstole && !this.flags.crow; },
        async blocked() { if (!this.flags.crowstole) await this.say([['米拉', '風車裡面很亂喔，我爸爸以前的東西都堆在那裡。']]); this.pushBack(0, 12); } },
      { rect: R(238, 0, 300, 14), to: 'wheat', at: [258, 498, 'north'], need() { return this.flags.learned && !this.flags.reaper; },
        async blocked() { await this.say([['jeff', this.flags.reaper ? '麥田深處已經安靜下來了。' : '現在還不是往麥田深處走的時候。']]); this.pushBack(0, 14); } },
    ],
    async intro() {
      await this.say([
        [null, '礦坑的出口，外面是一整片金色的麥田。'],
        [null, '走了一整夜的一家人，在風車旁邊倒成一團。'],
        ['？？？', '……喂。喂！你們是誰？怎麼睡在我家的麥子上？'],
        ['jasper', '（睜開眼睛）……是天使嗎？'],
        ['？？？', '我是米拉。你才是天使咧，滿臉都是煤灰。'],
        ['erin', '對不起……我們從山的那一邊過來，走了一整夜。'],
        ['米拉', '從礦坑那邊？你們是逃出來的吧。……沒關係，這裡的人都不喜歡帝國。'],
        ['米拉', '先來我家。我家的風車最大，你們一看就知道了。'],
      ]);
      E.inv.herb = (E.inv.herb || 0) + 2;
    },
    goal() {
      const f = this.flags;
      if (f.farewell) return '目標：回到村子中央';
      if (f.reaper) return '目標：去看米拉的媽媽（左上的雕像）';
      if (f.learned) return '目標：往北走進麥田深處（苔金田）';
      if (f.crow) return '目標：把項鍊帶去給雕像看看（左上）';
      if (f.crowstole) return '目標：追進風車（米拉家右上）';
      if (!f.mila) return '目標：去找米拉（右上的風車旁）';
      if (!f.tom) return '目標：去麵包店找湯姆叔叔（左邊的石頭房子）';
      return '目標：回到村子中央，豐收舞要開始了';
    },
    auto: [[266, 260], [356, 172], [112, 116], [266, 260], [268, 8]],
  };

  // ---------------------------------------------------------------- the old windmill
  MAPS.mill = {
    ch: 2, lv: 9, bg: 'bg_map_mill', music: 'mu_prologue', musicVol: 0.22, ambient: 0xffd8a0, start: [256, 462, 'north'],
    walk: [R(95, 135, 412, 205), R(28, 190, 130, 400), R(385, 140, 448, 400), R(100, 385, 410, 440), R(222, 400, 292, 482)],
    blocks: [R(20, 190, 100, 256), R(40, 368, 100, 445), R(70, 150, 118, 188), R(326, 128, 370, 165)],
    props: [{ id: 'crow', tex: 'e_crow_thief', x: 256, y: 112, scale: 1.2, hideIf: 'crow', bob: true }],
    spots: [
      { key: 'box', x: 60, y: 300, talk(first) { return first ? { lines: [[null, '一個舊木箱。裡面有米拉爸爸的工具……還有一片亮亮的金屬。'], [null, '得到了雷鈷 ×1、霜鎳 ×1。']], after() { this.give('thundercobalt'); this.give('frostnickel'); } } : { lines: [[null, '空的。']] }; } },
      { key: 'hay', x: 420, y: 300, talk(first) { return first ? { lines: [['jasper', '乾草堆裡有東西在動……'], [null, '是一隻在睡覺的田鼠。牠旁邊有一小袋銅板。'], ['josh', '……這算偷嗎？'], ['erin', '我們留一塊麵包給牠就好。'], [null, '得到 60 銅板。']], after() { E.coins += 60; } } : { lines: [[null, '田鼠在啃麵包，很滿足的樣子。']] }; } },
    ],
    zones: [
      { id: 'crow', rect: R(180, 135, 330, 178), async run() {
        faceAll(this, 'north');
        await this.say([
          ['jasper', '在那裡！上面的鳥巢！'],
          ['麥田大烏鴉', '嘎──！亮晶晶的，全部都是我的！'],
          ['josh', '牠的巢裡全部都是偷來的東西……湯匙、鈕扣、鑰匙……'],
          ['erin', '那條項鍊，是我媽媽留給我唯一的東西。還給我。'],
          ['麥田大烏鴉', '嘎！想要就上來拿啊！'],
          ['jeff', '牠一直飛在高處，普通的打法打不到。'],
          ['josh', '那就用雷，或用星光把牠打下來！'],
        ]);
        const r = await this.fight({ bg: 'mill', music: 'boss', enemies: ['crow_thief', 'cheese_mouse'], half: [
          ['麥田大烏鴉', '嘎……嘎！為什麼！亮晶晶的東西就是要收起來啊！'],
          ['jasper', '我也很喜歡亮晶晶的東西！可是那是媽媽的！'],
        ] });
        void r;
        if (this.props.crow) { this.props.crow.destroy(); this.props.crow = null; }
        await this.say([
          [null, '大烏鴉掉進了自己的巢裡，亮晶晶的東西撒了一地。'],
          ['麥田大烏鴉', '……嘎。'],
          ['jasper', '你一個人收集了好多東西喔。'],
          ['jasper', '……你也是一個人嗎？'],
          ['麥田大烏鴉', '……嘎。'],
          ['jasper', '這個給你。（把口袋裡的一顆玻璃彈珠放進巢裡）這個比項鍊還要亮。'],
          [null, '大烏鴉歪著頭看了很久，然後把項鍊叼起來，放在 Jasper 的手上。'],
          ['erin', '……謝謝你，Jasper。'],
          ['jeff', '走吧。米拉在下面等。'],
          [null, '得到了 Erin 的項鍊。項鍊微微地發著熱。'],
        ]);
        this.flags.crow = 1;
        this.bonusExp(40);
        this.leave('farm', [356, 196, 'south']);
      } },
    ],
    exits: [{ rect: R(222, 474, 292, 482), to: 'farm', at: [356, 196, 'south'] }],
    encounters: { every: [800, 1300], bg: 'mill', table: [['mill_moth', 'cheese_mouse'], ['cheese_mouse', 'cheese_mouse', 'mill_moth'], ['mouse_knight', 'cheese_mouse'], ['mill_moth', 'mill_moth'], ['mouse_knight']] },
    async intro() {
      await this.say([
        [null, '風車的裡面。巨大的齒輪在半空中慢慢地轉著。'],
        ['米拉', '我先說喔，這裡面有老鼠。很大隻的那種。還有穿盔甲的那種。'],
        ['josh', '……穿盔甲的老鼠？'],
        ['米拉', '牠們說自己是騎士，在保護起司。我也聽不懂。'],
        ['米拉', '我在外面等你們。我……我怕高。'],
      ]);
    },
    goal() { return '目標：沿著牆邊繞到上面的鳥巢'; },
    auto: [[60, 300], [110, 170], [420, 300], [400, 170], [256, 160]],
  };

  // ---------------------------------------------------------------- the wheat maze and the moss field
  MAPS.wheat = {
    ch: 2, lv: 13, bg: 'bg_map_wheat', music: 'mu_farm', musicVol: 0.25, ambient: 0xc8f080, start: [258, 498, 'north'],
    walk: [R(215, 440, 300, 512), R(190, 320, 285, 450), R(205, 275, 300, 330), R(150, 240, 225, 300), R(90, 282, 225, 305), R(270, 300, 440, 335), R(420, 200, 486, 335),
      R(240, 190, 300, 280), R(220, 120, 290, 200), R(150, 50, 380, 130), R(40, 360, 120, 450), R(90, 425, 215, 470), R(250, 390, 470, 440)],
    blocks: [R(350, 250, 416, 312), R(112, 226, 152, 282), R(440, 160, 470, 232), R(50, 362, 80, 420)],
    props: [{ id: 'reaper', tex: 'e_straw_reaper', x: 265, y: 84, scale: 1.3, hideIf: 'reaper' }],
    spots: [
      { key: 'well', x: 132, y: 294, talk(first) {
        if (this.flags.seed) return { lines: [[null, '老井。水很冰。']] };
        return { lines: [
          [null, '一口很老的井。井邊的石縫裡，夾著一個小小的布包。'],
          ['erin', '是麥種。……好老的麥種，大概有二十年了吧。布包上縫著一個名字：「阿蓮」。'],
          ['josh', '阿蓮……湯姆叔叔說過，他太太叫阿蓮！'],
          [null, '得到了「阿蓮的麥種」。'],
        ], after() { this.flags.seed = 1; } };
      } },
      { key: 'lamp', x: 262, y: 216, rest: true, talk(first) { return { lines: first ? [[null, '有人在這裡插了一盞風燈。燈下面壓著一張紙條：「給迷路的人──米拉」'], ['jasper', '米拉姐姐好厲害。']] : [['erin', '再休息一下就出發。']] }; } },
    ],
    zones: [
      { id: 'nook', rect: R(420, 236, 486, 300), when() { return this.flags.fuquest; }, async run() {
        await this.say([
          [null, '角落的稻草人……慢慢地轉過頭來。'],
          ['jasper', '牠動了！阿福叔叔說的是真的！'],
          ['jeff', '……而且後面那個，不是稻草人。是人。'],
          ['erin', '金屬入骨了……跟老周一樣。'],
        ]);
        await this.fight({ bg: 'wheat', music: 'boss', enemies: ['metalbound', 'scarecrow', 'scarecrow'] });
        await this.say([
          [null, '倒下的人，手裡緊緊握著一個生鏽的懷錶。'],
          ['erin', '懷錶背面刻著：「阿福，生日快樂。哥。」'],
          ['jeff', '……是阿福的哥哥。'],
          [null, '得到了「生鏽的懷錶」。'],
        ]);
        this.flags.watch = 1;
      } },
      { id: 'reaper', rect: R(150, 50, 380, 112), async run() { await EVENTS.reaper.call(this); } },
    ],
    exits: [{ rect: R(215, 506, 300, 512), to: 'farm', at: [268, 24, 'south'] }],
    encounters: { every: [800, 1400], bg: 'wheat', table() {
      const low = this.lead.spr.y > 300 * MS;
      const t = low
        ? [['scarecrow', 'wheat_fox'], ['wheat_fox', 'wheat_fox'], ['moss_snail', 'scarecrow'], ['mill_moth', 'wheat_fox', 'scarecrow']]
        : [['wheat_serpent', 'moss_snail'], ['wheat_serpent', 'wheat_fox', 'scarecrow'], ['mouse_knight', 'wheat_serpent'], ['moss_snail', 'moss_snail', 'wheat_fox']];
      if (Math.random() < 0.08) return [['stardust_sprite', 'stardust_sprite']];
      return t;
    } },
    async intro() {
      await this.say([
        [null, '麥田深處。越往裡面走，麥子的顏色就越奇怪。'],
        ['josh', '這些麥子……是綠色的，還會發光。'],
        ['erin', '是苔金。燒過頭的苔金，會讓植物一直長、一直長，停不下來。'],
        ['米拉', '我跟你們一起去。那是我媽媽的田。'],
        ['jeff', '米拉，妳留在燈旁邊。我們一定會回來。'],
        ['米拉', '……好。打勾勾。'],
        ['jasper', '打勾勾！'],
      ]);
    },
    goal() {
      if (this.flags.fuquest && !this.flags.watch) return '目標：麥田深處（北）／阿福說的右邊角落';
      return this.flags.seed || !this.flags.tomquest ? '目標：往北，走到發光的麥田中央' : '目標：往北／湯姆提過的老井在左邊';
    },
    auto: [[132, 300], [262, 222], [455, 270], [262, 222], [262, 90]],
  };

  // ---------------------------------------------------------------- people
  const TALK = {
    mila(first) {
      const f = this.flags;
      if (!f.mila) return { lines: [
        ['米拉', '這就是我家！整個銅鈴麥原最大的風車！'],
        ['jasper', '哇──比我們家大一百倍！'],
        ['米拉', '你們可以住閣樓。只是晚上風車轉起來，會有點吵。'],
        ['erin', '米拉，妳一個人住嗎？妳的爸爸媽媽呢？'],
        ['米拉', '爸爸去年被帝國抓去當礦工了。媽媽……'],
        ['米拉', '媽媽在那邊。（指著左上方的雕像）'],
        ['米拉', '她燒了太多苔金，為了讓麥子在大旱的那年也能長出來。'],
        ['米拉', '然後她就……慢慢地，變成金屬了。'],
        ['米拉', '不過她還在喔！我每天都去幫她梳頭髮。'],
        ['josh', '……'],
        ['米拉', '對了！今天晚上是豐收祭，大家都要跳豐收舞！你們也要來！'],
        ['米拉', '先去麵包店找湯姆叔叔，他每年都烤好多好多麵包。'],
      ], after() { f.mila = 1; } };
      if (f.farewell) return { lines: [['米拉', '……我沒事。媽媽說，要我好好吃飯。']] };
      if (f.learned) return { lines: [['米拉', '麥田深處……就拜託你們了。'], ['米拉', '我會在家裡等。媽媽也是。']] };
      if (f.crow) return { lines: [['米拉', '項鍊拿回來了？太好了！'], ['米拉', '咦……它在發光耶。你們要不要拿去給我媽媽看看？媽媽以前最喜歡亮晶晶的東西了。']] };
      if (f.crowstole) return { lines: [['米拉', '風車上面有一個好大的鳥巢，那隻烏鴉一定飛回去了！'], ['米拉', '門沒鎖，進去就好。']] };
      return { lines: [['米拉', f.tom ? '豐收舞要在村子中間跳喔！' : '湯姆叔叔的麵包店在左邊，有煙囪的那間。']] };
    },
    tom(first) {
      const f = this.flags;
      if (!f.tom) return { lines: [
        ['湯姆', '喔喔喔！新面孔！來來來，吃麵包！'],
        [null, '湯姆叔叔端出一整盤麵包。每一個的形狀都……很奇怪。'],
        ['josh', '這個……是星星嗎？'],
        ['湯姆', '那是貓。'],
        ['jasper', '這個是爸爸！這個麵包長得好像爸爸的臉！'],
        ['jeff', '……我的臉沒有這麼扁吧。'],
        ['erin', '（笑到說不出話）'],
        ['湯姆', '哈哈哈！我太太以前烤的麵包，形狀可漂亮了。我學了二十年，還是學不會。'],
        ['湯姆', '她叫阿蓮。她的麵包有一種味道……我怎麼烤都烤不出來。'],
        ['湯姆', '她說，秘密在麥種裡。可是她走了以後，那包麥種也不見了。'],
        ['湯姆', '好啦！不說這個。需要什麼就來找我，藥草我這裡也有賣！'],
      ], after() { f.tom = 1; f.tomquest = 1; E.inv.bread = (E.inv.bread || 0) + 1; } };
      if (f.seed && !f.bread) return { lines: [
        ['erin', '湯姆叔叔，這個……是在麥田的老井旁邊找到的。'],
        ['湯姆', '這是……阿蓮的字……'],
        ['湯姆', '可是二十年了，麥種早就死了。'],
        ['erin', '讓我試試看。'],
        [null, 'Erin 吞下了一小片苔金。她把麥種捧在手心，輕輕地吹了一口氣。'],
        [null, '麥種，發芽了。'],
        ['湯姆', '……！'],
        [null, '那天晚上，湯姆烤了一個圓圓的、普普通通的麵包。'],
        ['湯姆', '（咬了一口）……'],
        ['湯姆', '就是這個味道。……阿蓮，就是這個味道。'],
        ['jasper', '湯姆叔叔，你為什麼在哭？'],
        ['湯姆', '因為……太好吃了啊，傻孩子。'],
        [null, '得到了「湯姆的麵包」×3。'],
      ], after() { f.bread = 1; E.inv.bread = (E.inv.bread || 0) + 3; this.bonusExp(60); } };
      return { lines: [['湯姆', '要買點什麼嗎？今天的麵包是……熊。我說是熊就是熊。']], async after() { await this.shop('湯姆的麵包店', ['herb', 'bigherb', 'tea', 'candy', 'dew']); } };
    },
    fu(first) {
      const f = this.flags;
      if (f.watch && !f.fudone) return { lines: [
        ['jeff', '阿福，這個……是在麥田角落找到的。'],
        ['阿福', '……這是我送給我哥的懷錶。他說要去鑄塔換錢，讓我們家可以過冬。'],
        ['阿福', '他回來了啊。……變成那個樣子，還是走回家了啊。'],
        ['阿福', '謝謝你們讓他休息。這些金屬片，本來是要留給他的。你們拿去吧。'],
        [null, '得到了雷鈷、燼鐵、夜錫各 2 片，還有 200 銅板。'],
      ], after() { f.fudone = 1; for (const m of ['thundercobalt', 'emberiron', 'nighttin']) this.give(m, 2); E.coins += 200; this.bonusExp(80); } };
      if (!f.fuquest) return { lines: [
        ['阿福', '喲，外地人。逃出來的？放心，這裡沒人會去告密。'],
        ['阿福', '我在賣金屬片，都是礦坑那邊偷偷流出來的。要燒的話，自己小心。'],
        ['阿福', '對了……麥田右邊的角落，有一個稻草人晚上會動。你們要是進麥田，幫我看看好不好？'],
      ], async after() { f.fuquest = 1; await this.shop('阿福的金屬攤', [], METAL_KEYS); } };
      return { lines: [['阿福', '金屬片，一片 40。童叟無欺。']], async after() { await this.shop('阿福的金屬攤', [], METAL_KEYS); } };
    },
    statue(first) {
      const f = this.flags;
      if (f.farewell) return { lines: [[null, '雕像的手，停在一個好像在摸頭的位置。'], [null, '米拉每天早上，都會站在那隻手的下面一下下。']] };
      return { lines: [
        [null, '一座青銅色的女人雕像。身邊站著一個小孩的雕像。'],
        [null, '她的頭髮梳得整整齊齊的，還編了一條辮子。'],
        ['erin', '……是米拉每天幫她梳的。'],
        ...(first ? [['jasper', '媽媽，她會不會冷？'], ['erin', '……我們幫她把落葉撥掉吧。']] : []),
      ] };
    },
  };

  // ---------------------------------------------------------------- story events
  const EVENTS = {
    async dance() {
      faceAll(this, 'north');
      await this.say([
        [null, '傍晚。村子中央點起了營火，大家圍成一圈。'],
        ['米拉', '豐收舞！豐收舞！Jeff 叔叔你也要跳！'],
        ['jeff', '我、我不會跳舞。'],
        ['erin', '他真的不會。我們結婚那天他踩了我十七次。'],
        ['josh', '十七次？'],
        ['erin', '我有算。'],
        ['米拉', '很簡單的！跟著我做：第一步──'],
      ]);
      const moves = [
        ['左腳踏一下，拍手', '……Jeff 踏了右腳，拍到了旁邊湯姆的臉。'],
        ['轉一圈，舉起麥穗', '……Jeff 轉了三圈，舉起的是 Jasper。'],
        ['跟大家手牽手', '……Jeff 握得太用力，湯姆叔叔慘叫了一聲。'],
      ];
      for (const [m, oops] of moves) {
        const pickIdx = await this.flist([{ label: m, desc: '跟著米拉跳' }, { label: '用爸爸自己的方式跳', desc: '相信自己' }], { title: '豐收舞', desc: true });
        if (pickIdx === 1) await this.say([[null, 'Jeff 做了一個誰也看不懂的動作。全場安靜了三秒鐘。'], ['jasper', '……爸爸好帥！'], ['josh', '哪裡帥啦！']]);
        else await this.say([[null, oops]]);
      }
      await this.say([
        ['米拉', '哈哈哈哈！叔叔你好爛！'],
        ['jeff', '……我盡力了。'],
        ['erin', '（笑著靠在 Jeff 的肩膀上）還是跟以前一樣。'],
        [null, '那天晚上，是逃出來以後，大家第一次笑得那麼大聲。'],
        [null, '──然後，一道黑影從營火上方掠過。'],
        ['erin', '啊！我的項鍊！'],
        ['麥田大烏鴉', '嘎──！亮晶晶的！是我的了！'],
        ['jasper', '牠飛進米拉姐姐家的風車了！'],
        ['米拉', '風車的門沒鎖！快追！'],
      ]);
      this.flags.crowstole = 1;
      this.bonusExp(30);
    },
    async memory() {
      faceAll(this, 'north');
      await this.say([
        [null, 'Erin 帶著項鍊走到雕像前面。'],
        [null, '項鍊碰到雕像的那一瞬間──亮了起來。'],
      ]);
      this.cameras.main.flash(900, 255, 240, 200);
      await this.wait(600);
      await this.say([
        [null, '……'],
        [null, '（一片燒焦的平原。一顆很大很大的星星，掉在地上，還在冒煙。）'],
        [null, '（一個小女孩，赤著腳，站在星星旁邊。她伸出手，碰了那顆星。）'],
        [null, '（小女孩回頭，好像在看著誰。她的眼睛，是燼紅色的。）'],
        [null, '……'],
        ['josh', '……我又看到了。那個女孩。'],
        ['jasper', '我也看到了！她光著腳！'],
        ['jeff', '你們兩個……都看到同一個人？'],
        ['erin', '……'],
        ['erin', '（握緊項鍊）這條項鍊，是我媽媽留下來的。我只知道這麼多。'],
        ['erin', '……真的，只知道這麼多。'],
        [null, 'Jeff 看了 Erin 一眼，什麼也沒說。'],
      ]);
      await this.say([
        [null, '那天夜裡。閣樓上，風車吱吱嘎嘎地轉著。'],
        ['josh', '爸，那隻烏鴉一直飛在天上，我的冰打不到牠，可是雷光一打就掉下來了。'],
        ['jeff', '對。每一種金屬都有自己的「質」。燒的順序也很重要。'],
        ['jeff', '先吞的那一種，決定你的力量長成什麼「形」；後吞的那一種，決定它帶著什麼「質」。'],
        ['erin', '還有一件事。家人燒久了，會慢慢學會彼此的金屬。'],
        ['erin', '不是學得一模一樣喔。你爸燒苔金，不會開花，只會把傷口「焊」起來。'],
        ['jeff', '……焊得很牢就好了。'],
        ['jasper', '那我也要學哥哥的星星！'],
        ['josh', '那我要學你的……鏽銅？我才不要玩具。'],
        ['erin', '那你會得到一本長腳的書。'],
        ['josh', '……那個可以。'],
      ]);
      await this.learn(2);
      await this.say([
        [null, '兩個人各自燒著特定的金屬時，可以使出「連攜技」。'],
        [null, '冰雷碎：Josh 燒霜鎳＋Jeff 燒雷鈷。　鐵與苔：Jeff 燒燼鐵＋Erin 燒苔金。'],
        [null, '全家都在燒的時候，現在還能選新的合體技「全家福」。'],
        ['米拉', '（從樓梯探出頭）……那個，打擾一下。'],
        ['米拉', '麥田深處……媽媽的苔金田，又開始發光了。'],
        ['米拉', '每次它亮起來，媽媽的雕像就會……裂開一點點。'],
        ['erin', '……我們去看看。'],
      ]);
      this.flags.learned = 1;
      this.bonusExp(40);
    },
    async reaper() {
      faceAll(this, 'north');
      await this.say([
        [null, '燒焦的空地中央，站著一個巨大的稻草人。它的鐮刀上，長滿了發光的苔。'],
        ['josh', '那不是普通的稻草人……它在呼吸。'],
        ['erin', '是米拉媽媽燒過頭的苔金。它們一直長、一直長，長成了這個。'],
        ['erin', '它在「再生」。普通的打法，打多少它就長回來多少。'],
        ['jeff', '那要怎麼辦？'],
        ['erin', '鏽會讓它長不回來。冰也可以。或者……'],
        ['erin', '或者，有人燒苔金去安撫它。苔金聽得懂苔金的聲音。'],
        ['jeff', '燒苔金的人會鏽得很快。Erin，別逞強。'],
        ['erin', '……我是媽媽啊。'],
        ['稻草收割者', '……收……割……全部……都要……長……'],
      ]);
      await this.fight({ bg: 'mossfield', music: 'boss', enemies: ['straw_reaper', 'scarecrow', 'scarecrow'], half: [
        ['稻草收割者', '……好……累……可是……停不下來……'],
        ['erin', '我知道。我知道你很累。……讓我陪你一下。'],
        ['jasper', '媽媽的手……媽媽的手上都是鏽！'],
        ['jeff', 'Erin！'],
        ['erin', '沒事。……再一下下就好。'],
      ] });
      if (this.props.reaper) { this.props.reaper.destroy(); this.props.reaper = null; }
      await this.say([
        [null, '收割者慢慢地坐了下來，像一個終於可以休息的老農夫。'],
        [null, '發光的苔，一點一點地暗了。'],
        ['jasper', '媽媽……妳的手。'],
        ['erin', '（把手藏到身後）只是一點點鏽而已。睡一覺就好了。'],
        ['josh', '……騙人。'],
        ['erin', '……嗯，騙人的。可是會好的。真的。'],
        ['jeff', '（什麼也沒說，只是把 Erin 的手包進自己的手裡）'],
        ['erin', '……回去吧。米拉在等。'],
      ]);
      this.flags.reaper = 1;
      this.bonusExp(60);
      this.leave('farm', [200, 110, 'west']);
    },
    async farewell() {
      faceAll(this, 'west');
      this.setMusic('mu_tears', 0.4);
      await this.say([
        [null, '回到風車農場的時候，天快亮了。米拉坐在雕像前面，抱著膝蓋。'],
        ['米拉', '……麥田不亮了。'],
        ['米拉', '媽媽的裂縫，也不會再變大了吧？'],
        ['erin', '不會了。她可以好好休息了。'],
        ['米拉', '……那她……還會醒來嗎？'],
        [null, '沒有人回答。'],
        [null, '風吹過麥田。叮──鈴──。不知道哪裡傳來了銅鈴的聲音。'],
        [null, 'Erin 的項鍊，又亮了一下。'],
      ]);
      this.cameras.main.flash(1200, 220, 255, 200);
      await this.wait(800);
      await this.say([
        [null, '……喀。'],
        [null, '雕像的手，動了。'],
        [null, '很慢、很慢地，落在米拉的頭上。'],
        [null, '然後，輕輕地，摸了兩下。'],
        ['米拉', '……媽媽？'],
        ['米拉', '媽媽……！'],
        [null, '手停住了。再也沒有動。'],
        ['米拉', '（哭）我有幫妳梳頭髮……每天都有……'],
        ['米拉', '我有好好吃飯……我有……'],
        ['jasper', '（走過去，牽起米拉的手）'],
        ['jasper', '妳媽媽知道。她剛剛就是在說「妳好棒」。'],
        ['erin', '（緊緊抱住兩個孩子）'],
        ['josh', '（轉過身去，看著麥田）……風好大，沙子跑進眼睛了。'],
        ['jeff', '（把手放在 Josh 的頭上）……嗯。我也是。'],
      ]);
      this.flags.farewell = 1;
      this.bonusExp(30);
      this.setMusic('mu_farm', 0.35);
    },
    async vahl() {
      faceAll(this, 'south');
      await this.say([
        [null, '早上。村子中央。'],
        ['湯姆', '不好了！帝國的人！從南邊的路上來了！'],
      ]);
      const V = sprite(this, 'vahl', 266, 470, 'north');
      const P = [sprite(this, 'patrol', 240, 490, 'north'), sprite(this, 'patrol', 292, 490, 'north')];
      await tween(this, { targets: [V, ...P], y: `-=${120 * MS}`, duration: 2600 });
      await this.say([
        ['？？？', '──找到了。'],
        [null, '一個穿著紅色長大衣的男人。他的手臂上，纏著發光的金屬紋路。'],
        ['jeff', '……收爐官，瓦爾。'],
        ['瓦爾', '灰風鎮的礦坑守衛，是你們弄倒的。麥原的苔金田，也是。'],
        ['瓦爾', '一路上留下這麼多痕跡。你一點都沒變啊，Jeff。'],
        ['josh', '（小聲）……他認識爸爸？'],
        ['瓦爾', '我不是來找你的。'],
        [null, '瓦爾的視線，越過 Jeff，落在 Erin 的身上。'],
        ['瓦爾', '好久不見了。'],
        ['瓦爾', '──燼娜。'],
        [null, '……'],
        ['jasper', '燼娜……是誰？'],
        ['erin', '……'],
        ['jeff', '孩子們，到我後面來。'],
        ['瓦爾', '把她和兩個孩子交出來。我可以讓這個村子當作什麼都沒發生。'],
        ['湯姆', '這個村子不交任何人！'],
        ['阿福', '對！滾回你的鑄塔去！'],
        ['瓦爾', '……鄉下人。'],
        [null, '瓦爾舉起手。他的手臂亮了起來──整片麥田，像被燒紅的鐵一樣開始冒煙。'],
        ['米拉', '這邊！大家到風車這邊來！'],
      ]);
      await this.say([
        ['米拉', '爸爸以前做過一個東西，說是「逃跑用的」，我一直不知道是什麼意思。'],
        ['米拉', '風車的扇葉，可以拆下來。順著風，可以飛很遠很遠。'],
        ['jeff', '妳呢？妳跟我們走！'],
        ['米拉', '我要留下來。這裡有媽媽。'],
        ['米拉', '而且……湯姆叔叔和阿福叔叔都在。這裡是我的家。'],
        ['jasper', '米拉姐姐……'],
        ['米拉', '打勾勾。你們要回來看我喔。'],
        ['jasper', '……打勾勾。'],
        [null, '米拉拉下了風車的拉桿。'],
        [null, '巨大的扇葉帶著一家人，順著早晨的風，飛上了天空。'],
        ['瓦爾', '……燼娜。妳逃不掉的。'],
        ['瓦爾', '那個人，一直在等妳回去。'],
      ]);
      V.destroy(); P.forEach((p) => p.destroy());
      this.flags.ch2done = 1;
      await this.ending();
    },
  };

  // the end of chapter 1 now leads here
  E.CHAPTER_END[2].next = { ch: 3, map: 'city' };
})();
