// 燼星之子 — chapter 3 齒輪夜市城（長大）: the night-market city where children never grow up,
// its rooftops (the paper dragon) and the clockwork palace (the puppet king).
'use strict';
(() => {
  const E = window.EMBER;
  const { MS, R, ORDER } = E.FK;
  const MAPS = E.MAPS;
  const faceAll = (f, d) => { for (const h of f.heroes) h.dir = d; f.animate(false); };
  const npcOf = (f, key) => f.npcs.find((n) => n.key === key);

  // ---------------------------------------------------------------- the city
  MAPS.city = {
    ch: 3, lv: 15, bg: 'bg_map_city', music: 'mu_city', musicVol: 0.35, ambient: 0xc8a8ff, start: [258, 490, 'north'],
    walk: [R(200, 300, 320, 512), R(130, 195, 385, 320), R(228, 150, 288, 200), R(95, 262, 210, 305)],
    blocks: [R(222, 222, 292, 298), R(100, 305, 215, 420), R(365, 270, 512, 470), R(0, 150, 215, 262), R(300, 150, 512, 215), R(380, 215, 512, 262)],
    npcs: [
      { key: 'dingdong', scale: 0.8, at() { return this.flags.dd ? [300, 338, 'west'] : [352, 300, 'south-west']; }, talk(first) { return TALK.dingdong.call(this, first); } },
      { key: 'teller', x: 224, y: 320, dir: 'south-east', talk(first) { return TALK.teller.call(this, first); } },
      { key: 'kid', scale: 0.85, x: 330, y: 296, dir: 'west', when() { return !this.flags.ch3done; }, talk(first) { return TALK.kid.call(this, first); } },
      { key: 'auntie', x: 170, y: 282, dir: 'south', talk(first) { return TALK.auntie.call(this, first); } },
      { key: 'puppeteer', x: 212, y: 455, dir: 'east', talk(first) { return TALK.puppeteer.call(this, first); } },
      { key: 'sugarman', x: 305, y: 410, dir: 'west', talk(first) { return TALK.sugarman.call(this, first); } },
    ],
    spots: [
      { key: 'carousel', x: 257, y: 302, rest: true, talk(first) {
        return { lines: first ? [
          [null, '舊舊的旋轉木馬，一直在轉，可是一點聲音也沒有。'],
          ['jasper', '我可以坐嗎？我可以坐嗎？'],
          ['erin', '坐一圈就好喔。'],
          [null, 'Jasper 坐了七圈。'],
        ] : [['jeff', '在這裡歇一下。……Jasper，不要再坐了，你臉都綠了。']] };
      } },
      { key: 'gate', x: 258, y: 210, talk() {
        if (this.flags.king) return { lines: [[null, '大鐘的指針，終於又開始走了。']] };
        if (this.flags.learned3) return { lines: [[null, '鐘樓的門開著。裡面傳來齒輪轉動的聲音。']] };
        return { lines: [
          [null, '一座黑色的鐘樓。大鐘的指針停在十一點五十九分。'],
          [null, '大門鎖著。鎖孔是一個發條鑰匙的形狀。'],
          ['josh', '城裡沒有白天……是因為時鐘停住了嗎？'],
        ] };
      } },
    ],
    zones: [
      { id: 'festival', rect: R(140, 196, 380, 330), when() { return this.flags.dd && this.flags.teller && this.flags.kid && !this.flags.festival; }, async run() { await EVENTS.festival.call(this); } },
      { id: 'dawn', rect: R(140, 196, 380, 330), when() { return this.flags.king && !this.flags.ch3done; }, async run() { await EVENTS.dawn.call(this); } },
    ],
    exits: [
      { rect: R(336, 216, 368, 240), to: 'roof', at: [200, 436, 'north'], need() { return this.flags.festival && !this.flags.learned3; },
        async blocked() { await this.say([[null, this.flags.learned3 ? '屋頂上已經安靜下來了。' : '一把通往屋頂的木梯。']]); this.pushBack(0, 12); } },
      { rect: R(232, 150, 284, 162), to: 'palace', at: [257, 470, 'north'], need() { return this.flags.learned3 && !this.flags.king; },
        async blocked() { if (!this.flags.king) await this.say([[null, '鐘樓的門鎖著。']]); this.pushBack(0, 12); } },
    ],
    async intro() {
      await this.say([
        [null, '風車的扇葉在夜空裡飛了好久好久，最後掉在一片屋頂上。'],
        [null, '……喀啦。……喀啦。到處都是齒輪轉動的聲音。'],
        ['josh', '這裡是……哪裡？為什麼天這麼黑？我們飛了一整個早上耶。'],
        ['jeff', '齒輪夜市城。聽說這座城，從來沒有天亮過。'],
        ['jasper', '夜市！有夜市！我聞到烤香腸的味道了！'],
        ['erin', '先別亂跑。……這裡好多小孩子。可是一個大人也沒看到。'],
        [null, '街上到處都是孩子。他們在玩、在笑、在追著燈籠跑。'],
        [null, '每個孩子的背上，都插著一支小小的發條鑰匙。'],
      ]);
      E.inv.candy = (E.inv.candy || 0) + 1;
    },
    goal() {
      const f = this.flags;
      if (f.king) return '目標：回到廣場';
      if (f.learned3) return '目標：走進鐘樓（上方的大門）';
      if (f.festival) return '目標：爬上屋頂追紙龍（右上的木梯）';
      const left = [!f.dd && '玩具店前的機器人', !f.teller && '戲台旁的說書人', !f.kid && '廣場上的孩子'].filter(Boolean);
      return left.length ? `目標：逛逛夜市（${left.join('、')}）` : '目標：回到廣場，祭典要開始了';
    },
    auto: [[258, 320], [352, 230], [258, 156]],
  };

  // ---------------------------------------------------------------- the rooftops
  MAPS.roof = {
    ch: 3, lv: 17, bg: 'bg_map_roof', music: 'mu_city', musicVol: 0.3, ambient: 0xffc8a0, start: [200, 436, 'north'],
    walk: [R(130, 418, 265, 452), R(80, 330, 170, 425), R(120, 290, 215, 345), R(170, 250, 270, 300), R(200, 250, 420, 300), R(230, 140, 285, 255),
      R(160, 45, 360, 140), R(360, 120, 430, 150), R(420, 105, 500, 145), R(295, 295, 330, 410), R(300, 380, 400, 420)],
    blocks: [R(290, 232, 335, 262)],
    props: [{ id: 'dragon', tex: 'e_lantern_dragon', x: 258, y: 104, scale: 1.3, hideIf: 'dragon', bob: true }],
    spots: [
      { key: 'clapper', x: 470, y: 128, talk(first) {
        if (this.flags.clapper) return { lines: [[null, '只剩下一根斷掉的燈籠竿。']] };
        return { lines: [
          [null, '屋簷的角落，卡著一塊小小的木頭。'],
          ['josh', '這是……說書人爺爺的驚堂木吧？上面刻著「說到這裡」。'],
          [null, '得到了「說書人的驚堂木」。'],
        ], after() { this.flags.clapper = 1; } };
      } },
      { key: 'crate', x: 360, y: 404, talk(first) {
        return first ? { lines: [[null, '一個被風吹上來的貨箱，裡面有祭典要用的東西。'], [null, '得到了星銀 ×2、夜錫 ×2、大藥草 ×2。']], after() { this.give('starsilver', 2); this.give('nighttin', 2); E.inv.bigherb = (E.inv.bigherb || 0) + 2; } }
          : { lines: [[null, '空的貨箱。']] };
      } },
      { key: 'eaves', x: 110, y: 404, rest: true, talk(first) {
        return { lines: first ? [[null, '屋簷下面剛好可以躲風。底下的夜市，燈火一閃一閃的。'], ['erin', '在這裡休息一下吧。']] : [['jasper', '從這裡看下去，夜市好像一條發光的河。']] };
      } },
    ],
    zones: [{ id: 'dragon', rect: R(170, 50, 350, 128), async run() { await EVENTS.dragon.call(this); } }],
    exits: [{ rect: R(130, 448, 265, 452), to: 'city', at: [345, 256, 'south'] }],
    encounters: { every: [800, 1300], bg: 'roof', table: [['lanterns', 'box_clown'], ['marionette', 'lanterns'], ['kite_swallow', 'kite_swallow'], ['clock_soldier', 'marionette', 'lanterns'], ['ticket_imp', 'riddle_fox'], ['sugar_dragon', 'lanterns'], ['spin_top', 'tin_dog', 'ticket_imp']] },
    async intro() {
      if (this.flags.dragon) return;
      await this.say([
        [null, '屋頂上。燈籠的繩子在風裡搖來搖去。'],
        ['jasper', '紙龍在上面！牠一直往上飛！'],
        ['jeff', '屋頂很滑，大家踩穩。Jasper，牽著哥哥的手。'],
        ['josh', '……為什麼是我。'],
        ['jasper', '因為哥哥的手比較暖。'],
        ['josh', '……好啦。'],
      ]);
    },
    goal() { return this.flags.dragon ? '目標：從木橋回到夜市（下方）' : '目標：沿著屋頂往上，追上紙龍'; },
    auto: [[470, 150], [360, 420], [110, 420], [258, 200], [258, 110], [200, 450]],
  };

  // ---------------------------------------------------------------- the clockwork palace
  MAPS.palace = {
    ch: 3, lv: 20, bg: 'bg_map_palace', music: 'mu_prologue', musicVol: 0.3, ambient: 0xe8c890, start: [257, 470, 'north'],
    walk: [R(180, 200, 335, 495), R(80, 230, 185, 420), R(330, 230, 450, 420), R(185, 150, 330, 215)],
    blocks: [],
    npcs: [{ key: 'ling', x: 120, y: 395, dir: 'east', scale: 0.8, talk(first) { return TALK.ling.call(this, first); } }],
    props: [{ id: 'king', tex: 'e_puppet_king', x: 257, y: 176, scale: 1.4, hideIf: 'king' }],
    spots: [
      { key: 'diary', x: 110, y: 300, talk(first) {
        return { lines: [
          [null, '架子上有一本很厚的工作日誌。封面寫著：「玩具師的手記」。'],
          ['josh', '（翻開）「……今天做好了國王。它會保護城裡的孩子，讓他們每天都開開心心的。」'],
          ['josh', '「……孩子們長大了，一個一個離開了這座城。國王問我：為什麼他們要走？」'],
          ['josh', '「我答不出來。」'],
          ['josh', '最後一頁只寫了一行字：「叮噹，替我把盒子交給那個有燼紅色眼睛的女孩。」'],
          ['erin', '……'],
          ...(first ? [['jeff', '（看了 Erin 一眼）'], [null, '得到了月鉍 ×2。']] : []),
        ], after() { if (first) this.give('moonbismuth', 2); } };
      } },
      { key: 'toys', x: 425, y: 300, talk(first) {
        return first ? { lines: [
          [null, '一整排舊舊的玩具。每一個都有被很用心修過的痕跡。'],
          ['jasper', '這隻青蛙……跟我的好像！'],
          [null, '玩具堆裡藏著一袋銅板，和幾瓶精神茶。'],
          [null, '得到 300 銅板、精神茶 ×2。'],
        ], after() { E.coins += 300; E.inv.tea = (E.inv.tea || 0) + 2; } } : { lines: [['jasper', '（摸摸青蛙的頭）你也在等主人嗎？']] };
      } },
    ],
    zones: [
      { id: 'tempt', rect: R(180, 300, 335, 340), async run() { await EVENTS.tempt.call(this); } },
      { id: 'king', rect: R(185, 150, 330, 226), when() { return this.flags.tempt; }, async run() { await EVENTS.king.call(this); } },
    ],
    exits: [{ rect: R(225, 494, 290, 500), to: 'city', at: [258, 186, 'south'] }],
    encounters: { every: [800, 1300], bg: 'palace', table() {
      if (Math.random() < 0.07) return [['stardust_sprite', 'stardust_sprite']];
      return [['clock_soldier', 'clock_soldier', 'marionette'], ['music_box', 'marionette'], ['block_golem', 'clock_soldier'], ['carousel_horse', 'music_box'], ['shadow_puppet', 'marionette'], ['tumbler', 'spin_top'], ['tin_dog', 'tin_dog', 'clock_soldier'], ['shadow_puppet', 'tumbler']];
    } },
    async intro() {
      await this.say([
        [null, '鐘樓的裡面，是一座玩具做成的宮殿。'],
        [null, '巨大的齒輪在牆上轉，可是正中央的大鐘，一動也不動。'],
        ['jasper', '好多玩具……可是，好安靜。'],
        ['erin', '大家靠近一點。不要走散了。'],
      ]);
    },
    goal() { return this.flags.tempt ? '目標：走到王座前面' : '目標：往宮殿深處走'; },
    auto: [[110, 320], [425, 320], [257, 320], [257, 200]],
  };

  // ---------------------------------------------------------------- people
  const TALK = {
    puppeteer() {
      const f = this.flags;
      if (!f.puppeteer) return { lines: [
        ['皮影戲師傅', '小朋友，來看皮影戲嗎？燈一亮，影子就活過來囉。'],
        ['jasper', '影子！我也會燒影子！'],
        ['皮影戲師傅', '喔？那你一定知道──影子不是黑黑的東西。影子是光的另一半。'],
        ['皮影戲師傅', '光越亮，影子越清楚。所以呀，怕黑的人，其實是還沒找到自己的燈。'],
        ['josh', '……說得好像很有道理。'],
        ['皮影戲師傅', '這塊夜錫，是我做皮影的時候磨下來的，送給會燒影子的小朋友。'],
        [null, '得到了夜錫 ×2。'],
        ['皮影戲師傅', '小心喔，宮殿裡有一位「皮影將軍」從我的戲箱跑掉了。它怕光，也怕燼。'],
      ], after() { f.puppeteer = 1; this.give('nighttin', 2); } };
      if (f.ch3done) return { lines: [['皮影戲師傅', '天亮了，皮影戲不好演囉。……不過沒關係，晚上還會再來的。'], ['皮影戲師傅', '晚上會來，早上也會來。這樣才對嘛。']] };
      if (f.king) return { lines: [['皮影戲師傅', '皮影將軍回到戲箱裡了。謝謝你們。'], ['皮影戲師傅', '它說，它其實也很想看看太陽長什麼樣子。']] };
      return { lines: [['皮影戲師傅', '燈要亮，戲才演得下去。人也是這樣。']] };
    },
    sugarman() {
      const f = this.flags;
      if (!f.sugarman) return { lines: [
        ['吹糖人爺爺', '吹糖人喔──要什麼吹什麼！小龍、小兔、小青蛙！'],
        ['jasper', '青蛙！我要青蛙！'],
        [null, '爺爺鼓起臉頰，呼──地一吹，一隻亮晶晶的糖青蛙就出現了。'],
        ['jasper', '哇啊……牠跟我的鐵皮青蛙一模一樣！'],
        ['吹糖人爺爺', '嘿嘿，我在這裡吹了好多年的糖。以前城裡的孩子，每個都來排隊。'],
        ['吹糖人爺爺', '現在他們都看不到我了。……你們看得到我，真好。'],
        ['erin', '爺爺，這個多少錢？'],
        ['吹糖人爺爺', '不用錢！看得到我的客人，第一隻都免費！'],
        [null, '得到了糖果 ×2。'],
        ['吹糖人爺爺', '對了，屋頂上有幾隻吹糖小龍飛走了。黏黏的，打的時候用火燒最快。'],
      ], after() { f.sugarman = 1; E.inv.candy = (E.inv.candy || 0) + 2; } };
      if (f.ch3done) return { lines: [['吹糖人爺爺', '天一亮，好多孩子都跑來排隊了！'], ['吹糖人爺爺', '哈哈，忙不過來囉！']] };
      return { lines: [['吹糖人爺爺', '糖要趁熱吹，吹慢了就硬掉囉。'], ['jasper', '（舔著糖青蛙）……捨不得吃。']] };
    },
    ling() {
      const f = this.flags;
      if (!f.ling) return { lines: [
        [null, '玩具架的後面，躲著一個穿黃色雨衣的小女孩。'],
        ['小鈴', '……噓！不要讓士兵看到我！'],
        ['erin', '妳怎麼一個人在這裡？'],
        ['小鈴', '我叫小鈴。我的兔兔被王收走了，我是偷偷跑進來找它的。'],
        ['小鈴', '……可是我找到了。（抱緊布兔子）它一直在這裡等我。'],
        ['jasper', '那妳為什麼還不出去？'],
        ['小鈴', '因為……外面太黑了，我不敢一個人走回去。'],
        ['josh', '……等我們打完國王，天就會亮了。到時候妳就可以自己走回去。'],
        ['小鈴', '真的嗎？那……這個給你們。是我在宮殿裡撿到的亮亮的石頭。'],
        [null, '得到了星銀 ×2、月鉍 ×1。'],
      ], after() { f.ling = 1; this.give('starsilver', 2); this.give('moonbismuth'); } };
      return { lines: [['小鈴', '……天亮了的話，我要第一個跑出去。'], ['小鈴', '兔兔也說要第一個。']] };
    },
    dingdong() {
      const f = this.flags;
      if (!f.dd) return { lines: [
        ['叮噹', '……嗶。嗶嗶。偵測到……偵測到……'],
        ['叮噹', '主人！！'],
        [null, '一個圓滾滾的發條機器人，衝過來抱住了 Jasper 的腿。'],
        ['jasper', '咦？我？我是主人？'],
        ['叮噹', '是的！叮噹等了主人一百年！一百年零三個月又四天！'],
        ['josh', '……他才八歲。'],
        ['叮噹', '主人身上有「那個味道」！燼的味道！叮噹的鼻子不會錯！'],
        ['jeff', '機器人有鼻子嗎？'],
        ['叮噹', '沒有。'],
        ['叮噹', '各位客人請用茶！（端出一杯黑黑的東西）'],
        ['jeff', '（喝了一口）……這是機油。'],
        ['叮噹', '叮噹最好的機油！'],
        ['erin', '（拼命忍住笑）'],
        ['叮噹', '叮噹有一個禮物，要送給「那個女孩」。可是叮噹一直找不到她。'],
        ['叮噹', '主人不是女孩。可是叮噹決定先跟著主人！'],
        ['jasper', '耶！我有機器人了！哥你看！'],
        ['josh', '……哼。我才不羨慕。'],
      ], after() { f.dd = 1; } };
      if (f.king) return { lines: [['叮噹', '主人……叮噹的發條，好像快要轉完了。'], ['叮噹', '可是沒關係。叮噹覺得，就快要找到她了。']] };
      if (f.dragon) return { lines: [['叮噹', '主人好厲害！把紙龍打下來了！'], ['叮噹', '叮噹也想跟去鐘樓……可是叮噹的腳，走不了那麼遠了。']] };
      return { lines: [['叮噹', '主人要去哪裡，叮噹就去哪裡！'], ['josh', '（小聲）……他都不跟著我。']] };
    },
    teller(first) {
      const f = this.flags;
      if (!f.teller) return { lines: [
        ['說書人', '啪！（拍了一下扇子）各位看官──今晚要說的，是一家四口逃亡記！'],
        ['jasper', '那是我們耶！'],
        ['說書人', '話說灰風鎮有個小弟弟，吃了一顆難吃的糖，鐵皮青蛙就跳了起來！'],
        ['說書人', '爸爸一錘打倒礦坑守衛，媽媽在麥田裡安撫了稻草收割者……'],
        ['josh', '他怎麼什麼都知道？'],
        ['說書人', '然後那個叫「燼娜」的女孩呢，其實就是──'],
        ['說書人', '……'],
        ['說書人', '啪！今天就說到這裡！欲知後事如何，且聽下回分解！'],
        ['erin', '……'],
        ['說書人', '（小聲）老人家記性不好，常常說太多。別放在心上。'],
        ['說書人', '對了，今晚是紙龍燈祭典。城裡的孩子們，一年就盼這一晚。'],
      ], after() { f.teller = 1; } };
      if (f.ch3done) return { lines: [
        ['說書人', '各位看官，下一回──霜信森林！雪地裡有一百封沒寄出去的信，其中一封，是寫給 Jeff 的──'],
        ['說書人', '……啪！我什麼都沒說！'],
        ['jeff', '……寫給我的信？'],
      ] };
      if (f.clapper && !f.clapperDone) return { lines: [
        ['josh', '爺爺，這是你的驚堂木嗎？在屋頂上找到的。'],
        ['說書人', '哎呀！我還以為被紙龍吃掉了！沒有它，我說到一半都停不下來！'],
        ['說書人', '謝謝你，小學者。這些是說書賺的，你們拿去用吧。'],
        [null, '得到 250 銅板、星銀 ×1、雷鈷 ×1。'],
      ], after() { f.clapperDone = 1; E.coins += 250; this.give('starsilver'); this.give('thundercobalt'); this.bonusExp(50); } };
      if (f.dragon) return { lines: [
        ['說書人', '話說那紙龍被打下屋頂，嘴裡吐出一把發條鑰匙……'],
        ['說書人', '鐘樓裡住的那位王啊，其實是──啪！'],
        ['jasper', '又來了！'],
        ...(f.clapper ? [] : [['說書人', '對了……紙龍亂飛的時候，把我的驚堂木撞上屋頂了。你們要是在上面看到，幫我撿回來好不好？']]),
      ] };
      if (f.festival) return { lines: [['說書人', '紙龍往屋頂上跑了！快追啊，各位英雄！'], ['說書人', '（小聲）……木梯在右上，玩具攤旁邊。']] };
      return { lines: [['說書人', '這座城啊，孩子們看大人，都像隔著一層霧。'], ['說書人', '所以大人們都只能在旁邊擺攤，遠遠地看著。']] };
    },
    kid() {
      const f = this.flags;
      if (!f.kid) return { lines: [
        ['小風', '你們是新來的？要不要一起玩？我們在玩鬼抓人！'],
        ['jasper', '要！'],
        ['erin', '你叫什麼名字？你的爸爸媽媽呢？'],
        ['小風', '我叫小風。我十歲。'],
        ['小風', '……我已經十歲很久很久了。'],
        ['josh', '很久……是多久？'],
        ['小風', '不知道。這裡沒有白天，所以也沒有明天。大家一直玩、一直玩，也不會累。'],
        ['小風', '我好像有媽媽。她會做很甜很甜的東西。'],
        ['小風', '可是我想不起來她的臉了。'],
        ['erin', '……'],
        ['小風', '不過沒關係！王說，留在這裡就永遠不會難過了！'],
        ['jeff', '王？'],
        ['小風', '住在鐘樓裡的王。他給我們每個人一支發條鑰匙，這樣我們就可以一直玩。'],
      ], after() { f.kid = 1; } };
      if (f.learned3) return { lines: [['小風', '你們要去鐘樓？'], ['小風', '……如果你們見到王，可以幫我問他一件事嗎？'], ['小風', '「我可以回家嗎？」']] };
      return { lines: [['小風', '紙龍燈祭典最好玩了！'], ['小風', '……可是每年都一樣。每一年，都一模一樣。']] };
    },
    auntie() {
      const f = this.flags;
      if (!f.auntie) return { lines: [
        ['糖葫蘆阿姨', '來來來！糖葫蘆！又甜又脆！一串只要十五！'],
        ['jasper', '阿姨，為什麼小朋友都不來買？'],
        ['糖葫蘆阿姨', '他們看不見我們啦。在這座城裡，大人對孩子來說，就像一團霧。'],
        ['糖葫蘆阿姨', '我每天晚上都來這裡擺攤。我在等我兒子。'],
        ['糖葫蘆阿姨', '他十歲那年，說要去夜市看紙龍，就再也沒有回家了。'],
        ['糖葫蘆阿姨', '他最愛吃我做的糖葫蘆。所以我每天都做，說不定哪天他會聞到。'],
        ['erin', '……他叫什麼名字？'],
        ['糖葫蘆阿姨', '阿風。風車的風。'],
        ['jasper', '（小聲）……小風？'],
        ['糖葫蘆阿姨', '好啦！別哭喪著臉！要買什麼儘管說，金屬片阿姨這裡也有！'],
      ], async after() { f.auntie = 1; await this.shop('糖葫蘆阿姨的攤子', ['herb', 'bigherb', 'tea', 'candy', 'dew', 'bread'], METAL_KEYS); } };
      if (f.ch3done) return { lines: [['糖葫蘆阿姨', '（緊緊牽著小風的手）……謝謝你們。真的，謝謝你們。']] };
      return { lines: [['糖葫蘆阿姨', '要買點什麼嗎？今天的糖葫蘆特別甜！']], async after() { await this.shop('糖葫蘆阿姨的攤子', ['herb', 'bigherb', 'tea', 'candy', 'dew', 'bread'], METAL_KEYS); } };
    },
  };

  // ---------------------------------------------------------------- story events
  const EVENTS = {
    async festival() {
      faceAll(this, 'north');
      await this.say([
        [null, '咚──！咚──！廣場上響起了鼓聲。'],
        ['說書人', '紙龍燈祭典，開──始──！'],
        [null, '一條好長好長的紙龍燈，從鐘樓的方向飛了過來。龍身上掛滿了燈籠，亮得像一條銀河。'],
        ['jasper', '哇啊啊啊──！好漂亮！'],
        ['小風', '每年都一樣漂亮！每年都……'],
        [null, '紙龍在廣場上空轉了一圈。然後，它的眼睛，變成了紅色。'],
        ['josh', '……牠的眼睛為什麼在發光？'],
        ['叮噹', '警告！警告！紙龍的發條，轉太緊了！'],
        [null, '轟──！紙龍噴出一陣火，燈籠一個接一個燒了起來！'],
        ['jeff', '大家退後！Erin，帶孩子們──'],
        ['jasper', '小風還在下面！'],
        [null, 'Jasper 衝了出去，把小風撲倒在地上。火從他們頭頂上擦過去。'],
        ['erin', 'Jasper！！'],
        ['jasper', '……沒、沒事！我們都沒事！'],
        ['小風', '……你為什麼要救我？我們才剛認識。'],
        ['jasper', '因為我們剛剛一起玩鬼抓人啊。'],
        [null, '紙龍尖叫一聲，往屋頂上飛走了。'],
        ['叮噹', '紙龍嘴裡……有鐘樓的發條鑰匙！叮噹看到了！'],
        ['jeff', '……我們去追。右上有木梯可以上屋頂。'],
        ['erin', 'Jasper，等一下。'],
        ['erin', '（緊緊抱住他）……下次，先叫媽媽。好不好？'],
        ['jasper', '……好。'],
      ]);
      this.flags.festival = 1;
      this.bonusExp(40);
    },
    async dragon() {
      faceAll(this, 'north');
      await this.say([
        [null, '最高的屋頂上。紙龍盤在燈籠的繩子上，身邊圍著一圈燒起來的紙燈籠。'],
        ['夜市紙龍燈', '吼──！祭典……祭典不可以結束！明年……還要一模一樣！'],
        ['josh', '牠被那些燈籠保護著。不先把燈籠打掉，打不到牠的本體。'],
        ['jeff', '紙怕冰、也怕影子。Josh 用霜鎳，Jasper 用夜錫。'],
        ['jasper', '我要用影子把燈籠一個一個咬掉！'],
      ]);
      await this.fight({ bg: 'roof', music: 'boss', enemies: ['lantern_dragon', 'lanterns', 'lanterns'], half: [
        ['夜市紙龍燈', '……每一年……孩子們都在下面笑……我只想……讓他們一直笑……'],
        ['josh', '可是一模一樣的笑，不是真的笑啊！'],
      ] });
      if (this.props.dragon) { this.tweens.add({ targets: this.props.dragon, alpha: 0, duration: 2000 }); }
      await this.say([
        [null, '紙龍慢慢地落在屋頂上，變回了一個普普通通的、破掉的紙燈籠。'],
        [null, '它的嘴裡，掉出了一把黃銅色的發條鑰匙。'],
        [null, '得到了「鐘樓的發條鑰匙」。'],
      ]);
      this.flags.dragon = 1;
      this.bonusExp(60);
      await this.say([
        [null, '那天晚上，一家人坐在最高的屋頂上，看著底下的夜市。'],
        ['jasper', '媽媽，妳以前也會在晚上唱歌給我們聽。那首歌叫什麼名字？'],
        ['erin', '……它沒有名字。是我媽媽唱給我聽的。'],
        ['josh', '媽……那個人，為什麼叫妳「燼娜」？'],
        ['erin', '……'],
        ['jeff', '……Erin。'],
        ['erin', '沒關係。……燼娜，是我很小很小的時候的名字。我媽媽這樣叫我。'],
        ['erin', '後來我進了鑄塔，就不想再用那個名字了。就這樣而已。'],
        ['jasper', '燼娜……好好聽。'],
        ['erin', '（笑了）那以後只有你可以這樣叫。'],
        ['josh', '……就這樣而已？'],
        ['erin', '今天，就這樣而已。……等你們再大一點，媽媽全部都告訴你們。好不好？'],
        ['josh', '……嗯。'],
      ]);
      await this.say([
        ['jeff', '對了。你們兩個打紙龍的時候，配合得很好。'],
        ['jeff', 'Jasper 的影子，追著 Josh 的星光跑。'],
        ['josh', '是他一直跟著我啦。'],
        ['jasper', '因為哥哥的星星會告訴我，影子在哪裡！'],
        ['erin', '那爸爸也來學一個。Jasper 的青蛙，載得動爸爸嗎？'],
        ['jasper', '我叫牠變大就好啦！'],
        ['jeff', '……我不要騎青蛙。'],
      ]);
      await this.learn(3);
      await this.say([
        [null, '新的連攜技：「青蛙騎士」（Jasper 燒鏽銅＋Jeff 燒燼鐵）、「影星」（Jasper 燒夜錫＋Josh 燒星銀）。'],
        [null, '全家都在燒的時候，可以選新的合體技「夜市大遊行」：八種金屬輪流出場！'],
        ['jeff', '……好吧。如果是為了你們，青蛙我也騎。'],
      ]);
      this.flags.learned3 = 1;
      this.bonusExp(40);
    },
    async tempt() {
      faceAll(this, 'north');
      this.flags.tempt = 1;
      await this.say([
        [null, '大廳的正中央，所有的玩具同時轉過頭來。'],
        ['？？？', '……又有孩子來了。歡迎、歡迎。'],
        [null, '一個好高好高的發條傀儡，坐在王座上。它身上垂下好幾百條線。'],
        ['發條傀儡王', '我是這座城的王。我讓孩子們，永遠都不用長大。'],
        ['jeff', '把孩子們還給他們的爸爸媽媽。'],
        ['發條傀儡王', '還？長大有什麼好？長大了，就要離開家。長大了，爸爸媽媽就會變老。'],
        ['發條傀儡王', '長大了……就會被忘記。'],
        [null, '一條線，悄悄地纏上了 Josh 的手腕。'],
        ['發條傀儡王', '……可是你不一樣，小哥哥。你想長大，對不對？'],
        ['發條傀儡王', '你看到了。媽媽的手上都是鏽。爸爸每次都擋在最前面。'],
        ['發條傀儡王', '你想要快一點變強，強到可以保護全家。'],
        ['發條傀儡王', '我可以讓你，馬上變成大人。'],
        ['josh', '……馬上？'],
      ]);
      const c = await this.flist([{ label: '「……我想要變強。」', desc: 'Josh 往前走了一步' }, { label: '「我不要。」', desc: 'Josh 想要拒絕……' }], { title: 'Josh 要怎麼回答？', desc: true });
      if (c === 0) await this.say([
        ['josh', '……我想要變強。我不想再看到媽媽受傷了。'],
        [null, 'Josh 的身上，開始冒出細細的齒輪。他的影子，一下子變得好長、好長──'],
      ]);
      else await this.say([
        ['josh', '我不要。……我、我不要。'],
        [null, '可是 Josh 的腳，還是往前走了一步。線越纏越緊，他的影子一下子變得好長、好長──'],
      ]);
      await this.say([
        ['jasper', '哥哥！！'],
        [null, 'Jasper 從後面抱住了 Josh，用盡全身的力氣往回拉。'],
        ['jasper', '我不要大人哥哥！'],
        ['jasper', '我要現在的哥哥！會跟我搶布丁、會牽我的手、會偷偷幫我寫作業的哥哥！'],
        ['josh', '……Jasper。'],
        ['jasper', '你如果一下子變成大人，就不會陪我玩了！'],
        [null, '線，啪地一聲斷了。'],
        ['josh', '……我才沒有偷偷幫你寫作業。'],
        ['jasper', '有！數學！'],
        ['josh', '……那是因為你真的太爛了。'],
        ['jeff', '（一隻手放在 Josh 的肩膀上）……要變強，慢慢來。我們等你。'],
        ['erin', '保護家人的事，交給大人就好。你只要負責……當我們的孩子。'],
        ['josh', '……嗯。'],
        ['發條傀儡王', '……為什麼？為什麼不要？我是在保護你們啊！'],
      ]);
      this.bonusExp(30);
    },
    async king() {
      faceAll(this, 'north');
      await this.say([
        ['發條傀儡王', '我不會讓任何一個孩子離開！再也不會！'],
        ['jeff', '它的身體是發條做的。先打破它的裝甲，或讓鏽爬上去。'],
        ['josh', '星銀和鏽銅！它怕這兩種！'],
        ['jasper', '小心它的線！被纏住就動不了了！'],
      ]);
      await this.fight({ bg: 'palace', music: 'boss', enemies: ['puppet_king', 'clock_soldier', 'clock_soldier'], half: [
        ['發條傀儡王', '玩具師說……要讓孩子們每天都開開心心的……'],
        ['發條傀儡王', '可是他們長大了……一個一個都走了……連玩具師也走了……'],
        ['jasper', '他們長大了，還是會記得你啊！我長大了，也會記得我的青蛙！'],
        ['josh', '我會長大。慢慢地，跟大家一起。'],
      ] });
      if (this.props.king) { this.tweens.add({ targets: this.props.king, alpha: 0.25, duration: 2500 }); }
      await this.say([
        [null, '傀儡王的線，一條一條地鬆開了。它的胸口打開，裡面是一個小小的八音盒。'],
        [null, '八音盒上刻著一行字：「願孩子們永遠快樂。」'],
        ['發條傀儡王', '……我……做錯了嗎……'],
        ['erin', '你沒有錯。你只是太愛他們了。'],
        ['erin', '可是快樂，不是不讓他們長大。'],
        ['erin', '是他們長大的時候，有人陪在旁邊。'],
        ['發條傀儡王', '……陪在……旁邊……'],
        [null, '傀儡王把手伸向大鐘，輕輕地，撥了一下指針。'],
        [null, '……喀。'],
        [null, '停了一百年的大鐘，開始走了。'],
        ['發條傀儡王', '……去吧。孩子們。……回家吧。'],
      ]);
      this.flags.king = 1;
      this.bonusExp(80);
      this.leave('city', [258, 186, 'south']);
    },
    async dawn() {
      faceAll(this, 'south');
      this.setMusic('mu_tears', 0.4);
      await this.say([
        [null, '噹──。噹──。鐘樓響了十二下。'],
        [null, '東邊的天空，慢慢地變成了淡淡的藍色。'],
        ['josh', '天……亮了。'],
      ]);
      this.cameras.main.flash(1600, 255, 230, 190);
      await this.wait(900);
      await this.say([
        [null, '孩子們背上的發條鑰匙，一支一支地掉在地上。'],
        [null, '他們揉揉眼睛，好像剛從一個很長很長的夢裡醒過來。'],
        ['小風', '……好亮。'],
        ['小風', '那邊……那個擺攤的人……'],
        ['糖葫蘆阿姨', '……'],
        ['小風', '……媽？'],
        ['糖葫蘆阿姨', '阿風……？'],
        ['小風', '媽！！'],
        [null, '小風跑過去，撲進阿姨的懷裡。糖葫蘆掉了一地。'],
        ['糖葫蘆阿姨', '你跑去哪裡了……你跑去哪裡了啊……'],
        ['小風', '對不起……對不起……我一直在玩……我忘記回家了……'],
        ['糖葫蘆阿姨', '沒關係……回來就好……回來就好……'],
        ...(this.flags.ling ? [[null, '廣場的另一邊，穿黃色雨衣的小鈴抱著布兔子，第一個跑出了鐘樓。']] : []),
        ['jasper', '（拉著 Erin 的衣角，什麼也沒說）'],
        ['erin', '（蹲下來，把 Jasper 和 Josh 一起抱住）'],
      ]);
      await this.say([
        ['叮噹', '……主人。'],
        [null, '叮噹慢慢地走了過來。它的發條，轉得好慢好慢。'],
        ['叮噹', '叮噹……找到她了。'],
        [null, '叮噹沒有走向 Jasper。它停在 Erin 的前面，抬起頭。'],
        ['叮噹', '燼紅色的眼睛。……燼娜小姐。'],
        ['erin', '……你怎麼會知道這個名字？'],
        ['叮噹', '做叮噹的人說：等一百年，會有一個燼紅色眼睛的女孩來到這座城。'],
        ['叮噹', '她會帶著她的孩子們。'],
        ['叮噹', '要把這個盒子，交給她。'],
        [null, '叮噹把一直抱在懷裡的禮物盒，放在 Erin 的手上。'],
        [null, '盒子裡，是一個舊舊的八音盒。'],
      ]);
      this.setMusic('mu_lullaby', 0.5);
      await this.say([
        [null, '……叮、叮、叮咚……'],
        ['jasper', '……這首歌。'],
        ['josh', '是媽媽每天晚上唱的那首。'],
        ['erin', '……這是……我媽媽唱給我聽的歌……'],
        ['erin', '我以為……全世界只剩下我記得了……'],
        ['叮噹', '做叮噹的人說：「如果她的孩子們也聽得到這首歌，叮噹的工作就完成了。」'],
        ['叮噹', '……主人。'],
        ['jasper', '叮噹？'],
        ['叮噹', '叮噹不是主人的機器人。……對不起。'],
        ['叮噹', '可是跟著主人的這幾天，叮噹……很開心。'],
        ['jasper', '你是我的機器人！你就是！'],
        ['叮噹', '……嗶。'],
        [null, '叮噹的發條，停了。'],
        ['jasper', '叮噹？……叮噹！'],
        [null, 'Jasper 拼命地轉叮噹背上的鑰匙。一圈、兩圈、十圈。叮噹再也沒有動。'],
        ['jasper', '（哭）為什麼……我轉了好多圈了……'],
        ['jeff', '（跪下來，把 Jasper 抱進懷裡）……他做完他的工作了。'],
        ['jeff', '他等了一百年，就是為了今天。……他最後是笑著的。你看。'],
        [null, '叮噹圓圓的玻璃眼睛裡，還留著一點點淡藍色的光。'],
        ['erin', '（輕輕跟著八音盒，唱起了那首沒有名字的歌）'],
        [null, '天，完全亮了。'],
      ]);
      await this.say([
        [null, '離開齒輪夜市城的早上。'],
        ['糖葫蘆阿姨', '這些糖葫蘆，帶在路上吃。……謝謝你們把阿風帶回來。'],
        ['小風', 'Jasper！你要記得我喔！我會長大的！長得比你高！'],
        ['jasper', '才不會！我會比你高！'],
        ['說書人', '各位看官，這一回，就說到這裡。'],
        [null, 'Jasper 的口袋裡，裝著叮噹胸口的一顆小齒輪。'],
        ['jasper', '（握著齒輪）……叮噹，我們一起去下一個地方。'],
        [null, '得到了「叮噹的齒輪」。'],
      ]);
      E.inv.candy = (E.inv.candy || 0) + 3;
      this.flags.dingdongGear = 1;
      this.flags.ch3done = 1;
      this.bonusExp(60);
      await this.ending();
    },
  };

  E.CHAPTER_END[3] = { title: '第三章　齒輪夜市城　完', sub: '永遠是夜晚的城，第一次迎來了早晨。', next: null };
  void npcOf;
})();
