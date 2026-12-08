// 燼星之子 — the opening: the falling star, the tasters, the empire, and the night the family's secret came out.
'use strict';
(() => {
  const { W, H, FONT, SERIF, AUTO } = window.EMBER;
  const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const S = (d) => DIRS.indexOf(d);
  const COLORS = { jeff: '#ffb36b', erin: '#b9e88a', josh: '#ff8f8f', jasper: '#ffd76b' };
  const NAMES = { jeff: 'Jeff', erin: 'Erin', josh: 'Josh', jasper: 'Jasper' };
  const METAL_ICONS = ['m_emberiron', 'm_thundercobalt', 'm_mossgold', 'm_moonbismuth', 'm_starsilver', 'm_frostnickel', 'm_rustcopper', 'm_nighttin'];

  class Prologue extends Phaser.Scene {
    constructor() { super('Prologue'); }

    create() {
      window.__scene = 'Prologue';
      this.cameras.main.setBackgroundColor('#000000');
      this.layer = this.add.container(0, 0);
      this.subT = this.add.text(W / 2, H - 70, '', { fontFamily: FONT, fontSize: 34, color: '#fff3d6', align: 'center', stroke: '#000000', strokeThickness: 6, wordWrap: { width: W - 200 } })
        .setOrigin(0.5).setDepth(2000);
      this.skipT = this.add.text(W - 20, 20, '按 Esc 跳過', { fontFamily: FONT, fontSize: 18, color: '#b8a890' }).setOrigin(1, 0).setDepth(2000).setAlpha(0.7);
      this.music = this.sound.add('mu_prologue', { volume: 0.55 });
      this.music.play();
      this.t0 = this.time.now;
      this.over = false;
      this.input.keyboard.on('keydown-ESC', () => this.finish());
      this.skipT.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.finish());
      if (AUTO) { this.time.timeScale = 6; this.tweens.timeScale = 6; }
      this.run().catch((e) => { if (e !== 'skip') console.error(String(e && e.stack || e)); });
    }

    // seconds on the scene clock (follows timeScale)
    now() { return (this.time.now - this.t0) / 1000 * (AUTO ? 6 : 1); }
    at(sec) {
      return new Promise((resolve, reject) => {
        const tick = () => {
          if (this.over) return reject('skip');
          if (this.now() >= sec) return resolve();
          this.time.delayedCall(20, tick);
        };
        tick();
      });
    }
    sub(text, who = null, ms = 4000) {
      const t = this.subT;
      this.tweens.killTweensOf(t);
      t.setText(who ? `${NAMES[who] || who}：${text}` : text).setColor(who ? (COLORS[who] || '#ffb0a0') : '#fff3d6').setFontStyle(who ? 'normal' : 'italic').setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, duration: 400 });
      this.tweens.add({ targets: t, alpha: 0, delay: ms - 400, duration: 400 });
    }
    panel(key, { z0 = 1.0, z1 = 1.12, x0 = 0, x1 = 0, dur = 14000 } = {}) {
      const old = this.cur;
      const img = this.add.image(W / 2 + x0, H / 2, key).setScale(2 * z0).setAlpha(0).setDepth(10);
      this.tweens.add({ targets: img, alpha: 1, duration: 1200 });
      this.tweens.add({ targets: img, scale: 2 * z1, x: W / 2 + x1, duration: dur, ease: 'Sine.inOut' });
      if (old) this.tweens.add({ targets: old, alpha: 0, duration: 1200, onComplete: () => old.destroy() });
      this.cur = img;
      return img;
    }
    clearPanel(ms = 1200) {
      const old = this.cur; this.cur = null;
      if (old) this.tweens.add({ targets: old, alpha: 0, duration: ms, onComplete: () => old.destroy() });
    }
    embers(color, depth = 50) {
      return this.add.particles(0, 0, 'glow', {
        x: { min: 0, max: W }, y: { min: H * 0.3, max: H }, lifespan: 5000, frequency: 90, speedY: { min: -50, max: -15 }, speedX: { min: -10, max: 10 },
        scale: { start: 0.18, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: color, blendMode: 'ADD',
      }).setDepth(depth);
    }

    async run() {
      await this.at(1.0); this.sub('三百年前——', null, 3200);
      // the falling star
      await this.at(4.0); this.panel('pr_star', { z0: 1.0, z1: 1.15, x0: 40, x1: -40, dur: 13000 });
      const em = this.embers(0xffa050);
      await this.at(5.5); this.sub('一顆燃燒的星，從天空墜落。', null, 4600);
      this.streak();
      await this.at(10.5); this.sub('它碎成無數的金屬，埋進大地的每一條礦脈。', null, 5000);
      // the crater
      await this.at(16.5); this.panel('pr_crater', { z0: 1.12, z1: 1.0, dur: 14000 });
      await this.at(17.5); this.sub('人們叫它「星屑金屬」。一般人吞下它，只會生病。', null, 5600);
      await this.at(23.5); this.sub('但是每一萬個人裡，會有一個人，天生帶著「爐心」。', null, 6000);
      // the metals
      await this.at(30); this.clearPanel(1000); em.stop();
      const ring = METAL_ICONS.map((k, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const o = this.add.image(W / 2 + Math.cos(a) * 230, H / 2 - 30 + Math.sin(a) * 190, `i_${k}`).setScale(0).setDepth(60);
        this.tweens.add({ targets: o, scale: 1.7, delay: 1000 + i * 260, duration: 500, ease: 'Back.out' });
        this.tweens.add({ targets: o, y: o.y - 10, delay: 1600 + i * 260, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        return o;
      });
      const core = this.add.image(W / 2, H / 2 - 30, 'glow').setScale(0).setTint(0xffa060).setBlendMode('ADD').setDepth(55);
      this.tweens.add({ targets: core, scale: 4, alpha: 0.8, delay: 1000, duration: 2500 });
      await this.at(31.5); this.sub('爐心的人吞下一片星屑，在金屬燒完之前，就能得到它的力量。', null, 6200);
      await this.at(38); this.sub('他們被稱為——嚐金者。', null, 5200);
      await this.at(43.5);
      this.tweens.add({ targets: [...ring, core], alpha: 0, duration: 900, onComplete: () => [...ring, core].forEach((o) => o.destroy()) });
      // the empire
      await this.at(44.5); this.panel('pr_tower', { z0: 1.0, z1: 1.14, x0: -30, x1: 30, dur: 18000 });
      const ash = this.embers(0xff6040);
      await this.at(45.5); this.sub('鑄冠帝國，壟斷了所有的礦脈。', null, 5000);
      await this.at(51); this.sub('被發現的嚐金者，都會被帶進帝國的「鑄塔」。', null, 5400);
      await this.at(57); this.sub('從此，再也沒有人回家。', null, 4800);
      await this.at(62); this.clearPanel(1500); ash.stop();
      // the family's home
      await this.at(63.5);
      await this.home();
    }

    async home() {
      const bg = this.add.image(0, 0, 'pr_home').setOrigin(0).setScale(2).setAlpha(0).setDepth(10);
      this.tweens.add({ targets: bg, alpha: 1, duration: 1500 });
      const fy = 640;
      const mk = (k, x, dir, sc = 3.6) => this.add.sprite(x, fy, `w_${k}_rot`, S(dir)).setOrigin(0.5, 0.9).setScale(sc).setDepth(fy).setAlpha(0);
      const jeff = mk('jeff', 400, 'east'), erin = mk('erin', 560, 'east'), josh = mk('josh', 800, 'west', 3.2);
      const H_ = window.EMBER.MAN.heroes.jasper;
      const jasper = this.add.sprite(950, fy + 8, 'h_jasper_idle', 0).setOrigin(0.5, H_.foot / H_.size).setScale(2.6).setDepth(fy + 8).setAlpha(0).play('jasper_idle');
      const fam = [jeff, erin, josh, jasper];
      this.tweens.add({ targets: fam, alpha: 1, duration: 1500 });
      const hop = (s, n = 1) => this.tweens.add({ targets: s, y: s.y - 16, duration: 120, yoyo: true, repeat: n - 1, ease: 'Quad.out' });
      await this.at(64.5); this.sub('灰風鎮。一個普通的礦工家庭。', null, 4400);
      await this.at(69); hop(josh); this.sub('媽，今天的湯好好喝！', 'josh', 3300);
      await this.at(72.5); hop(jeff); this.sub('那是因為爸爸今天也有幫忙切菜。', 'jeff', 3500);
      await this.at(76); hop(erin); this.sub('你切的蘿蔔，一塊比一塊大喔。', 'erin', 3500);
      await this.at(79.5); this.sub('Jasper 從口袋裡，掏出一顆橘色的糖。', null, 3600);
      await this.at(83); hop(jasper); this.sub('這是阿嬤給的！我要吃了喔～', 'jasper', 3200);
      await this.at(86);
      jasper.play('jasper_burn');
      this.sound.play('s_burn', { volume: 0.6 });
      await this.at(88.4);
      jasper.play('jasper_idle');
      const glow = this.add.particles(0, 0, 'glow', { follow: jasper, followOffset: { x: 0, y: -80 }, x: { min: -40, max: 40 }, y: { min: -60, max: 60 }, frequency: 60, lifespan: 700, speedY: { min: -60, max: -20 }, scale: { start: 0.3, end: 0 }, tint: 0xe8903e, blendMode: 'ADD' }).setDepth(fy + 9);
      // the tin frog in his pocket comes alive
      const frog = this.add.image(880, fy, 'i_frog').setOrigin(0.5, 0.9).setScale(1.2).setDepth(fy + 10);
      this.sound.play('s_summon', { volume: 0.6 });
      this.tweens.add({ targets: frog, x: 700, y: fy - 120, duration: 450, yoyo: true, ease: 'Quad.out', onComplete: () => this.tweens.add({ targets: frog, x: 620, y: fy - 60, duration: 400, ease: 'Quad.out', yoyo: true, repeat: 2 }) });
      this.sub('呱！', '鐵皮青蛙', 2000);
      await this.at(89.5); hop(jeff, 2); hop(erin, 2); hop(josh, 2);
      await this.at(90.5); this.sub('Jasper 的青蛙玩具……自己跳了起來。', null, 3600);
      // a face at the window
      await this.at(94.5);
      const spy = this.add.sprite(1180, 300, 'n_patrol_rot', S('west')).setOrigin(0.5, 0.5).setScale(2.2).setTint(0x8090c0).setAlpha(0).setDepth(9);
      this.tweens.add({ targets: spy, alpha: 0.9, duration: 600 });
      await this.at(96); jeff.setFrame(S('east')); this.sub('……窗外有人。', 'jeff', 3000);
      const bang = this.add.text(1180, 190, '！', { fontFamily: SERIF, fontSize: 56, fontStyle: '900', color: '#ff5040', stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(12);
      await this.at(99); this.tweens.add({ targets: [spy, bang], alpha: 0, x: '+=120', duration: 500 });
      this.sub('（巡查兵往鎮口跑走了）', null, 3000);
      glow.stop(); frog.setAngle(0);
      await this.at(102.5); this.sub('Erin……是時候了。', 'jeff', 3500);
      await this.at(106); erin.setFrame(S('south')); this.sub('……我知道。', 'erin', 3000);
      await this.at(109); hop(josh); this.sub('爸、媽，你們在說什麼？', 'josh', 3400);
      await this.at(112.5); erin.setFrame(S('east')); this.sub('孩子們，聽好。爸爸媽媽以前……也是嚐金者。', 'erin', 5400);
      await this.at(118); this.sub('二十年前，我們從鑄塔逃了出來。', 'jeff', 4400);
      await this.at(122.5); this.sub('這一次，換我們保護你們。', 'erin', 4200);
      await this.at(127); hop(jasper, 2); this.sub('……那青蛙可以一起去嗎？', 'jasper', 3600);
      await this.at(130.8); this.sub('（全家都笑了。那是灰風鎮最後一個溫暖的晚上。）', null, 5000);
      await this.at(136.5);
      this.tweens.add({ targets: [bg, ...fam, frog], alpha: 0, duration: 2000 });
      await this.at(139);
      const title = this.add.text(W / 2, H / 2 - 30, '燼星之子', { fontFamily: SERIF, fontSize: 120, fontStyle: '900', color: '#ffe2a8', stroke: '#3a1408', strokeThickness: 10 })
        .setOrigin(0.5).setDepth(1500).setAlpha(0).setShadow(0, 0, '#ff7a2a', 30, true, true);
      const sub = this.add.text(W / 2, H / 2 + 80, '第一章　灰風鎮', { fontFamily: SERIF, fontSize: 34, color: '#f3e3c3' }).setOrigin(0.5).setDepth(1500).setAlpha(0);
      this.tweens.add({ targets: title, alpha: 1, scale: { from: 1.1, to: 1 }, duration: 2000 });
      this.tweens.add({ targets: sub, alpha: 1, delay: 1200, duration: 1500 });
      this.embers(0xffa050, 1400);
      await this.at(147);
      this.finish();
    }

    streak() {
      const star = this.add.image(W + 80, 80, 'glow').setScale(1.4).setTint(0xffd080).setBlendMode('ADD').setDepth(40);
      const trail = this.add.particles(0, 0, 'glow', { follow: star, lifespan: 900, frequency: 12, scale: { start: 0.9, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0xffa040, 0xff6020, 0xffe0a0], blendMode: 'ADD' }).setDepth(39);
      this.tweens.add({ targets: star, x: 300, y: 520, duration: 3200, ease: 'Quad.in', onComplete: () => {
        this.cameras.main.flash(600, 255, 200, 140);
        this.cameras.main.shake(500, 0.01);
        star.destroy(); trail.stop(); this.time.delayedCall(1000, () => trail.destroy());
      } });
    }

    finish() {
      if (this.over) return;
      this.over = true;
      this.tweens.add({ targets: this.music, volume: 0, duration: 1200 });
      this.cameras.main.fadeOut(1200, 0, 0, 0);
      this.time.delayedCall(1250, () => { this.music.stop(); this.scene.start('Field', { map: 'town' }); });
    }
  }

  (window.EMBER_SCENES = window.EMBER_SCENES || []).push(Prologue);
})();
