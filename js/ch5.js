// 燼星之子 — finale 燼心邊境・鑄塔前哨（選擇）: the crater road, the foundry outpost where Vahl waits,
// and the cliff at dawn above 無冠港.
'use strict';
(() => {
  const E = window.EMBER;
  const { MS, CS, R, S } = E.FK;
  const MAPS = E.MAPS;
  const faceAll = (f, d) => { for (const h of f.heroes) h.dir = d; f.animate(false); };
  const ghostOf = (f, key, x, y, dir, o = {}) => {
    const s = f.add.sprite(x * MS, y * MS, `n_${key}_rot`, S(dir)).setOrigin(0.5, 0.9).setScale(CS * (o.scale || 1)).setDepth(y * MS).setAlpha(0);
    if (o.tint) s.setTint(o.tint);
    f.tweens.add({ targets: s, alpha: o.alpha || 1, duration: 1200 });
    return s;
  };
  const fadeAway = (f, s, ms = 1800) => new Promise((r) => f.tweens.add({ targets: s, alpha: 0, y: s.y - 30, duration: ms, onComplete: () => { s.destroy(); r(); } }));
  const SHOP = ['herb', 'bigherb', 'tea', 'candy', 'dew', 'bread'];

  // ---------------------------------------------------------------- the crater road
  MAPS.crater = {
    ch: 5, lv: 29, bg: 'bg_map_crater', music: 'mu_crater', musicVol: 0.32, ambient: 0xffa878, start: [280, 498, 'north'],
    walk: [R(175, 160, 495, 512), R(270, 148, 360, 165)],
    blocks: [R(0, 0, 175, 512), R(205, 0, 415, 150), R(220, 355, 255, 395), R(360, 152, 390, 180), R(430, 138, 470, 180), R(460, 395, 495, 440),
      R(330, 480, 350, 505), R(345, 200, 480, 265), R(475, 260, 512, 310), R(430, 320, 500, 395), R(400, 285, 440, 315), R(220, 245, 315, 340), R(410, 415, 445, 445)],
    npcs: [
      { key: 'refugee', x: 362, y: 292, dir: 'south-west', talk() { return TALK.refugee.call(this); } },
      { key: 'deserter', x: 330, y: 392, dir: 'west', talk() { return TALK.deserter.call(this); } },
      { key: 'glenn', x: 205, y: 300, dir: 'east', when() { return this.flags.walker; }, talk() { return TALK.glenn.call(this); } },
      { key: 'cagekid', scale: 0.82, x: 392, y: 296, dir: 'west', when() { return this.flags.walker; }, talk() { return TALK.cagekid.call(this); } },
    ],
    spots: [
      { key: 'campfire', x: 418, y: 338, rest: true, talk(first) {
        return { lines: first ? [
          [null, '熄掉的營火。灰還是溫的。'],
          ['jeff', '在這裡歇一下。再往前，就是前哨了。'],
          ['josh', '……爸，你在發抖。'],
          ['jeff', '是冷。'],
          ['jasper', '這裡一點都不冷耶。'],
          ['erin', '（握住 Jeff 的手）……嗯。是冷。'],
        ] : [['erin', '再休息一下吧。']] };
      } },
      { key: 'rim', x: 192, y: 430, talk() {
        if (this.flags.rim) return { lines: [[null, '隕坑的底部，還在發著紅光。像一顆還在跳的心臟。']] };
        return { lines: [[null, '燼心隕坑。很久很久以前，一顆星星掉在這裡。']], async after() { await EVENTS.rim.call(this); } };
      } },
    ],
    zones: [{ id: 'walker', rect: R(200, 165, 420, 235), when() { return this.flags.kai; }, async run() { await EVENTS.walker.call(this); } }],
    exits: [{ rect: R(275, 148, 355, 158), to: 'outpost', at: [255, 352, 'north'], need() { return this.flags.walker && !this.flags.vahlDone; },
      async blocked() { await this.say([[null, this.flags.kai ? '鐵門緊緊地關著。' : '巨大的鐵門。門口有好多士兵……先在附近打聽一下吧。']]); this.pushBack(0, 14); } }],
    encounters: { every: [900, 1400], bg: 'crater', table() {
      if (Math.random() < 0.06) return [['stardust_sprite', 'stardust_sprite']];
      return [['furnace_warden', 'foundry_hound'], ['drone', 'crossbowman'], ['crucible_imp', 'slag_slug'], ['chain_hound', 'chain_hound'], ['meteor_shard', 'smoke_wraith'], ['metalbound', 'crucible_imp']];
    } },
    async intro() {
      if (this.flags.craterIntro) return;
      this.flags.craterIntro = 1;
      await this.say([
        [null, '森林的盡頭，天空變成了鐵的顏色。'],
        [null, '空氣裡飄著灰。地面裂開，裂縫裡透出紅光。'],
        ['jeff', '燼心邊境。……要去無冠港，只有這一條路。'],
        ['josh', '那個是……前哨？'],
        ['jeff', '鑄塔的前哨。帝國在這裡收爐。'],
        ['jasper', '「收爐」是什麼？'],
        ['erin', '……就是把會燒金屬的孩子，帶進鑄塔。'],
        ['jasper', '（握緊青蛙）……'],
        ['erin', '（項鍊在發燙）……這裡離墜星好近。'],
      ]);
    },
    goal() {
      const f = this.flags;
      if (f.walker) return '目標：從上方的鐵門進入前哨';
      if (f.kai) return '目標：往鐵門走';
      return '目標：在難民營附近打聽消息';
    },
    auto: [[300, 200], [315, 152]],
  };

  // ---------------------------------------------------------------- the foundry outpost
  MAPS.outpost = {
    ch: 5, lv: 32, bg: 'bg_map_outpost', music: 'mu_crater', musicVol: 0.25, ambient: 0xff9868, start: [255, 352, 'north'],
    walk: [R(100, 200, 450, 372), R(150, 120, 360, 170), R(150, 165, 195, 205), R(320, 165, 360, 205)],
    blocks: [R(195, 168, 320, 200), R(125, 310, 155, 345), R(385, 290, 415, 325), R(420, 200, 470, 280), R(450, 270, 512, 420), R(0, 180, 100, 400)],
    npcs: [{ key: 'vahl', x: 255, y: 146, dir: 'south', when() { return !this.flags.vahlDone; }, talk() { return { lines: [['瓦爾', '……'] ] }; } }],
    spots: [
      { key: 'cages', x: 120, y: 290, talk(first) {
        return { lines: [
          [null, '一整排空的鐵籠。欄杆上，刻滿了小小的字。'],
          ['josh', '「阿禾」「小石」「林林」……都是名字。'],
          ['josh', '……「七號　小瓦」。'],
          ['jeff', '（伸手摸了摸那兩個字，什麼也沒說）'],
          ...(first ? [[null, '籠子角落藏著一包東西。得到了大藥草 ×3、精神茶 ×2。']] : []),
        ], after() { if (first) { E.inv.bigherb = (E.inv.bigherb || 0) + 3; E.inv.tea = (E.inv.tea || 0) + 2; } } };
      } },
      { key: 'crates', x: 395, y: 262, talk(first) {
        return first ? { lines: [[null, '帝國的軍需箱。裡面是收爐用的金屬片。'], ['jasper', '這些我們拿走，他們就收不了了！'], [null, '得到了每種金屬 ×1。']],
          after() { for (const m of METAL_KEYS) this.give(m); } } : { lines: [[null, '空箱子。']] };
      } },
    ],
    zones: [{ id: 'vahl', rect: R(175, 200, 335, 250), async run() { await EVENTS.vahl.call(this); } }],
    exits: [{ rect: R(225, 368, 290, 372), to: 'crater', at: [315, 172, 'south'] }],
    encounters: { every: [1000, 1500], bg: 'outpost', table() {
      return [['furnace_warden', 'furnace_warden', 'drone'], ['ember_golem'], ['crossbowman', 'chain_hound'], ['foundry_hound', 'crucible_imp', 'smoke_wraith'], ['ember_golem', 'drone']];
    } },
    async intro() {
      if (this.flags.outpostIntro) return;
      this.flags.outpostIntro = 1;
      await this.say([
        [null, '前哨的中庭。熔爐轟轟地響，到處都是蒸氣。'],
        [null, '高台上，站著一個人。'],
        ['josh', '……是他。'],
        ['jasper', '收爐官……'],
        ['jeff', '大家待在我後面。'],
      ]);
    },
    goal() { return '目標：走到高台前面'; },
    auto: [[120, 312], [395, 284], [255, 230]],
  };

  // ---------------------------------------------------------------- the cliff at dawn
  MAPS.cliff = {
    ch: 5, lv: 35, bg: 'bg_map_cliff', music: 'mu_dawn', musicVol: 0.4, ambient: 0xffd8b8, start: [215, 495, 'north'],
    walk: [R(160, 300, 320, 512), R(150, 230, 400, 330), R(270, 140, 470, 235)],
    blocks: [R(410, 108, 452, 165), R(365, 400, 445, 460)],
    spots: [
      { key: 'marker', x: 425, y: 192, talk() {
        return { lines: [
          [null, '一塊長滿青苔的石碑：「無冠港　此去一里」。'],
          [null, '石碑下面，有好多不同的人刻下的字。'],
          ['josh', '「我們到了。」「終於到了。」「媽媽，我們自由了。」……'],
          ['jasper', '我也要刻！'],
          [null, 'Jasper 用小石頭，在石碑上刻了四個歪歪扭扭的人，和一隻青蛙。'],
        ] };
      } },
    ],
    zones: [{ id: 'harbor', rect: R(270, 140, 400, 190), async run() { await EVENTS.harbor.call(this); } }],
    async intro() {
      if (this.flags.cliffIntro) return;
      this.flags.cliffIntro = 1;
      await this.say([
        [null, '走了一整夜。'],
        [null, '身後的煙，越來越遠。前面的風，越來越暖。'],
        ['jasper', '……爸，我聞到海的味道了。'],
      ]);
    },
    goal() { return '目標：走到懸崖邊'; },
    auto: [[425, 214], [330, 165]],
  };

  // ---------------------------------------------------------------- people
  const TALK = {
    refugee() {
      const f = this.flags;
      if (f.walker) return { lines: [['逃難的媽媽', '（抱著阿禾，一直哭一直笑）……謝謝。謝謝你們。'], ['逃難的媽媽', '我們不去無冠港了。我們回家。……有家人在的地方，就是家。']] };
      if (!f.refugee) return { lines: [
        ['逃難的媽媽', '……你們也是要去無冠港的嗎？'],
        ['逃難的媽媽', '回頭吧。前哨不會讓任何人過去。'],
        ['逃難的媽媽', '昨天，他們抓走了我女兒阿禾。她只是撿到一片會發光的銅……'],
        ['逃難的媽媽', '她才九歲。她被關進那台大鐵車裡，說是今天就要送進鑄塔。'],
        ['jasper', '（緊緊抓著 Erin 的衣服）'],
        ['erin', '……我們會帶她回來。'],
        ['逃難的媽媽', '妳……妳說什麼？'],
        ['erin', '我也有兩個孩子。我知道。'],
        [null, '得到了乾糧（麵包 ×2）。'],
      ], after() { f.refugee = 1; E.inv.bread = (E.inv.bread || 0) + 2; } };
      return { lines: [['逃難的媽媽', '阿禾……阿禾最喜歡唱歌了……']] };
    },
    deserter() {
      const f = this.flags;
      if (!f.kai) return { lines: [
        ['阿凱', '哇啊！別、別打我！我、我、我已經不是士兵了！'],
        ['jeff', '……把頭盔拿下來說話。'],
        ['阿凱', '是、是的！（頭盔卡住了）……拿、拿不下來。'],
        ['josh', '……'],
        ['阿凱', '我叫阿凱。我昨天逃出來的。我受不了了……每天都要把小孩子關進籠子裡。'],
        ['阿凱', '收爐巨車就停在門口。今天一到，就要把孩子們送進鑄塔。'],
        ['阿凱', '還有……收爐官瓦爾大人，他在前哨裡面。'],
        ['阿凱', '他是很可怕的人。從來不笑，也從來不睡。'],
        ['阿凱', '可是……我看過他半夜一個人坐在高台上，看著一封很舊很舊的信。'],
        ['jeff', '……'],
        ['阿凱', '我這裡還有些偷拿出來的軍需品。你們要的話，便宜賣你們！'],
      ], async after() { f.kai = 1; this.bonusExp(30); await this.shop('阿凱的軍需品', SHOP, METAL_KEYS); } };
      if (f.vahlDone) return { lines: [['阿凱', '瓦爾大人他……把頭盔還給我了。'], ['阿凱', '他說：「你是個好士兵。好士兵，要會選擇。」']] };
      return { lines: [['阿凱', '要、要買點什麼嗎？']], async after() { await this.shop('阿凱的軍需品', SHOP, METAL_KEYS); } };
    },
    glenn() {
      const f = this.flags;
      if (!f.glennTalk) return { lines: [
        ['葛倫', '哈！我就知道！我就知道你們會走到這裡！'],
        ['jasper', '葛倫爺爺！！'],
        ['葛倫', '長高了嘛，Jasmine！'],
        ['jasper', '是 Jasper！！'],
        ['葛倫', '哈哈哈！老頭子我那天擋完追兵，就被抓進籠子裡了。一路被載到這裡。'],
        ['jeff', '……對不起。是我們害了你。'],
        ['葛倫', '說什麼傻話。是老頭子自己選的。'],
        ['葛倫', '……還有一件事。我在籠子裡，見到了收爐官。'],
        ['葛倫', '他問我：「那個男人……他現在過得好嗎？他的孩子，長什麼樣子？」'],
        ['葛倫', '我說：「大的愛看書，小的愛玩青蛙。」'],
        ['葛倫', '……然後，他就把我的籠子打開了一條縫。'],
        ['jeff', '……小瓦。'],
      ], after() { f.glennTalk = 1; this.bonusExp(40); } };
      return { lines: [['葛倫', '去吧。前哨裡面那個人，在等你很久了。'], ['葛倫', '……就跟我等我兒子一樣久。']] };
    },
    cagekid() {
      const f = this.flags;
      if (!f.he) return { lines: [
        ['阿禾', '……你們是誰？'],
        ['jasper', '我是 Jasper！這是我的青蛙！'],
        ['阿禾', '（看著自己手上那片發光的銅片）……我也可以讓東西動起來。可是大人說這樣是壞事。'],
        ['josh', '不是壞事。'],
        ['josh', '我弟弟用它救過我很多次。'],
        ['阿禾', '……真的嗎？'],
        ['erin', '真的。只是要記得：燒金屬的時候，要想著妳最愛的人。這樣它就不會傷害妳。'],
        ['阿禾', '……那我想媽媽。'],
      ], after() { f.he = 1; this.bonusExp(20); } };
      return { lines: [['阿禾', '（唱著歌）……媽媽，這首歌是什麼？'], ['逃難的媽媽', '是外婆教我的。']] };
    },
  };

  // ---------------------------------------------------------------- story events
  const EVENTS = {
    async rim() {
      this.flags.rim = 1;
      faceAll(this, 'west');
      await this.say([[null, 'Erin 的項鍊，亮得好刺眼。']]);
      this.cameras.main.flash(900, 255, 150, 90);
      const girl = ghostOf(this, 'littleerin', 215, 400, 'west', { tint: 0xffc8b0, alpha: 0.8 });
      await this.say([
        [null, '隕坑的邊緣，又是那個燼紅色眼睛的小女孩。她看著坑底的紅光。'],
        ['小女孩', '媽媽說，墜星掉下來的那天晚上，外婆的外婆，是第一個走過去的人。'],
        ['小女孩', '她撿起一塊還在發燙的星星，含在嘴裡。然後，整個村子的燈都亮了。'],
        ['小女孩', '所以我們家的人，都是星星的孩子。'],
        ['小女孩', '……所以鑄塔的人，一直在找我們。'],
      ]);
      await fadeAway(this, girl, 2000);
      await this.say([
        ['josh', '……媽。'],
        ['erin', '……嗯。'],
        ['josh', '那個女孩，就是妳，對不對？'],
        ['jasper', '燼娜。'],
        ['erin', '（沉默了很久，然後點點頭）……對。那是我。'],
        ['erin', '你們在燒金屬的時候看到的，都是媽媽小時候的事。因為這條項鍊……是墜星的碎片。'],
        ['erin', '我一直不敢說。我怕說了，你們就會知道……你們身上流著帝國最想要的血。'],
        ['josh', '……那又怎樣。'],
        ['josh', '我們身上流的是媽媽的血。這樣就夠了。'],
        ['jasper', '而且妳小時候好勇敢喔！都會自己躲起來！'],
        ['erin', '（笑了，眼淚掉了下來）……你們兩個。真是的。'],
        ['jeff', '（從後面抱住了三個人）……走吧。星星的孩子們。'],
      ]);
      this.bonusExp(40);
    },
    async walker() {
      faceAll(this, 'north');
      await this.say([
        [null, '轟隆──轟隆──'],
        [null, '鐵門前，一台巨大的四腳鐵車站了起來。背上的鐵籠子裡，擠滿了孩子。'],
        ['阿禾', '（在籠子裡）……媽媽！媽媽！'],
        ['帝國收爐衛兵', '有可疑的人！收爐巨車，啟動！'],
        ['jeff', '它的裝甲很厚。用鏽，或用燼鐵破甲！'],
        ['jasper', '我叫青蛙把它鏽掉！'],
      ]);
      await this.fight({ bg: 'crater', music: 'boss', enemies: ['cage_walker', 'furnace_warden'], half: [
        ['帝國收爐衛兵', '快、快壓住！籠子的鎖要鬆了！'],
        ['josh', '大家撐著！我們馬上就救你們出來！'],
      ] });
      await this.say([
        [null, '收爐巨車轟地一聲跪倒在地上。鐵籠的門，彈開了。'],
        [null, '孩子們一個接一個爬出來，跑向在營地裡等著的大人們。'],
        ['逃難的媽媽', '阿禾！！'],
        ['阿禾', '媽媽！！'],
        [null, '最後一個從籠子裡爬出來的，是一個白鬍子的老人。'],
        ['葛倫', '……哎喲，老骨頭都要散了。'],
        ['jasper', '……葛倫爺爺？'],
      ]);
      this.flags.walker = 1;
      this.bonusExp(80);
      this.leave('crater', [300, 245, 'south']);
    },
    async vahl() {
      faceAll(this, 'north');
      this.setMusic('mu_vahl', 0.2);
      await this.say([
        ['瓦爾', '……你來了。'],
        [null, '收爐官走下高台。他摘下了面罩。'],
        [null, '他的臉，跟 Jeff 好像。'],
        ['jeff', '……小瓦。'],
        ['瓦爾', '別那樣叫我。'],
        ['瓦爾', '（從大衣裡拿出一封信）……一隻字很醜的貓頭鷹，昨天送來的。'],
        ['瓦爾', '「這次，哥一定會去接你。」'],
        ['瓦爾', '……你逃走的那天，我等了一整夜。'],
        ['瓦爾', '坐在窗戶旁邊。一整夜。天亮的時候，老師說你不會回來了。'],
        ['瓦爾', '我不相信。我又等了一年、兩年、十年。'],
        ['瓦爾', '最後我想通了：要找到你，只有一個辦法。就是變成那個追你的人。'],
        ['jeff', '……對不起。'],
        ['瓦爾', '現在才說？'],
        ['瓦爾', '鑄塔要的是她的血。燼娜。墜星第一個嚐金者的後代。還有你們的孩子。'],
        ['瓦爾', '把他們交出來，你就可以走。我讓你走。……就像你當年讓我留下一樣。'],
        ['josh', '……不要。'],
        ['jasper', '不要！'],
        ['jeff', '（往前走了一步）……小瓦。哥不會再丟下任何人了。'],
        ['jeff', '包括你。'],
        ['瓦爾', '……那就證明給我看。'],
      ]);
      await this.fight({ bg: 'outpost', music: 'vahl', enemies: ['vahl', 'furnace_warden', 'furnace_warden'], half: [
        ['瓦爾', '我學會了所有的金屬。你用什麼，我就適應什麼！'],
        ['jeff', '你小時候，連一片鐵都燒不起來！'],
        ['瓦爾', '那是因為我在等你教我！！'],
      ] });
      await this.say([
        ['瓦爾', '……還沒完……我還沒……輸……'],
        [null, '瓦爾強行吞下了身上所有的金屬。'],
        ['erin', '不行！燒過頭了！'],
        [null, '鐵，從他的手臂開始往上爬。紅色的晶體，從他的皮膚裡長出來。'],
        ['josh', '是……金屬入骨。跟米拉的媽媽一樣……'],
        ['瓦爾', '……哥……好燙……'],
        ['jasper', '叔叔！！'],
      ]);
      const c = await this.flist([{ label: '「救他。」', desc: '全家一起' }, { label: '「……」', desc: 'Jeff 說不出話' }], { title: 'Jeff 要怎麼做？', desc: true });
      await this.say(c === 0 ? [
        ['jeff', '救他。'],
      ] : [
        ['jeff', '……'],
        ['jasper', '爸！救叔叔！'],
        ['jeff', '……嗯。救他。'],
      ]);
      await this.say([
        ['erin', '金屬入骨……一個人燒，只會越陷越深。'],
        ['erin', '可是如果四個人一起燒。像一家人那樣。'],
        ['josh', '星星的孩子……'],
        ['jasper', '燼星之子！'],
        [null, '全家都在燒金屬的時候，現在可以使出最後的合體技「燼星之子」！'],
        [null, '（金屬入骨的瓦爾，只有全家的合體技才救得回來。）'],
      ]);
      this.flags.emberchild = 1;
      await this.fight({ bg: 'outpost', music: 'vahl', enemies: ['vahl_bound'], half: [
        ['瓦爾', '……哥……窗戶外面……好冷……'],
        ['jeff', '我在這裡！這次我在這裡了！'],
        ['jasper', '叔叔！我是 Jasper！我還沒跟你玩過！'],
        ['josh', '我還要聽你講爸小時候的糗事！'],
      ] });
      this.cameras.main.flash(2000, 255, 200, 140);
      await this.say([
        [null, '光，從兩個孩子的身上亮起來，像一顆小小的星星。'],
        [null, '纏在瓦爾身上的鐵，一片、一片地剝落，化成了紅色的灰。'],
        ['瓦爾', '……'],
        ['jeff', '小瓦！'],
        ['瓦爾', '……哥。你的鬍子……好醜。'],
        ['jeff', '（哭著笑了）……你也是。'],
        ['瓦爾', '（看著 Josh 和 Jasper）……大的愛看書，小的愛玩青蛙。'],
        ['jasper', '叔叔怎麼知道？'],
        ['瓦爾', '……一個很吵的老頭子告訴我的。'],
      ]);
      await this.say([
        [null, '前哨的警鐘響了。遠方，帝國的增援正往這裡來。'],
        ['瓦爾', '……你們走吧。後門通往懸崖，從那裡下去就是無冠港。'],
        ['jeff', '你跟我們走。'],
        ['瓦爾', '不行。總要有人擋在後面。'],
        ['瓦爾', '……二十年前，是你擋在我前面。這次，換我。'],
        ['葛倫', '老頭子也留下！我跟這小子還有籠子的帳要算！'],
        ['jeff', '……小瓦。'],
        ['瓦爾', '別擔心。我很會等。'],
        ['瓦爾', '我等了你二十年。再多等一下，沒關係。'],
        ['jeff', '……我會回來接你。這次是真的。'],
        ['瓦爾', '我知道。……哥，你這次要逃得好一點。'],
        ['葛倫', '快走！Jasmine！'],
        ['jasper', '是 Jasper！！……葛倫爺爺，叔叔，你們要回來喔！一定要喔！'],
      ]);
      this.flags.vahlDone = 1;
      this.bonusExp(120);
      this.leave('cliff', [215, 495, 'north']);
    },
    async harbor() {
      faceAll(this, 'north');
      await this.say([
        [null, '懸崖的邊緣。太陽，正從海的那一邊升起來。'],
        [null, '海灣裡，有一座港口。小小的燈火，一盞一盞地亮著。'],
        ['josh', '……那就是無冠港。'],
        ['jasper', '我們到了！我們真的到了！'],
        ['jeff', '……到了。'],
        ['erin', '（靠在 Jeff 的肩膀上）……二十年了。'],
        ['jasper', '那裡有學校嗎？有夜市嗎？有糖葫蘆嗎？'],
        ['josh', '你只會想吃的。'],
        ['jasper', '還有！我要在那裡等叔叔和葛倫爺爺！還有寫信給小風、小鈴、老霍、米拉姊姊！'],
        ['jeff', '……嗯。我們一個一個寫。'],
        ['josh', '爸。'],
        ['jeff', '嗯？'],
        ['josh', '我想要慢慢長大。……跟你們一起。'],
        ['jeff', '（揉了揉 Josh 的頭）……好。'],
        [null, '鐵皮青蛙跳到 Jasper 的肩膀上，肚子裡發出喀啦喀啦的聲音。'],
        [null, 'Erin 輕輕地，哼起了那首沒有名字的歌。'],
        [null, '這一次，三個人跟著她一起唱。'],
      ]);
      this.flags.harbor = 1;
      await EVENTS.tower.call(this);
      this.flags.ch5done = 1;
      await this.ending();
    },
    // the season's last scene: somewhere very deep in the foundry tower
    async tower() {
      this.busy = true;
      const { W, H } = E;
      this.tweens.add({ targets: this.music, volume: 0, duration: 1500 });
      const black = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setScrollFactor(0).setDepth(1800);
      await new Promise((r) => this.tweens.add({ targets: black, fillAlpha: 1, duration: 1500, onComplete: r }));
      const img = this.add.image(W / 2, H / 2, 'bg_tower').setScrollFactor(0).setDepth(1810).setDisplaySize(W, H).setAlpha(0);
      await new Promise((r) => this.tweens.add({ targets: img, alpha: 1, duration: 2000, onComplete: r }));
      await this.say([
        [null, '同一個時刻。鑄塔的最深處。'],
        [null, '被鐵鍊吊著的墜星核心，突然，跳了一下。'],
        [null, '……咚。'],
        [null, '核心前的椅子上，有人睜開了眼睛。'],
        ['？？？', '……找到她了。'],
        ['？？？', '燼娜。……和燼星之子。'],
      ]);
      await new Promise((r) => this.tweens.add({ targets: img, alpha: 0, duration: 1500, onComplete: r }));
      img.destroy(); black.destroy();
    },
  };

  E.CHAPTER_END[4].next = { ch: 5, map: 'crater' };
  E.CHAPTER_END[5] = { title: '第一季　逃離鑄冠　完', sub: '燼星之子　第二季　敬請期待', next: null };
})();
