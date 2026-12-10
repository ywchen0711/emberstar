// 燼星之子 — chapter 4 霜信森林（告別）: the snowy forest, the old post station with a hundred
// unsent letters, and the deep woods where the ink wolves hunt.
'use strict';
(() => {
  const E = window.EMBER;
  const { MS, CS, R, S } = E.FK;
  const MAPS = E.MAPS;
  const faceAll = (f, d) => { for (const h of f.heroes) h.dir = d; f.animate(false); };
  // someone who only appears inside a scene (memories, ghosts)
  const ghostOf = (f, key, x, y, dir, o = {}) => {
    const s = f.add.sprite(x * MS, y * MS, `n_${key}_rot`, S(dir)).setOrigin(0.5, 0.9).setScale(CS * (o.scale || 1)).setDepth(y * MS).setAlpha(0);
    if (o.tint) s.setTint(o.tint);
    f.tweens.add({ targets: s, alpha: o.alpha || 1, duration: 1200 });
    if (o.float) f.tweens.add({ targets: s, y: s.y - 8, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return s;
  };
  const fadeAway = (f, s, ms = 1800) => new Promise((r) => f.tweens.add({ targets: s, alpha: 0, y: s.y - 30, duration: ms, onComplete: () => { s.destroy(); r(); } }));
  const SHOP = ['herb', 'bigherb', 'tea', 'candy', 'dew', 'bread'];

  // ---------------------------------------------------------------- the snowy forest
  MAPS.forest = {
    ch: 4, lv: 22, bg: 'bg_map_forest', music: 'mu_snow', musicVol: 0.35, ambient: 0xc8d8ff, start: [258, 495, 'north'],
    walk: [R(100, 180, 470, 470), R(175, 430, 340, 512), R(390, 90, 470, 200), R(225, 168, 285, 190)],
    blocks: [R(160, 60, 330, 172), R(130, 150, 165, 180), R(40, 215, 205, 345), R(330, 195, 360, 255), R(360, 245, 465, 300),
      R(188, 205, 212, 232), R(370, 295, 394, 322), R(170, 365, 194, 392), R(295, 455, 319, 482),
      R(440, 330, 512, 512), R(0, 380, 170, 512), R(345, 425, 512, 512), R(395, 365, 440, 400), R(0, 0, 100, 512)],
    npcs: [
      { key: 'woodcutter', x: 140, y: 420, dir: 'east', talk(first) { return TALK.woodcutter.call(this, first); } },
      { key: 'ghost', scale: 0.8, x: 410, y: 345, dir: 'west', when() { return !this.flags.ghost; }, talk() { return TALK.ghost.call(this); } },
      { key: 'mailcat', scale: 0.7, x: 318, y: 196, dir: 'south', talk() { return TALK.mailcat.call(this); } },
    ],
    spots: [
      { key: 'pond', x: 190, y: 368, talk(first) {
        return first ? { lines: [
          [null, '結冰的小池塘。冰面下，好像有什麼東西在發光。'],
          ['jasper', '是銅板！好多銅板！'],
          ['josh', '……大概是有人許願丟下去的吧。'],
          ['jeff', '那我們就不拿了。'],
          ['jasper', '……一個也不行嗎？'],
          ['erin', '（笑）那拿一個，然後也許一個願。'],
          [null, 'Jasper 撿了一個銅板，又丟了回去。「希望小幽靈找到爸爸媽媽。」'],
          [null, '冰面亮了一下。冰縫裡浮出了兩片霜鎳。'],
          [null, '得到了霜鎳 ×2。'],
        ], after() { this.give('frostnickel', 2); } } : { lines: [['jasper', '池塘，謝謝你。']] };
      } },
      { key: 'sign', x: 322, y: 272, talk() {
        return { lines: [
          [null, '路標上寫著：「← 驛站　　深林 →」'],
          [null, '「深林」兩個字下面，有人用爪子刻了一行歪歪扭扭的字：「晚上不要去」。'],
          ...(this.flags.letters ? [] : [['josh', '……這字比 Jasper 寫的還醜。']]),
        ] };
      } },
    ],
    exits: [
      { rect: R(235, 168, 278, 182), to: 'station', at: [255, 438, 'north'], need() { return this.flags.ghost; },
        async blocked() { await this.say([['erin', '……等一下。你們有沒有聽到，路邊有人在哭？']]); this.pushBack(0, 14); } },
      { rect: R(400, 90, 470, 104), to: 'deep', at: [245, 488, 'north'], need() { return this.flags.letters && !this.flags.learned4; },
        async blocked() {
          await this.say([[null, this.flags.learned4 ? '深林裡已經安靜了。' : '樹林深處好黑。……先去驛站看看吧。']]); this.pushBack(-10, 14);
        } },
    ],
    encounters: { every: [900, 1400], bg: 'forest', table: [['snow_letter', 'frost_hare'], ['icicle_bat', 'icicle_bat'], ['snow_mole', 'mitten'], ['pinecone_imp', 'frost_hare', 'snow_letter'], ['ice_deer'], ['snowman', 'snow_mole'], ['yeti_cub', 'mitten']] },
    async intro() {
      if (this.flags.forestIntro) return;
      this.flags.forestIntro = 1;
      await this.say([
        [null, '離開齒輪夜市城的第七天，開始下雪了。'],
        [null, '一家人走進一片好安靜、好安靜的森林。連腳步聲都被雪吃掉了。'],
        ['jasper', '（握著口袋裡叮噹的齒輪）……'],
        ['josh', '你從早上就一直握著那個。'],
        ['jasper', '我在幫叮噹保暖。'],
        ['erin', '……嗯。那我們也幫你保暖。（把圍巾繞了 Jasper 兩圈）'],
        ['jeff', '前面有煙。是驛站。今晚可以在那裡過夜。'],
        ['jasper', '爸，你的鬍子結冰了。'],
        ['jeff', '……我知道。'],
      ]);
    },
    goal() {
      const f = this.flags;
      if (f.learned4) return '目標：回到驛站，把信寄出去';
      if (f.letters) return '目標：帶小幽靈去深林找爸媽的燈（右上的小路）';
      return f.ghost ? '目標：走進驛站（上方）' : '目標：往驛站走（路上好像有誰在哭）';
    },
    auto: [[430, 96], [258, 175]],
  };

  // ---------------------------------------------------------------- the post station
  MAPS.station = {
    ch: 4, lv: 23, bg: 'bg_map_station', music: 'mu_post', musicVol: 0.35, ambient: 0xffd8a8, start: [255, 438, 'north'],
    walk: [R(60, 200, 470, 450), R(212, 440, 298, 500)],
    blocks: [R(60, 140, 160, 242), R(55, 225, 100, 270), R(330, 155, 375, 215), R(375, 110, 440, 228), R(400, 228, 480, 318), R(370, 270, 405, 310),
      R(0, 300, 160, 460), R(110, 400, 200, 455), R(360, 390, 512, 460), R(430, 318, 490, 392), R(200, 345, 214, 452), R(296, 345, 335, 460)],
    npcs: [
      { key: 'hoot', x: 352, y: 246, dir: 'south-west', talk(first) { return TALK.hoot.call(this, first); } },
      { key: 'ghost', scale: 0.8, x: 175, y: 300, dir: 'east', when() { return this.flags.ghost && !this.flags.lamp; }, talk() { return TALK.ghost.call(this); } },
    ],
    spots: [
      { key: 'stove', x: 135, y: 272, rest: true, talk(first) {
        return { lines: first ? [
          [null, '老鐵爐裡的火還沒熄。水壺咕嘟咕嘟地響。'],
          ['jeff', '大家先烤烤手。'],
          ['jasper', '（把叮噹的齒輪放在爐邊）……叮噹，這裡很暖喔。'],
        ] : [['erin', '再烤一下火吧。']] };
      } },
      { key: 'desk', x: 430, y: 330, talk(first) {
        return first ? { lines: [
          [null, '桌上有一封寫到一半的信，字跡歪歪扭扭的：'],
          ['josh', '「親愛的孩子們：今天又下雪了。老霍還在等。每一封信，都會送到的。」'],
          ['josh', '……這是老霍寫的？他要寫給誰？'],
          [null, '抽屜裡塞著一些郵資，和一袋金屬片。得到了 200 銅板、鏽銅 ×2。'],
        ], after() { E.coins += 200; this.give('rustcopper', 2); } } : { lines: [[null, '寫到一半的信。墨水已經乾了。']] };
      } },
    ],
    zones: [
      { id: 'lettersBoss', rect: R(190, 200, 330, 250), when() { return this.flags.learned4; }, async run() { await EVENTS.lettersBoss.call(this); } },
    ],
    exits: [{ rect: R(212, 494, 298, 500), to: 'forest', at: [255, 200, 'south'], need() { return !this.flags.ch4done; }, async blocked() { this.pushBack(0, -12); } }],
    encounters: { every: [1100, 1600], bg: 'station', table() {
      if (!this.flags.learned4) return [];
      return [['snow_letter', 'snow_letter', 'stamp_bug'], ['postbox', 'wax_seal'], ['stamp_bug', 'photo_spirit'], ['wax_seal', 'snow_letter']];
    } },
    async intro() {
      if (this.flags.stationIntro) return;
      this.flags.stationIntro = 1;
      await this.say([
        [null, '驛站裡，到處都是信。'],
        [null, '架子上、地板上、麻袋裡。好幾百封信，都沒有寄出去。'],
        ['erin', '……好多信。'],
        ['jasper', '咦，那裡有一隻好大的貓頭鷹！'],
      ]);
    },
    goal() {
      const f = this.flags;
      if (f.learned4) return '目標：走到信架前面';
      if (f.letters) return '目標：去森林右上的深林';
      return '目標：跟郵差貓頭鷹說話';
    },
    auto: [[255, 230], [255, 497]],
  };

  // ---------------------------------------------------------------- the deep woods
  MAPS.deep = {
    ch: 4, lv: 26, bg: 'bg_map_deep', music: 'mu_hunt', musicVol: 0.32, ambient: 0x98b0ff, start: [245, 488, 'north'],
    walk: [R(185, 390, 300, 512), R(175, 300, 330, 400), R(130, 295, 175, 345), R(240, 165, 300, 305), R(140, 55, 360, 168), R(330, 240, 470, 300), R(318, 290, 400, 330)],
    blocks: [R(280, 40, 332, 108), R(204, 48, 226, 112), R(185, 265, 215, 295), R(272, 292, 302, 322), R(440, 268, 470, 300)],
    spots: [
      { key: 'hollow', x: 152, y: 318, talk(first) {
        return first ? { lines: [
          [null, '一棵空心的老樹。樹洞裡，有誰藏了一個小包包。'],
          [null, '得到了大藥草 ×2、星銀 ×2、月鉍 ×2。'],
          ['jasper', '是松鼠的寶藏嗎？'],
          ['josh', '松鼠不會藏藥草。'],
        ], after() { E.inv.bigherb = (E.inv.bigherb || 0) + 2; this.give('starsilver', 2); this.give('moonbismuth', 2); } } : { lines: [[null, '空空的樹洞。']] };
      } },
      { key: 'ledge', x: 420, y: 290, talk(first) {
        return first ? { lines: [
          [null, '石台上看得到整片森林。遠方，驛站的燈還亮著。'],
          ['erin', '（握緊項鍊）……'],
          ['jeff', '冷嗎？'],
          ['erin', '不冷。只是……這片森林，我好像來過。'],
          [null, '石縫裡夾著一小塊亮晶晶的金屬。得到了燼鐵 ×2、雷鈷 ×2。'],
        ], after() { this.give('emberiron', 2); this.give('thundercobalt', 2); } } : { lines: [[null, '風好大。驛站的燈，一閃一閃的。']] };
      } },
      { key: 'shrine', x: 305, y: 150, talk() {
        if (this.flags.memory4) return { lines: [[null, '結冰的小神龕。裡面放著一朵早就乾掉的紅花。']] };
        return { lines: [[null, '結冰的小神龕。']], async after() { await EVENTS.memory.call(this); } };
      } },
    ],
    zones: [
      { id: 'wolves', rect: R(175, 310, 330, 370), async run() { await EVENTS.wolves.call(this); } },
      { id: 'lamp', rect: R(150, 95, 280, 168), when() { return this.flags.wolves; }, async run() { await EVENTS.lamp.call(this); } },
    ],
    exits: [{ rect: R(185, 506, 300, 512), to: 'forest', at: [430, 118, 'south'], need() { return this.flags.learned4 || !this.flags.wolves; },
      async blocked() { await this.say([['jeff', '小幽靈的燈還沒找到。再往裡面走走看。']]); this.pushBack(0, -12); } }],
    encounters: { every: [800, 1300], bg: 'deep', table() {
      if (Math.random() < 0.07) return [['stardust_sprite', 'stardust_sprite']];
      return [['ink_wolf', 'ink_wolf'], ['ink_crow', 'ink_wolf'], ['frost_owl', 'lamp_ghost'], ['umbrella', 'aurora_jelly'], ['photo_spirit', 'ink_crow'], ['snowglobe', 'icicle_bat'], ['metalbound']];
    } },
    async intro() {
      if (this.flags.deepIntro) return;
      this.flags.deepIntro = 1;
      await this.say([
        [null, '深林裡，天一下子就黑了。'],
        [null, '……嗚──嗚嗚──'],
        ['小幽靈', '（躲到 Jasper 的影子後面）好、好黑……'],
        ['jasper', '別怕。我叫影犬出來陪你。'],
        [null, 'Jasper 燒了一點夜錫。一隻影子做的小狗跑了出來，尾巴尖上亮著一點點光。'],
        ['小幽靈', '……影子也會發光？'],
        ['jasper', '皮影戲爺爺說的：影子是光的另一半。'],
        ['小幽靈', '（拉住影犬的尾巴）……那我抓著它的另一半。'],
      ]);
    },
    goal() {
      const f = this.flags;
      if (f.learned4) return '目標：回到森林（下方），去驛站';
      if (f.wolves) return '目標：往上走，到月光下的空地';
      return '目標：往深林裡面走';
    },
    auto: [[152, 320], [420, 300], [305, 172], [250, 340], [215, 130], [245, 509]],
  };

  // ---------------------------------------------------------------- people
  const TALK = {
    ghost() {
      const f = this.flags;
      if (!f.ghost) return { lines: [
        [null, '石燈籠旁邊，有一團淡淡的藍光在發抖。'],
        ['小幽靈', '嗚……嗚嗚……'],
        ['jasper', '你、你是幽靈嗎？'],
        ['小幽靈', '嗚……你們不怕我嗎？'],
        ['jasper', '你看起來比較怕我們耶。'],
        ['小幽靈', '我怕黑。'],
        ['josh', '……幽靈怕黑？'],
        ['小幽靈', '我在等我爸爸媽媽。他們說，會提著燈來接我。'],
        ['小幽靈', '可是天黑了好多好多次，他們都沒有來。'],
        ['erin', '（蹲下來）你在這裡等了多久了？'],
        ['小幽靈', '……我忘記了。雪下了好多次。'],
        ['erin', '那我們陪你一起找，好不好？'],
        ['小幽靈', '……真的嗎？'],
        ['jasper', '真的！我們家最會找東西了！我媽連我藏在床底下的考卷都找得到！'],
        ['erin', '……那件事我們晚點再說。'],
      ], after() { f.ghost = 1; this.bonusExp(30); } };
      return { lines: [['小幽靈', '（拉著 Jasper 的衣角）……我不怕了。一點點而已。']] };
    },
    woodcutter() {
      const f = this.flags;
      if (!f.woodcutter) return { lines: [
        ['砍柴婆婆', '哎喲！這種天氣還有人來森林？快快快，過來烤火！'],
        ['砍柴婆婆', '我在這裡砍柴砍了四十年囉。你們要藥草？要熱茶？婆婆這裡都有！'],
        ['jasper', '婆婆，妳一個人住在森林裡嗎？'],
        ['砍柴婆婆', '是啊。我兒子去南方的城裡工作了，說會寫信回來。'],
        ['砍柴婆婆', '……寫了二十年，一封也沒收到。大概是太忙了吧！哈哈！'],
        ['erin', '……'],
        ['砍柴婆婆', '好啦！要買什麼？金屬片婆婆也有喔，柴堆裡撿到的！'],
      ], async after() { f.woodcutter = 1; await this.shop('砍柴婆婆的柴堆', SHOP, METAL_KEYS); } };
      if (f.ch4done) return { lines: [['砍柴婆婆', '（手裡緊緊握著一封舊信）……這個傻孩子。寫了這麼多，一封都沒寄到。'], ['砍柴婆婆', '……謝謝你們。婆婆今天，特別高興。']] };
      return { lines: [['砍柴婆婆', '要買點什麼嗎？婆婆算你便宜！']], async after() { await this.shop('砍柴婆婆的柴堆', SHOP, METAL_KEYS); } };
    },
    mailcat() {
      const f = this.flags;
      if (!f.mailcat) return { lines: [
        ['小橘', '喵！我是小橘！驛站的郵差！'],
        ['jasper', '貓也可以當郵差嗎？'],
        ['小橘', '當然可以！不過我只送有魚的人家。'],
        ['josh', '那其他人家怎麼辦？'],
        ['小橘', '老霍送。可是老霍的字太醜了，大家都看不懂地址。所以……'],
        ['小橘', '所以信越積越多。喵。'],
        ['小橘', '這是我在雪裡撿到的。給你們。'],
        [null, '得到了夜錫 ×1、苔金 ×1。'],
      ], after() { f.mailcat = 1; this.give('nighttin'); this.give('mossgold'); } };
      if (f.ch4done) return { lines: [['小橘', '一百封信都寄出去了！喵！'], ['小橘', '……那我明天要做什麼？']] };
      return { lines: [['小橘', '喵。（伸懶腰）雪天最適合睡覺了。']] };
    },
    hoot() {
      const f = this.flags;
      if (!f.letters) return { lines: [
        ['老霍', '呼……呼……有客人？這麼多年了，終於有人來了。'],
        ['老霍', '我是這個驛站的郵差，老霍。'],
        ['jasper', '這些信……都是你的嗎？'],
        ['老霍', '是要寄出去的信。一百封。每一封，都是有人寫了，卻沒有寄出去的。'],
        ['老霍', '我想送。可是我老了，翅膀不太飛得動。而且……'],
        ['老霍', '（拿起一封信）你們看得懂這上面寫什麼嗎？'],
        ['josh', '……「灰、灰……風……鎮？」……不對，這是「炭火巷」？'],
        ['老霍', '是「灰風鎮」。'],
        ['josh', '……老霍，你的字比 Jasper 還醜。'],
        ['jasper', '喂！'],
        ['老霍', '呼呼呼，我知道。所以才會越積越多。'],
        ['老霍', '咦……這一封……這個名字……'],
        ['老霍', '收件人：Jeff。'],
        ['jeff', '……給我的？'],
      ], async after() { await EVENTS.letter.call(this); } };
      if (f.ch4done) return { lines: [['老霍', '呼……驛站好空。'], ['老霍', '……空得真好。']] };
      if (f.learned4) return { lines: [['老霍', '你們回來了。……那孩子，找到爸媽了嗎？'], ['jasper', '找到了。他笑著走的。'], ['老霍', '……那就好。那現在，輪到這些信了。到信架前面來吧。']] };
      return { lines: [['老霍', '深林在森林的右上方。晚上有墨水狼出沒，要小心。'], ['老霍', '……那孩子的爸媽，最後一次被看到，是提著燈往深林走的。']] };
    },
  };

  // ---------------------------------------------------------------- story events
  const EVENTS = {
    async letter() {
      await this.say([
        [null, '信封很舊了，邊角都磨破了。上面的字，是一個小孩子的字。'],
        [null, '寄件人：小瓦。'],
        ['jeff', '……'],
        ['erin', '……Jeff。'],
        ['jeff', '我沒事。……Josh，你唸給我聽好不好。爸爸……眼睛有點花。'],
        ['josh', '……嗯。'],
      ]);
      faceAll(this, 'north');
      const kid = ghostOf(this, 'littlevahl', 255, 300, 'south', { tint: 0xe8c8a0, alpha: 0.75 });
      await this.say([
        ['josh', '「哥：」'],
        ['josh', '「今天鑄塔的老師說，你逃走了。大家都說你是壞人。」'],
        ['josh', '「可是我知道，你一定是去找我們的家了。對不對？」'],
        ['josh', '「你說過，等你找到一個沒有鑄塔的地方，就會回來接我。」'],
        ['josh', '「我每天晚上都坐在窗戶旁邊等你。」'],
        ['josh', '「哥，你說會回來接我。」'],
        ['josh', '「我會一直等。　小瓦」'],
      ]);
      await fadeAway(this, kid, 2200);
      await this.say([
        [null, '驛站裡好安靜。只有爐火劈啪地響。'],
        ['jasper', '……爸爸？'],
        [null, 'Jeff 的肩膀在發抖。'],
        [null, '孩子們第一次看到爸爸哭。'],
        ['jeff', '……我沒有回去。'],
        ['jeff', '那天晚上，警衛追得太緊了。我跟自己說，等一下，等一下就回去接他。'],
        ['jeff', '可是我遇到了你們的媽媽。然後有了 Josh。然後有了 Jasper。'],
        ['jeff', '我每天都告訴自己：明天。明天就回去。'],
        ['jeff', '……二十年了。'],
        [null, 'Jasper 走過去，抱住了爸爸的腿。然後 Josh 也走了過去。'],
        ['josh', '……爸。小瓦是誰？'],
        ['jeff', '我弟弟。你們的叔叔。'],
        ['erin', '（握住 Jeff 的手）……我們一起去接他。等這趟路走完，我們一起去。'],
        ['jeff', '……嗯。'],
        ['老霍', '……呼。這封信，我送了二十年，終於送到了。'],
        ['老霍', '剩下的九十九封，可以拜託你們嗎？等你們回來，我們一起寄。'],
        ['小幽靈', '（小聲）……我也有一封信。'],
        ['小幽靈', '是爸爸媽媽要寫給我的。他們說，寫好了就提著燈送來。'],
        ['老霍', '……那盞燈，最後是往深林去的。'],
        ['jasper', '那我們去深林！'],
      ]);
      this.flags.letters = 1;
      this.bonusExp(50);
    },
    async wolves() {
      faceAll(this, 'north');
      await this.say([
        [null, '雪地上，一點一點的黑色墨水。'],
        ['josh', '是腳印……好大。'],
        [null, '嗚──嗷嗚──！'],
        [null, '一頭好大好大的黑狼，從墨水裡站了起來。牠的身體一下有、一下沒有，跟夜色融成一片。'],
        ['墨水狼王', '……又一個……提燈的人……燈……都要熄掉……'],
        ['jeff', '牠會躲進黑暗裡！Josh，用星銀做記號！'],
        ['josh', '知道了！'],
      ]);
      await this.fight({ bg: 'deep', music: 'boss', enemies: ['ink_alpha', 'ink_wolf'], half: [
        ['墨水狼王', '……燈亮著……就會被找到……被找到……就會被帶走……'],
        ['erin', '……牠在保護什麼東西。'],
      ] });
      await this.say([
        [null, '墨水狼王倒在雪地上。可是就在最後一刻──'],
        [null, '牠撲向了 Jasper。'],
        ['erin', 'Jasper！！'],
        [null, '喀啦。'],
        [null, '鐵皮青蛙跳到了 Jasper 前面。狼牙咬在青蛙身上。'],
        [null, '墨水狼王慢慢地化成了一灘墨水，滲進雪裡。'],
        ['jasper', '……青蛙？'],
        [null, '鐵皮青蛙碎成了好幾片。發條彈了出來，掉在雪地上。'],
        ['jasper', '青蛙……青蛙你起來……'],
        ['jasper', '（哭）我叫你不要跳出來的……我沒有叫你跳出來……'],
        ['josh', '（跪在旁邊，把碎片一片一片撿起來）……Jasper，碎片都在。一片都沒少。'],
        ['josh', '我們把它帶著。一定可以修好的。'],
        ['jasper', '……真的嗎？'],
        ['josh', '我是哥哥。我說可以就可以。'],
      ]);
      this.flags.wolves = 1;
      this.bonusExp(70);
      this.setMusic('mu_snow', 0.3);
    },
    async memory() {
      this.flags.memory4 = 1;
      faceAll(this, 'north');
      await this.say([
        [null, 'Erin 的項鍊，突然亮了起來。'],
        ['josh', '……又來了。這種感覺。'],
      ]);
      this.cameras.main.flash(900, 255, 160, 120);
      const girl = ghostOf(this, 'littleerin', 255, 178, 'south', { tint: 0xffd8c8, alpha: 0.8 });
      await this.say([
        [null, '神龕前，站著一個赤腳的小女孩。她的眼睛，是燼紅色的。'],
        ['jasper', '是她……！一直出現的那個女孩！'],
        ['小女孩', '（把一朵紅花放進神龕）……媽媽，今天也下雪了。'],
        ['小女孩', '鑄塔的人來過村子。可是我躲起來了。我很勇敢喔。'],
        ['小女孩', '……我會一直唱妳教我的歌。這樣，我就不會忘記妳。'],
        [null, '小女孩輕輕地哼起了一首歌。'],
        ['jasper', '……是媽媽的歌。'],
      ]);
      await fadeAway(this, girl, 2000);
      await this.say([
        ['josh', '……媽。'],
        ['erin', '（看著神龕裡那朵乾掉的紅花，很久很久）'],
        ['erin', '……走吧。小幽靈在等我們。'],
        ['josh', '（小聲，對 Jasper）……她的眼睛，跟媽媽的項鍊是同一個顏色。'],
        ['jasper', '（小聲）……你也發現了喔。'],
      ]);
      this.bonusExp(20);
    },
    async lamp() {
      faceAll(this, 'north');
      const g = ghostOf(this, 'ghost', 250, 185, 'north', { tint: 0xb8e0ff, alpha: 0.85, float: true, scale: 0.8 });
      await this.say([
        [null, '月光下的空地。斷掉的燈柱旁邊，雪裡埋著一盞小小的提燈。'],
        ['小幽靈', '……是我家的燈。'],
        [null, '提燈的玻璃上，貼著一張摺好的紙條。'],
        ['erin', '這是……給你的信。'],
        ['小幽靈', '我看不懂字……可以唸給我聽嗎？'],
        ['erin', '「給我們最勇敢的寶貝：」'],
        ['erin', '「對不起，雪太大了，我們走不過去。」'],
        ['erin', '「可是不要怕黑。燈熄了，我們就在燈熄掉的地方等你。」'],
        ['erin', '「你一回頭，我們就在。」'],
        ['小幽靈', '……回頭？'],
        [null, '小幽靈慢慢地，轉過身。'],
      ]);
      const mom = ghostOf(this, 'ghostmom', 215, 230, 'north', { tint: 0xa8d8ff, alpha: 0.7, float: true });
      const dad = ghostOf(this, 'ghostdad', 290, 230, 'north', { tint: 0xa8d8ff, alpha: 0.7, float: true });
      g.setFrame(S('south'));
      this.setMusic('mu_tears', 0.4);
      await this.say([
        ['幽靈媽媽', '……找到你了。'],
        ['幽靈爸爸', '你長高了一點點呢。'],
        ['小幽靈', '……媽媽！爸爸！'],
        ['小幽靈', '我等了好久好久！天黑了好多次！我好怕！'],
        ['幽靈媽媽', '我們知道。可是你很勇敢。你一直都沒有走開。'],
        ['小幽靈', '……是 Jasper 陪我的。他借我影犬。'],
        ['幽靈爸爸', '（對一家人深深地鞠躬）……謝謝你們。'],
        ['小幽靈', 'Jasper！'],
        ['jasper', '嗯？'],
        ['小幽靈', '我現在不怕黑了。……你也不要怕喔。'],
        ['jasper', '……我才不怕。'],
        ['小幽靈', '（笑）騙人。'],
        [null, '提燈亮了。三團淡淡的藍光，手牽著手，慢慢地往月亮的方向飄上去。'],
      ]);
      await Promise.all([fadeAway(this, g, 2600), fadeAway(this, mom, 2600), fadeAway(this, dad, 2600)]);
      await this.say([
        [null, '空地上，只剩下那盞小提燈，靜靜地亮著。'],
        ['jasper', '（擦眼淚）……他笑了。他走的時候在笑。'],
        ['erin', '嗯。因為有人陪他走到最後。'],
      ]);
      this.flags.lamp = 1;
      this.bonusExp(50);
      // the frog
      await this.say([
        [null, '那天晚上，一家人在提燈旁邊生了火。'],
        [null, 'Jasper 把青蛙的碎片排在雪地上。一片一片，排得好整齊。'],
        ['jasper', '……發條斷了。少一個齒輪。'],
        ['josh', '（看著 Jasper 的口袋）……Jasper。'],
        ['jasper', '……'],
        [null, 'Jasper 拿出了叮噹的齒輪。'],
        ['jasper', '叮噹說，他的工作做完了。'],
        ['jasper', '……那，叮噹，你要不要再做一個工作？幫我保護青蛙？'],
        [null, '齒輪輕輕地，喀地一聲，卡進了青蛙的肚子裡。'],
        [null, '……喀啦、喀啦、喀啦。'],
        [null, '鐵皮青蛙跳了起來，在雪地上留下了一排小小的腳印。'],
        ['jasper', '……青蛙！！'],
        ['jeff', '（揉了揉 Jasper 的頭）……叮噹在裡面喔。以後，他們兩個一起保護你。'],
        ['erin', '那今晚，換媽媽保護你們。……來，全部擠進來。'],
        [null, 'Erin 把那條長長的圍巾打開，把四個人一起圍住。'],
        ['jeff', '……太擠了。'],
        ['josh', '爸的手肘頂到我了。'],
        ['jasper', '好暖！'],
      ]);
      await this.learn(4);
      await this.say([
        [null, '新的連攜技：「晚安曲」（Erin 燒月鉍＋Jasper 燒夜錫）、「星芽」（Erin 燒苔金＋Josh 燒星銀）。'],
        [null, '全家都在燒的時候，可以選新的合體技「暖暖圍巾」：大家擠在同一條圍巾裡，三回合幾乎不受傷！'],
        ['jasper', '我們回去驛站吧！老霍在等我們寄信！'],
      ]);
      this.flags.learned4 = 1;
      this.bonusExp(40);
    },
    async lettersBoss() {
      faceAll(this, 'north');
      await this.say([
        ['老霍', '你們回來了。……來吧，我們把信寄出去。'],
        [null, '老霍張開翅膀。架子上的信，一封一封地飄了起來。'],
        [null, '……可是，信沒有飛出窗外。它們越轉越快，越轉越多，纏成了一團。'],
        ['老霍', '呼……！不好！沒寄出去的信積太久了，那些沒說出口的話……'],
        [null, '一百封信纏成一個巨大的郵差的形狀。它的臉是一張空白的信紙。'],
        ['未寄之信', '……不要……寄……'],
        ['未寄之信', '寄出去了……如果沒有人回信……怎麼辦……'],
        ['未寄之信', '說出口了……如果太晚了……怎麼辦……'],
        ['jeff', '……我懂。'],
        ['jeff', '我也一直不敢寄。可是不寄，就永遠都送不到。'],
        ['erin', '信紙怕鐵。Jeff，你來開路。'],
      ]);
      await this.fight({ bg: 'station', music: 'boss', enemies: ['unsent_letters', 'snow_letter', 'snow_letter'], half: [
        ['未寄之信', '「媽，對不起，那天我不該跟妳吵架。」……「爸，我考上了。」……「我想你。」……'],
        ['josh', '……全部都是想說，卻沒說的話。'],
        ['jasper', '那就幫他們說出來啊！'],
      ] });
      this.setMusic('mu_snow', 0.4);
      this.cameras.main.flash(1400, 255, 255, 255);
      await this.say([
        [null, '巨大的郵差慢慢地散開。一百封信，從破掉的窗戶飛了出去。'],
        [null, '它們在天空中散成了信紙，信紙又碎成了雪花。'],
        [null, '雪，飄向森林、飄向山的另一邊、飄向每一個在等信的人。'],
        ['jasper', '……好漂亮。'],
        ['老霍', '呼……呼……一百封。全部寄出去了。'],
        ['老霍', '我的工作，也做完了。'],
        ['jasper', '老霍，你也要走了嗎？像叮噹那樣？'],
        ['老霍', '（笑）不，我只是要退休了。從明天開始，我要每天睡到中午。'],
        ['小橘', '喵！那我呢！'],
        ['老霍', '你接我的班。……不過記得，沒有魚的人家也要送。'],
        ['小橘', '……喵。'],
      ]);
      await this.say([
        [null, '那天晚上，Jeff 一個人坐在驛站的桌子前面，寫了很久很久。'],
        ['jeff', '（寫）「小瓦：」'],
        ['jeff', '「對不起。哥沒有回去。」'],
        ['jeff', '「哥現在有了一個家。你有一個很溫柔的嫂嫂，兩個很吵的姪子。」'],
        ['jeff', '「他們很想見你。哥也是。」'],
        ['jeff', '「這次，哥一定會去接你。　哥」'],
        [null, 'Jeff 把信交給了老霍。'],
        ['老霍', '……收件地址呢？'],
        ['jeff', '……鑄塔。'],
        ['老霍', '（沉默了很久）……我會送到的。'],
        [null, '窗外，雪還在下。Jasper 的青蛙蹲在窗台上，肚子裡發出小小的、喀啦喀啦的聲音。'],
      ]);
      E.inv.tea = (E.inv.tea || 0) + 3;
      this.flags.ch4done = 1;
      this.bonusExp(80);
      await this.ending();
    },
  };

  E.CHAPTER_END[3].next = { ch: 4, map: 'forest' };
  E.CHAPTER_END[4] = { title: '第四章　霜信森林　完', sub: '一百封信，化成了一整夜的雪。', next: null };
})();
