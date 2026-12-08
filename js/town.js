// 燼星之子 — 灰風鎮: the explorable town before the mine (walk, talk, then head into the old mine road).
'use strict';
(() => {
  const { W, H, FONT, SERIF, ambient, Game, AUTO } = window.EMBER;
  const MS = 3;            // map pixel scale (512 -> 1536)
  const CS = 2;            // character scale
  const SPEED = 240;
  const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const S = (d) => DIRS.indexOf(d);
  // blocked areas in map pixels (x0, y0, x1, y1)
  const BLOCKS = [
    [0, 0, 512, 64], [0, 64, 204, 120], [262, 64, 512, 118], [262, 60, 372, 186],
    [372, 60, 512, 186], [410, 186, 512, 238], [0, 120, 100, 228], [100, 120, 186, 170], [104, 166, 182, 242],
    [0, 222, 92, 252], [232, 232, 282, 286], [48, 294, 192, 448], [334, 306, 444, 452], [384, 242, 494, 342],
    [112, 452, 192, 512], [334, 452, 422, 512], [0, 252, 44, 512], [468, 338, 512, 512], [440, 238, 512, 250],
    [204, 314, 222, 352], [286, 314, 306, 352], [198, 448, 222, 484], [288, 448, 312, 484], [184, 138, 202, 168],
    [40, 458, 114, 484], [420, 458, 470, 484], [0, 500, 512, 512],
  ];
  const MINE = [204, 96, 262, 124];
  const NPCS = [
    { key: 'glenn',  x: 233, y: 140, dir: 'south' },
    { key: 'granny', x: 146, y: 254, dir: 'south' },
    { key: 'lily',   x: 304, y: 270, dir: 'south-west' },
    { key: 'lan',    x: 322, y: 296, dir: 'west' },
    { key: 'patrol', x: 256, y: 490, dir: 'south' },
  ];
  const WELL = { x: 257, y: 290 };

  class Town extends Phaser.Scene {
    constructor() { super('Town'); }

    create() {
      this.cameras.main.fadeIn(800, 0, 0, 0);
      const WW = 512 * MS;
      this.add.image(0, 0, 'bg_town').setOrigin(0).setScale(MS).setDepth(0);
      this.cameras.main.setBounds(0, 0, WW, WW);
      this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(880).setAlpha(0.85);
      ambient(this, 0xffc890).setScrollFactor(0);
      this.blocks = BLOCKS.map(([a, b, c, d]) => new Phaser.Geom.Rectangle(a * MS, b * MS, (c - a) * MS, (d - b) * MS));
      this.keyHandler = null; this.clickHandler = null;
      this.input.keyboard.on('keydown', (e) => {
        if (this.keyHandler) return this.keyHandler(e.code);
        if (['Enter', 'Space', 'KeyZ'].includes(e.code)) this.interact();
      });
      this.input.on('pointerdown', (p) => {
        if (this.clickHandler) return this.clickHandler(p);
        if (this.busy) return;
        const n = this.nearest(140);
        const wx = p.worldX, wy = p.worldY;
        const hit = this.things().find((t) => Phaser.Math.Distance.Between(wx, wy, t.x, t.y - 50) < 60);
        if (hit && n === hit) return this.interact();
        this.target = { x: wx, y: wy, then: hit || null };
      });
      this.keys = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
      // the family: Jeff leads, the others follow his footsteps
      const order = ['jeff', 'erin', 'josh', 'jasper'];
      const sx = 252 * MS, sy = 425 * MS;
      this.heroes = order.map((k, i) => {
        const spr = this.add.sprite(sx, sy + i * 30, `w_${k}_rot`, S('north')).setOrigin(0.5, 0.9).setScale(CS * (k === 'josh' ? 0.9 : k === 'jasper' ? 0.84 : 1));
        return { key: k, spr, dir: 'north', down: false };
      });
      this.lead = this.heroes[0];
      this.noHop = true;   // speakers don't hop here: their positions are live
      this.trail = [];
      for (let i = 0; i < 80; i++) this.trail.push({ x: sx, y: sy + i * 3 });
      this.npcs = NPCS.map((n) => {
        const spr = this.add.sprite(n.x * MS, n.y * MS, `n_${n.key}_rot`, S(n.dir)).setOrigin(0.5, 0.9).setScale(CS * (n.key === 'lily' ? 0.84 : n.key === 'granny' ? 0.92 : 1)).setDepth(n.y * MS);
        spr.setInteractive({ useHandCursor: true });
        return { ...n, x: n.x * MS, y: n.y * MS, spr, talked: 0, name: window.EMBER.MAN.npcs[n.key] };
      });
      this.well = { key: 'well', x: WELL.x * MS, y: WELL.y * MS, talked: 0 };
      for (const n of this.npcs) this.blocks.push(new Phaser.Geom.Rectangle(n.x - 22, n.y - 18, 44, 26));
      this.prompt = this.add.text(0, 0, '！', { fontFamily: SERIF, fontSize: 30, fontStyle: '900', color: '#ffe08a', stroke: '#2a1408', strokeThickness: 6 }).setOrigin(0.5).setDepth(5000).setVisible(false);
      this.tweens.add({ targets: this.prompt, scale: 1.2, duration: 400, yoyo: true, repeat: -1 });
      this.goal = this.add.text(20, H - 20, '', { fontFamily: FONT, fontSize: 22, color: '#fff3d6', backgroundColor: '#000000aa', padding: { x: 12, y: 6 } }).setOrigin(0, 1).setScrollFactor(0).setDepth(1500);
      this.hint = this.add.text(W - 20, H - 20, '方向鍵／WASD 移動　Enter 對話　也可以用滑鼠點', { fontFamily: FONT, fontSize: 18, color: '#d8cdb8', backgroundColor: '#00000088', padding: { x: 10, y: 4 } }).setOrigin(1, 1).setScrollFactor(0).setDepth(1500);
      this.cameras.main.startFollow(this.lead.spr, true, 0.12, 0.12);
      for (const d of DIRS) for (const k of order) {
        const key = `walk_${k}_${d}`;
        if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(`w_${k}_${d}`), frameRate: 10, repeat: -1 });
      }
      this.bonus = {};
      this.music = this.sound.add('mu_town', { loop: true, volume: 0 });
      this.music.play(); this.tweens.add({ targets: this.music, volume: 0.4, duration: 1500 });
      this.busy = true;
      this.time.delayedCall(900, async () => {
        await this.say([
          [null, '灰風鎮，入夜。帝國的收爐官就要來了。'],
          ['jeff', '大家準備好，就到礦坑口找葛倫叔。走之前……跟鎮上的人道個別吧。'],
          ['jasper', '我可以跟小莉說再見嗎？'],
          ['erin', '可以。但是不能說我們要去哪裡，知道嗎？'],
        ]);
        this.setGoal('目標：到北邊的礦坑口找葛倫爺爺');
        this.busy = false;
        if (AUTO) this.autoplay();
      });
      window.__scene = 'Town';
    }

    setGoal(t) { this.goal.setText(t); }
    things() { return [...this.npcs, this.well]; }
    nearest(r) {
      const p = this.lead.spr;
      let best = null, bd = r;
      for (const t of this.things()) {
        const d = Phaser.Math.Distance.Between(p.x, p.y, t.x, t.y);
        if (d < bd) { bd = d; best = t; }
      }
      return best;
    }

    blocked(x, y) {
      const r = new Phaser.Geom.Rectangle(x - 16, y - 10, 32, 14);
      return this.blocks.some((b) => Phaser.Geom.Intersects.RectangleToRectangle(r, b));
    }

    update(t, dtMs) {
      if (this.busy) { this.animate(false); return; }
      const dt = Math.min(dtMs, 50) / 1000;
      const k = this.keys;
      let vx = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
      let vy = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
      const p = this.lead.spr;
      if (vx || vy) this.target = null;
      else if (this.target) {
        const dx = this.target.x - p.x, dy = this.target.y - p.y, d = Math.hypot(dx, dy);
        const near = this.target.then && Phaser.Math.Distance.Between(p.x, p.y, this.target.then.x, this.target.then.y) < 110;
        if (d < 8 || near) {
          const then = this.target.then; this.target = null;
          if (then) { this.interact(); return; }
        } else { vx = dx / d; vy = dy / d; }
      }
      let moved = false;
      if (vx || vy) {
        const n = Math.hypot(vx, vy); vx /= n; vy /= n;
        const nx = p.x + vx * SPEED * dt, ny = p.y + vy * SPEED * dt;
        if (!this.blocked(nx, p.y)) { p.x = nx; moved = true; }
        if (!this.blocked(p.x, ny)) { p.y = ny; moved = true; }
        if (!moved && this.target) this.target = null;
        this.lead.dir = DIRS[(Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) + 8) % 8];
        if (moved) {
          const last = this.trail[0];
          if (Phaser.Math.Distance.Between(last.x, last.y, p.x, p.y) > 3) this.trail.unshift({ x: p.x, y: p.y });
          if (this.trail.length > 200) this.trail.pop();
        }
        if (Phaser.Geom.Rectangle.Contains(new Phaser.Geom.Rectangle(MINE[0] * MS, MINE[1] * MS, (MINE[2] - MINE[0]) * MS, (MINE[3] - MINE[1]) * MS), p.x, p.y)) this.enterMine();
      }
      // followers walk in Jeff's footsteps
      this.heroes.forEach((h, i) => {
        if (i === 0) return;
        const q = this.trail[Math.min(this.trail.length - 1, i * 17)];
        const dx = q.x - h.spr.x, dy = q.y - h.spr.y;
        h.moving = Math.hypot(dx, dy) > 0.5;
        if (h.moving) h.dir = DIRS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
        h.spr.setPosition(q.x, q.y);
      });
      this.lead.moving = moved;
      this.animate(true);
      const n = this.nearest(120);
      if (n) this.prompt.setPosition(n.x, n.y - (n.key === 'well' ? 90 : 130)).setVisible(true); else this.prompt.setVisible(false);
    }

    animate(live) {
      for (const h of this.heroes) {
        h.spr.setDepth(h.spr.y);
        if (live && h.moving) h.spr.play(`walk_${h.key}_${h.dir}`, true);
        else { h.spr.stop(); h.spr.setTexture(`w_${h.key}_rot`, S(h.dir)); }
      }
    }

    face(n) {
      if (!n.spr) return;
      const dx = this.lead.spr.x - n.x, dy = this.lead.spr.y - n.y;
      n.spr.setFrame(S(DIRS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]));
      const back = n.dir;
      return () => n.spr.setFrame(S(back));
    }

    give(metal, n = 1) {
      this.bonus[metal] = (this.bonus[metal] || 0) + n;
      this.sound.play('s_heal', { volume: 0.5 });
    }

    async interact() {
      if (this.busy) return;
      const n = this.nearest(120);
      if (!n) return;
      this.busy = true; this.target = null;
      this.prompt.setVisible(false);
      const restore = this.face(n);
      const first = n.talked++ === 0;
      const L = TALK[n.key](first, this);
      await this.say(L.lines);
      if (L.after) await L.after.call(this);
      if (restore && n.key !== 'glenn') restore();
      this.busy = false;
    }

    async enterMine() {
      if (this.busy || this.leaving) return;
      const glenn = this.npcs.find((n) => n.key === 'glenn');
      if (!glenn.talked) {
        this.busy = true;
        await this.say([['jeff', '先跟葛倫叔打聲招呼再走。']]);
        this.lead.spr.y += 40; this.trail.unshift({ x: this.lead.spr.x, y: this.lead.spr.y });
        this.busy = false; return;
      }
      this.leaving = true; this.busy = true;
      this.tweens.add({ targets: this.music, volume: 0, duration: 900 });
      this.cameras.main.fadeOut(900, 0, 0, 0);
      this.time.delayedCall(950, () => { this.music.stop(); this.scene.start('Game', { step: 0, bonus: this.bonus }); });
    }

    async autoplay() {
      // test mode: visit everyone, then walk into the mine
      for (const n of [...this.npcs, this.well]) {
        this.lead.spr.setPosition(n.x, n.y + 70); this.trail.unshift({ x: n.x, y: n.y + 70 });
        await new Promise((r) => this.time.delayedCall(300, r));
        await this.interact();
      }
      this.lead.spr.setPosition(233 * MS, 112 * MS);
      this.enterMine();
    }
  }
  // dialogue box shared with the battle scene
  Town.prototype.say = Game.prototype.say;

  const TALK = {
    glenn: (first) => first ? { lines: [
      ['葛倫', '來啦，阿傑。還有 Erin，Josh……Jasmine 也來啦。'],
      ['jasper', '我是 Jasper 啦！'],
      ['葛倫', '哈哈，老了老了。舊道我打開了，礦燈也幫你們點好了。'],
      ['jeff', '葛倫叔，你跟我們一起走吧。'],
      ['葛倫', '我老了，走不快。我留在這裡，幫你們擋一陣子。'],
      ['葛倫', '我兒子當年被帶進鑄塔，我什麼都沒能做。這一次……就讓我做點什麼吧。'],
      ['jasper', '葛倫爺爺……'],
      ['葛倫', '去吧。去無冠港。替我看看，自由的天空長什麼樣子。'],
    ], after() { this.setGoal('目標：走進北邊的礦坑舊道'); } } : { lines: [['葛倫', '快走吧。鎮口的兵，我來想辦法。']] },
    granny: (first) => first ? { lines: [
      ['糖果阿嬤', '哎唷，Jasper 又來了。今天的糖是……鏽銅口味的喔。'],
      ['jasper', '阿嬤！就是你的糖害我的青蛙跳起來的啦！'],
      ['糖果阿嬤', '（小聲）傻孩子。阿嬤在這裡賣糖，就是在等你們這樣的孩子啊。'],
      ['糖果阿嬤', '這一袋拿去。路上吃……也路上「燒」。'],
      [null, '得到了鏽銅 ×1、苔金 ×1。'],
      ['erin', '阿嬤……謝謝您。'],
      ['糖果阿嬤', '快走吧。阿嬤的糖一直都很難吃，對不對？'],
      ['jasper', '……嗯。超難吃。'],
    ], after() { this.give('rustcopper'); this.give('mossgold'); } } : { lines: [['糖果阿嬤', '快走吧，孩子們。別回頭。']] },
    lily: (first) => first ? { lines: [
      ['小莉', 'Jasper，你們這麼晚要去哪裡？'],
      ['jasper', '去……很遠很遠的地方探險！'],
      ['小莉', '那你要回來喔。我的布娃娃借你，她會保護你。'],
      ['jasper', '那……我把這個發條小兵給妳。轉三圈，它就會走路。'],
      ['小莉', '打勾勾！'],
      ['jasper', '打勾勾。'],
      ['josh', '……（轉過頭，偷偷擦了一下眼睛）'],
    ] } : { lines: [['小莉', '布娃娃要還我喔！一定要喔！']] },
    lan: (first) => first ? { lines: [
      ['阿蘭', 'Erin 姐，聽說收爐官的人已經到鎮口了。'],
      ['erin', '阿蘭，這些藥草妳留著。孩子發燒的時候，煮給他喝。'],
      ['阿蘭', '妳們……一定要保重。'],
      ['阿蘭', '對了，這是我先生從礦坑帶回來的，一直不知道是什麼。妳拿去吧。'],
      [null, '得到了月鉍 ×1。'],
    ], after() { this.give('moonbismuth'); } } : { lines: [['阿蘭', '鎮口那邊別過去，到處都是兵。']] },
    patrol: (first) => first ? { lines: [
      ['帝國巡查兵', '站住！今晚宵禁，誰都不准出鎮！'],
      ['jeff', '……我們只是出來散步。'],
      ['帝國巡查兵', '散步帶著行李？……算了，快回家去！'],
      ['josh', '（小聲）爸，你說謊好爛。'],
      ['jeff', '（小聲）……我知道。'],
    ] } : { lines: [['帝國巡查兵', '還不回家？']] },
    well: (first) => first ? { lines: [
      ['josh', '井底好像有東西在發光……'],
      ['jasper', '是星星掉進去了嗎？'],
      ['erin', '是月亮的倒影啦。……咦，等等，真的有東西。'],
      [null, '得到了星銀 ×1。'],
      ['jeff', '星屑金屬會自己找到嚐金者。老人家都這麼說。'],
    ], after() { this.give('starsilver'); } } : { lines: [['josh', '只剩下月亮的倒影了。']] },
  };

  (window.EMBER_SCENES = window.EMBER_SCENES || []).push(Town);
})();
