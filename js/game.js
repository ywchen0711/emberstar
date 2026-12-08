// 燼星之子 — chapter 1 demo: a side-view turn-based battle game on Phaser 3.
'use strict';
(() => {
  const W = 1376, H = 768, BG_SCALE = 2, PANEL_Y = 618;
  const Q = new URLSearchParams(location.search);
  const AUTO = Q.has('auto');                       // test mode: plays itself, fast
  const START_STEP = parseInt(Q.get('step') || '0', 10);
  const FONT = '"LXGW WenKai TC", "Noto Serif TC", serif';
  const SERIF = '"Noto Serif TC", serif';
  // summons stand in the open ground in front of the family, facing the enemies
  const FROG_POS = [858, 648], DOG_POS = [846, 500];
  const HERO_POS = { jeff: [990, 560], josh: [1105, 520], jasper: [1118, 606], erin: [1240, 560] };
  const SLOTS = [[400, 560], [255, 522], [300, 612], [530, 606]];
  const BOSS_SLOTS = [[330, 614], [585, 532], [600, 612]];
  const FPS = { idle: 6, attack: 14, skill: 12, burn: 10, hurt: 14, knockback: 12, victory: 10, down: 10 };
  const MP = { jeff: 20, erin: 40, josh: 36, jasper: 30 };
  const COST = { shieldbash: 5, herb: 6, lightball: 4, gear: 4 };
  let MAN = null;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');

  // ---------------------------------------------------------------- boot
  class Boot extends Phaser.Scene {
    constructor() { super('Boot'); }
    preload() {
      const t = this.add.text(W / 2, H / 2, '載入中…', { fontFamily: SERIF, fontSize: 28, color: '#f3e3c3' }).setOrigin(0.5);
      this.load.on('progress', (p) => t.setText(`載入中… ${Math.round(p * 100)}%`));
      this.load.json('man', 'assets/manifest.json');
      this.load.once('filecomplete-json-man', () => {
        MAN = this.cache.json.get('man');
        for (const [k, h] of Object.entries(MAN.heroes)) {
          for (const a of Object.keys(h.anims)) this.load.spritesheet(`h_${k}_${a}`, `assets/heroes/${k}_${a}.png`, { frameWidth: h.size, frameHeight: h.size });
        }
        for (const [k, e] of Object.entries(MAN.enemies)) this.load.image(`e_${k}`, `assets/${e.folder}/${k}.png`);
        for (const n of MAN.icons) this.load.image(`i_${n}`, `assets/icons/${n}.png`);
      });
      this.load.once('filecomplete-json-man', () => {
        for (const k of Object.keys(MAN.walk)) {
          this.load.spritesheet(`w_${k}_rot`, `assets/walk/${k}_rot.png`, { frameWidth: 96, frameHeight: 96 });
          for (const d of MAN.dirs) this.load.spritesheet(`w_${k}_${d}`, `assets/walk/${k}_${d}.png`, { frameWidth: 96, frameHeight: 96 });
        }
        for (const k of Object.keys(MAN.npcs)) this.load.spritesheet(`n_${k}_rot`, `assets/npcs/${k}_rot.png`, { frameWidth: 64, frameHeight: 64 });
      });
      for (const b of ['village', 'mine', 'furnace', 'town']) this.load.image(`bg_${b}`, `assets/bg/${b}.png`);
      for (const b of ['star', 'crater', 'tower', 'home']) this.load.image(`pr_${b}`, `assets/bg/pr_${b}.png`);
      for (const m of ['battle', 'boss', 'victory', 'town', 'prologue']) this.load.audio(`mu_${m}`, `assets/audio/${m}.mp3`);
      for (const s of ['hit', 'quake', 'heal', 'light', 'ice', 'summon', 'burn', 'enemydie', 'cursor', 'claw', 'vial', 'combo']) this.load.audio(`s_${s}`, `assets/sfx/${s}.mp3`);
    }
    create() {
      // generated textures
      const c = this.textures.createCanvas('glow', 64, 64), g = c.getContext();
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,0.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 64, 64); c.refresh();
      const v = this.textures.createCanvas('vignette', W, H), vg = v.getContext();
      const vr = vg.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, H * 0.95);
      vr.addColorStop(0, 'rgba(0,0,0,0)'); vr.addColorStop(1, 'rgba(0,0,0,0.75)');
      vg.fillStyle = vr; vg.fillRect(0, 0, W, H); v.refresh();
      const gr = this.make.graphics({ x: 0, y: 0, add: false });
      gr.fillStyle(0xffe08a); gr.fillTriangle(0, 0, 28, 0, 14, 20); gr.generateTexture('arrow', 28, 20); gr.clear();
      gr.fillStyle(0x9a9aa6); gr.fillCircle(12, 12, 9);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; gr.fillCircle(12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, 2.6); }
      gr.fillStyle(0x3a3a44); gr.fillCircle(12, 12, 3.5); gr.generateTexture('gear', 24, 24); gr.clear();
      gr.fillStyle(0xffffff); gr.fillRect(0, 0, 4, 4); gr.generateTexture('px', 4, 4); gr.destroy();
      // animations
      for (const [k, h] of Object.entries(MAN.heroes)) {
        for (const a of Object.keys(h.anims)) {
          this.anims.create({ key: `${k}_${a}`, frames: this.anims.generateFrameNumbers(`h_${k}_${a}`), frameRate: FPS[a] || 10, repeat: a === 'idle' ? -1 : 0 });
        }
      }
      window.EMBER.MAN = MAN;
      const want = Q.get('scene');
      this.scene.start(want || (Q.has('step') ? 'Game' : 'Title'));
    }
  }

  // ---------------------------------------------------------------- title
  class Title extends Phaser.Scene {
    constructor() { super('Title'); }
    create() {
      this.add.image(0, 0, 'bg_village').setOrigin(0).setScale(BG_SCALE).setTint(0x8a7a90);
      for (const k of PARTY) {
        const [x, y] = HERO_POS[k], h = MAN.heroes[k];
        this.add.sprite(x - 40, y, `h_${k}_idle`, 0).setOrigin(0.5, h.foot / h.size).setScale(HEROES[k].scale).setDepth(y).play(`${k}_idle`);
      }
      this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(900);
      ambient(this, 0xffb070);
      this.add.text(380, 230, '燼星之子', { fontFamily: SERIF, fontSize: 112, fontStyle: '900', color: '#ffe2a8', stroke: '#3a1408', strokeThickness: 10 })
        .setOrigin(0.5).setDepth(950).setShadow(0, 0, '#ff7a2a', 24, true, true);
      this.add.text(380, 330, '第一章　灰風鎮　試玩版', { fontFamily: SERIF, fontSize: 30, color: '#f3e3c3' }).setOrigin(0.5).setDepth(950);
      const go = this.add.text(380, 470, '按任意鍵　或　點一下開始', { fontFamily: FONT, fontSize: 28, color: '#fff3d6' }).setOrigin(0.5).setDepth(950);
      this.tweens.add({ targets: go, alpha: 0.25, duration: 800, yoyo: true, repeat: -1 });
      this.add.text(380, 700, '方向鍵／滑鼠 選擇　Enter 確定　Esc 返回', { fontFamily: FONT, fontSize: 20, color: '#c9b9a0' }).setOrigin(0.5).setDepth(950);
      const start = () => { this.sound.play('s_cursor'); this.cameras.main.fadeOut(500, 0, 0, 0); this.time.delayedCall(520, () => this.scene.start(this.scene.manager.keys.Prologue ? 'Prologue' : 'Town')); };
      this.input.keyboard.once('keydown', start);
      this.input.once('pointerdown', start);
      if (AUTO) this.time.delayedCall(500, start);
    }
  }

  function ambient(scene, color) {
    return scene.add.particles(0, 0, 'glow', {
      x: { min: 0, max: W }, y: { min: -20, max: H * 0.7 }, lifespan: 6000, frequency: 160,
      speedX: { min: -12, max: 12 }, speedY: { min: -18, max: 6 }, scale: { start: 0.12, end: 0 }, alpha: { start: 0.7, end: 0 },
      tint: color, blendMode: 'ADD',
    }).setDepth(890);
  }

  // ---------------------------------------------------------------- game
  class Game extends Phaser.Scene {
    constructor() { super('Game'); }

    create(data) {
      data = data || {};
      this.cameras.main.fadeIn(500, 0, 0, 0);
      if (AUTO) { this.time.timeScale = 4; this.tweens.timeScale = 4; this.anims.globalTimeScale = 4; }
      this.keyHandler = null; this.clickHandler = null;
      this.input.keyboard.on('keydown', (e) => this.keyHandler && this.keyHandler(e.code));
      this.input.on('pointerdown', (p, over) => this.clickHandler && this.clickHandler(p, over));
      this.bg = this.add.image(0, 0, 'bg_village').setOrigin(0).setScale(BG_SCALE).setDepth(0);
      this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(880).setAlpha(0.8);
      this.ambientColor = { village: 0xc8b8a8, mine: 0xffa050, furnace: 0xff5a20 };
      this.amb = ambient(this, 0xc8b8a8);
      // family state that carries between battles
      this.fam = {};
      for (const k of PARTY) {
        const d = HEROES[k];
        this.fam[k] = { hp: d.hp, mp: MP[k], rust: 0, pouch: Object.fromEntries(d.metals.map((m) => [m, 2])) };
      }
      for (const [m, n] of Object.entries(data.bonus || {})) for (const k of PARTY) if (m in this.fam[k].pouch) this.fam[k].pouch[m] += n;
      this.heroes = PARTY.map((k) => this.makeHero(k));
      this.enemies = [];
      this.buildHud();
      this.banner = this.add.text(W / 2, 106, '', { fontFamily: FONT, fontSize: 30, color: '#fff3d6', backgroundColor: '#000000aa', padding: { x: 22, y: 8 } })
        .setOrigin(0.5).setDepth(1500).setVisible(false);
      this.music = null;
      window.__scene = 'Game';
      this.runChapter(data.step !== undefined ? data.step : START_STEP).catch((e) => { console.error(String(e && e.stack || e)); });
    }

    // ---------- helpers
    wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
    tw(cfg) { return new Promise((r) => this.tweens.add({ ...cfg, onComplete: r })); }
    sfx(k, vol = 0.7) { this.sound.play(`s_${k}`, { volume: vol }); }
    playMusic(key) {
      if (this.music && this.music.key === `mu_${key}` && this.music.isPlaying) return;
      if (this.music) { const old = this.music; this.tweens.add({ targets: old, volume: 0, duration: 600, onComplete: () => old.destroy() }); }
      this.music = this.sound.add(`mu_${key}`, { loop: key !== 'victory', volume: 0 });
      this.music.play();
      this.tweens.add({ targets: this.music, volume: 0.45, duration: 800 });
    }
    setBg(b) {
      this.bg.setTexture(`bg_${b}`);
      if (this.amb) this.amb.destroy();
      this.amb = ambient(this, this.ambientColor[b]);
    }
    showBanner(text, ms = 1100) {
      this.banner.setText(text).setVisible(true).setAlpha(1);
      if (this.bannerT) this.bannerT.remove();
      if (ms) this.bannerT = this.time.delayedCall(ms, () => this.banner.setVisible(false));
    }

    // ---------- units
    makeHero(k) {
      const d = HEROES[k], h = MAN.heroes[k], [x, y] = HERO_POS[k];
      const spr = this.add.sprite(x, y, `h_${k}_idle`, 0).setOrigin(0.5, h.foot / h.size).setScale(d.scale).setDepth(y).play({ key: `${k}_idle`, startFrame: Phaser.Math.Between(0, 11) });
      const u = { kind: 'hero', key: k, d, spr, home: { x, y }, burn: null, defending: false, down: false, height: (h.foot - h.top) * d.scale };
      Object.defineProperty(u, 'hp', { get: () => this.fam[k].hp, set: (v) => { this.fam[k].hp = v; } });
      Object.defineProperty(u, 'mp', { get: () => this.fam[k].mp, set: (v) => { this.fam[k].mp = v; } });
      Object.defineProperty(u, 'rust', { get: () => this.fam[k].rust, set: (v) => { this.fam[k].rust = v; } });
      u.maxHp = d.hp; u.maxMp = MP[k];
      spr.setInteractive({ useHandCursor: true });
      spr.on('pointerdown', () => this.onUnitClick && this.onUnitClick(u));
      return u;
    }
    center(u) { return { x: u.spr.x, y: u.spr.y - u.height * 0.55 }; }
    top(u) { return { x: u.spr.x, y: u.spr.y - u.height - 12 }; }

    makeEnemy(key, slot) {
      const d = ENEMIES[key], e = MAN.enemies[key];
      const [x, y] = slot;
      const fly = d.fly || 0;
      const spr = this.add.image(x - 260, y - fly, `e_${key}`).setOrigin(0.5, e.foot / e.size).setScale(d.scale).setDepth(y).setAlpha(0);
      const u = { kind: 'enemy', key, d, spr, home: { x, y: y - fly }, slot, hp: d.hp, maxHp: d.hp, st: { sleep: 0, freeze: 0, stun: 0 }, height: (e.foot - e.top) * d.scale, dead: false, boss: !!d.boss };
      spr.setInteractive({ useHandCursor: true, pixelPerfect: false });
      spr.on('pointerdown', () => this.onUnitClick && this.onUnitClick(u));
      if (!u.boss) {
        u.bar = this.add.graphics().setDepth(y + 1);
        u.stTxt = this.add.text(x, y + 12, '', { fontFamily: FONT, fontSize: 18, color: '#bfe8ff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(1200);
      } else {
        u.stTxt = this.add.text(x, y - u.height - 40, '', { fontFamily: FONT, fontSize: 22, color: '#bfe8ff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(1200);
      }
      this.tw({ targets: spr, x, alpha: 1, duration: 600, ease: 'Cubic.out' }).then(() => {
        u.bob = this.tweens.add({ targets: spr, y: spr.y - (fly ? 10 : 3), scaleY: d.scale * (fly ? 1 : 1.02), duration: fly ? 700 : 1100 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      });
      return u;
    }

    aliveHeroes() { return this.heroes.filter((h) => !h.down); }
    aliveEnemies() { return this.enemies.filter((e) => !e.dead); }
    burning(k, metal) { const h = this.heroes.find((x) => x.key === k); return h && !h.down && h.burn && h.burn.metal === metal; }

    // ---------- HUD
    buildHud() {
      const hud = this.add.container(0, 0).setDepth(1300);
      const bgp = this.add.graphics();
      bgp.fillStyle(0x0b0710, 0.82); bgp.fillRect(0, PANEL_Y, W, H - PANEL_Y);
      bgp.lineStyle(2, 0xc8a060, 0.8); bgp.lineBetween(0, PANEL_Y, W, PANEL_Y);
      bgp.lineStyle(1, 0xc8a060, 0.35); bgp.lineBetween(392, PANEL_Y + 12, 392, H - 12);
      hud.add(bgp);
      this.hudBlocks = {};
      PARTY.forEach((k, i) => {
        const x = 410 + i * 240, y = PANEL_Y + 12, d = HEROES[k];
        const box = this.add.graphics();
        const name = this.add.text(x, y, `${d.name}　${d.title}`, { fontFamily: FONT, fontSize: 22, color: d.color });
        const bars = this.add.graphics();
        const hpT = this.add.text(x + 216, y + 34, '', { fontFamily: SERIF, fontSize: 16, color: '#f3e3c3' }).setOrigin(1, 0);
        const mpT = this.add.text(x + 216, y + 62, '', { fontFamily: SERIF, fontSize: 14, color: '#a8c8ff' }).setOrigin(1, 0);
        const icon = this.add.image(x + 14, y + 112, 'i_pouch').setScale(0.42).setVisible(false);
        const burnT = this.add.text(x + 34, y + 100, '', { fontFamily: FONT, fontSize: 18, color: '#ffd9a0' });
        const rust = this.add.graphics();
        const rustL = this.add.text(x + 138, y + 100, '鏽', { fontFamily: FONT, fontSize: 16, color: '#c08050' });
        hud.add([box, name, bars, hpT, mpT, icon, burnT, rust, rustL]);
        this.hudBlocks[k] = { x, y, box, name, bars, hpT, mpT, icon, burnT, rust };
      });
      this.menuC = this.add.container(0, 0);
      hud.add(this.menuC);
      this.hud = hud;
      this.bossBar = this.add.container(0, 0).setDepth(1300).setVisible(false);
      this.bossBarG = this.add.graphics();
      this.bossName = this.add.text(W / 2, 14, '', { fontFamily: SERIF, fontSize: 22, fontStyle: '900', color: '#ffd0a0', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5, 0);
      this.bossBar.add([this.bossBarG, this.bossName]);
      this.hud.setVisible(false);
      this.refreshHud();
    }
    refreshHud(active) {
      for (const h of this.heroes) {
        const b = this.hudBlocks[h.key];
        b.box.clear();
        if (active === h) { b.box.fillStyle(0xffe0a0, 0.12); b.box.fillRoundedRect(b.x - 10, b.y - 6, 232, 140, 8); b.box.lineStyle(2, 0xffd080, 0.9); b.box.strokeRoundedRect(b.x - 10, b.y - 6, 232, 140, 8); }
        b.bars.clear();
        b.bars.fillStyle(0x2a1a1a); b.bars.fillRect(b.x, b.y + 36, 140, 12);
        const f = Math.max(0, h.hp / h.maxHp);
        b.bars.fillStyle(f > 0.5 ? 0x6fd06a : f > 0.25 ? 0xe8c040 : 0xe05040); b.bars.fillRect(b.x, b.y + 36, 140 * f, 12);
        b.bars.fillStyle(0x1a1a2a); b.bars.fillRect(b.x, b.y + 64, 140, 8);
        b.bars.fillStyle(0x6a9aff); b.bars.fillRect(b.x, b.y + 64, 140 * (h.mp / h.maxMp), 8);
        b.hpT.setText(`${Math.ceil(h.hp)}/${h.maxHp}`);
        b.mpT.setText(`精神 ${h.mp}/${h.maxMp}`);
        b.name.setAlpha(h.down ? 0.45 : 1);
        if (h.burn) {
          const m = METALS[h.burn.metal];
          b.icon.setTexture(`i_${m.icon}`).setVisible(true);
          b.burnT.setText(`${m.name} ${h.burn.turns}`).setColor(hex(m.color));
        } else {
          b.icon.setVisible(false);
          b.burnT.setText(h.rust >= RUST_FEVER ? '金屬熱！' : '').setColor('#ff8060');
        }
        b.rust.clear();
        for (let i = 0; i < RUST_MAX; i++) {
          b.rust.fillStyle(i < h.rust ? (h.rust >= RUST_FEVER ? 0xff5030 : 0xc87a3a) : 0x3a2a24);
          b.rust.fillRect(b.x + 160 + i * 9, b.y + 104, 7, 14);
        }
      }
      const boss = this.enemies.find((e) => e.boss && !e.dead);
      if (boss) {
        this.bossBar.setVisible(this.hud.visible);
        this.bossName.setText(boss.d.name);
        const g = this.bossBarG; g.clear();
        g.fillStyle(0x000000, 0.7); g.fillRect(W / 2 - 304, 46, 608, 18);
        g.fillStyle(0x6a1a14); g.fillRect(W / 2 - 300, 50, 600, 10);
        g.fillStyle(0xff6a30); g.fillRect(W / 2 - 300, 50, 600 * Math.max(0, boss.hp / boss.maxHp), 10);
      } else this.bossBar.setVisible(false);
      for (const e of this.enemies) {
        if (e.bar) {
          e.bar.clear();
          if (!e.dead) {
            const x = e.slot[0] - 40, y = e.slot[1] + 4;
            e.bar.fillStyle(0x000000, 0.7); e.bar.fillRect(x - 2, y - 2, 84, 10);
            e.bar.fillStyle(0xff7050); e.bar.fillRect(x, y, 80 * Math.max(0, e.hp / e.maxHp), 6);
          }
        }
        if (e.stTxt) e.stTxt.setText(e.dead ? '' : [e.st.sleep ? 'Zz' : '', e.st.freeze ? '凍' : '', e.st.stun ? '暈' : ''].join(' ').trim());
      }
    }

    // ---------- menus and targeting
    choose(items, { cancel = false, title = '' } = {}) {
      return new Promise((resolve) => {
        this.menuC.removeAll(true);
        let idx = items.findIndex((it) => !it.disabled); if (idx < 0) idx = 0;
        const x = 30, y0 = PANEL_Y + 14, lh = items.length > 4 ? 25 : 30;
        window.__menu = title || 'menu';
        if (title) this.menuC.add(this.add.text(x, y0 - 2, title, { fontFamily: FONT, fontSize: 16, color: '#c9a878' }));
        const top = y0 + (title ? 20 : 0);
        const cur = this.add.text(x, top, '▶', { fontFamily: SERIF, fontSize: 20, color: '#ffd080' });
        this.menuC.add(cur);
        const rows = items.map((it, i) => {
          const t = this.add.text(x + 26, top + i * lh, it.label, { fontFamily: FONT, fontSize: lh > 26 ? 24 : 21, color: it.disabled ? '#6a6060' : '#fff3d6' });
          t.setInteractive({ useHandCursor: !it.disabled });
          t.on('pointerover', () => { if (!it.disabled) { idx = i; draw(); } });
          t.on('pointerdown', () => { if (!it.disabled) { idx = i; done(i); } });
          this.menuC.add(t);
          return t;
        });
        const draw = () => {
          cur.setY(top + idx * lh + 2);
          const it = items[idx];
          if (it && it.desc) this.showBanner(it.desc, 0); else this.banner.setVisible(false);
        };
        const move = (dir) => {
          for (let n = 0; n < items.length; n++) { idx = (idx + dir + items.length) % items.length; if (!items[idx].disabled) break; }
          this.sfx('cursor', 0.35); draw();
        };
        const done = (v) => {
          this.keyHandler = null; this.menuC.removeAll(true); this.banner.setVisible(false); window.__menu = null;
          if (v >= 0) this.sfx('cursor', 0.5);
          resolve(v);
        };
        this.keyHandler = (code) => {
          if (code === 'ArrowUp' || code === 'KeyW') move(-1);
          else if (code === 'ArrowDown' || code === 'KeyS') move(1);
          else if (code === 'Enter' || code === 'Space' || code === 'KeyZ') { if (!items[idx].disabled) done(idx); }
          else if (cancel && (code === 'Escape' || code === 'KeyX' || code === 'Backspace')) done(-1);
        };
        if (cancel) {
          const back = this.add.text(360, H - 30, '返回', { fontFamily: FONT, fontSize: 18, color: '#c9a878' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
          back.on('pointerdown', () => done(-1));
          this.menuC.add(back);
        }
        draw();
        if (AUTO) {
          const ok = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);
          this.time.delayedCall(40, () => done(ok.length ? pick(ok) : -1));
        }
      });
    }

    chooseTarget(list, { all = false, label = (u) => u.d.name } = {}) {
      return new Promise((resolve) => {
        let idx = 0;
        const arrows = list.map(() => this.add.image(0, 0, 'arrow').setDepth(1400).setVisible(false));
        const bob = this.tweens.add({ targets: arrows, y: '+=8', duration: 300, yoyo: true, repeat: -1 });
        const back = this.add.text(360, H - 30, '返回', { fontFamily: FONT, fontSize: 18, color: '#c9a878' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true }).setDepth(1400);
        const draw = () => {
          bob.pause();
          list.forEach((u, i) => { const p = this.top(u); arrows[i].setPosition(p.x, p.y).setVisible(all || i === idx); });
          bob.resume();
          this.showBanner(all ? '全體' : label(list[idx]), 0);
        };
        let finished = false;
        const done = (v) => {
          if (finished) return; finished = true;
          this.keyHandler = null; this.onUnitClick = null; bob.remove(); arrows.forEach((a) => a.destroy()); back.destroy();
          this.banner.setVisible(false); this.sfx('cursor', 0.5); resolve(v);
        };
        back.on('pointerdown', () => done(null));
        this.keyHandler = (code) => {
          if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(code)) { idx = (idx + list.length - 1) % list.length; this.sfx('cursor', 0.35); draw(); }
          else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(code)) { idx = (idx + 1) % list.length; this.sfx('cursor', 0.35); draw(); }
          else if (code === 'Enter' || code === 'Space' || code === 'KeyZ') done(all ? list : list[idx]);
          else if (code === 'Escape' || code === 'KeyX' || code === 'Backspace') done(null);
        };
        this.onUnitClick = (u) => { if (list.includes(u)) done(all ? list : u); };
        draw();
        if (AUTO) this.time.delayedCall(40, () => done(all ? list : pick(list)));
      });
    }

    // ---------- dialogue
    say(lines) {
      return new Promise((resolve) => {
        const c = this.add.container(0, 0).setDepth(2000);
        const g = this.add.graphics();
        g.fillStyle(0x0b0710, 0.86); g.fillRoundedRect(110, 22, W - 220, 150, 12);
        g.lineStyle(2, 0xc8a060, 0.8); g.strokeRoundedRect(110, 22, W - 220, 150, 12);
        const name = this.add.text(140, 34, '', { fontFamily: FONT, fontSize: 24, color: '#ffd080' });
        const body = this.add.text(140, 70, '', { fontFamily: FONT, fontSize: 28, color: '#fff3d6', wordWrap: { width: W - 300, useAdvancedWrap: true }, lineSpacing: 6 });
        const more = this.add.text(W - 140, 150, '▼', { fontFamily: SERIF, fontSize: 18, color: '#ffd080' }).setOrigin(1);
        this.tweens.add({ targets: more, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
        c.add([g, name, body, more]);
        c.setScrollFactor(0); c.list.forEach((o) => o.setScrollFactor(0));
        const bossVis = this.bossBar ? this.bossBar.visible : false; if (this.bossBar) this.bossBar.setVisible(false);
        let i = -1, typing = null, full = '';
        const next = () => {
          if (typing) { typing.remove(); typing = null; body.setText(full); return; }
          i++;
          if (i >= lines.length) {
            this.keyHandler = null; this.clickHandler = null; c.destroy(); if (this.bossBar) this.bossBar.setVisible(bossVis); resolve(); return;
          }
          const [who, text] = lines[i];
          const hero = HEROES[who];
          name.setText(who === null ? '' : hero ? `${hero.name}（${hero.title}）` : who).setColor(hero ? hero.color : '#ffb0a0');
          body.setFontStyle(who === null ? 'italic' : 'normal').setColor(who === null ? '#d8cdb8' : '#fff3d6');
          full = text; let n = 0; body.setText('');
          typing = this.time.addEvent({ delay: 28, repeat: text.length - 1, callback: () => { n++; body.setText(text.slice(0, n)); if (n >= text.length) typing = null; } });
          const hu = this.heroes.find((h) => h.key === who);
          if (hu && !hu.down && !this.noHop) this.tweens.add({ targets: hu.spr, y: hu.spr.y - 14, duration: 120, yoyo: true, ease: 'Quad.out' });
          if (AUTO) this.time.delayedCall(60, () => { if (typing) { typing.remove(); typing = null; } next(); });
        };
        this.keyHandler = (code) => { if (['Enter', 'Space', 'KeyZ', 'Escape', 'KeyX'].includes(code)) next(); };
        this.clickHandler = () => next();
        next();
      });
    }

    // ---------- chapter flow
    async runChapter(from) {
      this.playMusic('battle');
      this.music.setVolume(0);
      for (let s = from; s < CHAPTER.length; s++) {
        const step = CHAPTER[s];
        window.__step = s;
        if (step.bg && !step.battle) this.setBg(step.bg);
        if (step.say) {
          if (s === from || CHAPTER[s - 1].battle) this.playMusic(step.bg === 'furnace' ? 'boss' : 'battle');
          if (this.music) this.tweens.add({ targets: this.music, volume: step.end ? 0 : 0.16, duration: 800 });
          await this.say(step.say);
        }
        if (step.rest) await this.rest();
        if (step.battle) {
          let res;
          do { res = await this.battle(step.battle, step.tip && !this.tipShown); this.tipShown = true; } while (res === 'retry');
        }
        if (step.end) await this.ending();
      }
    }

    async rest() {
      for (const h of this.heroes) {
        if (h.down) this.revive(h, 0.35);
        h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.5);
        h.mp = Math.min(h.maxMp, h.mp + Math.ceil(h.maxMp * 0.5));
        h.rust = Math.max(0, h.rust - 3);
        this.healFx(h);
      }
      for (const k of PARTY) for (const m of HEROES[k].metals) this.fam[k].pouch[m] = Math.min(3, this.fam[k].pouch[m] + 1);
      this.sfx('heal', 0.5);
      this.showBanner('休息片刻：全家回復，金屬囊各補 1 片', 1600);
      await this.wait(1200);
    }

    revive(h, frac) {
      h.down = false; h.hp = Math.max(1, Math.round(h.maxHp * frac));
      h.spr.play(`${h.key}_idle`);
    }

    // ---------- battle
    async battle(def, tip) {
      this.setBg(def.bg);
      this.snapshot = JSON.parse(JSON.stringify(this.fam));
      this.enemies = [];
      const slots = def.enemies.some((k) => ENEMIES[k].boss) ? BOSS_SLOTS : SLOTS;
      def.enemies.forEach((k, i) => this.enemies.push(this.makeEnemy(k, slots[i])));
      this.slots = slots;
      for (const h of this.heroes) { h.burn = null; h.defending = false; this.stopAura(h); }
      this.clearSummons();
      this.halfLines = def.half || null;
      this.playMusic(def.music);
      this.hud.setVisible(true); this.refreshHud();
      await this.wait(700);
      this.showBanner(this.enemies.some((e) => e.boss) ? `${this.enemies[0].d.name} 出現了！` : '戰鬥開始！', 1200);
      await this.wait(900);
      if (tip) {
        await this.say([
          [null, '操作：方向鍵或滑鼠選擇，Enter 確定，Esc 返回。'],
          [null, '「吞金屬」不會用掉回合。吞下一片之後，那種金屬的技能就能用，而且不花精神。'],
          [null, '金屬燒越久，鏽痕越多；鏽痕到 5 格會「金屬熱」，每回合掉血。不燒的時候鏽痕會慢慢退。'],
          [null, '全家四個人同時在燒金屬時，可以使出合體技「晚餐時間」！'],
        ]);
      }
      const res = await this.loop();
      this.hud.setVisible(false); this.bossBar.setVisible(false);
      this.menuC.removeAll(true);
      if (res === 'win') await this.victory();
      else {
        const r = await this.defeat();
        if (r === 'retry') {
          this.fam = JSON.parse(JSON.stringify(this.snapshot));
          for (const h of this.heroes) { h.down = false; h.burn = null; this.stopAura(h); h.spr.play(`${h.key}_idle`); }
          this.clearSummons();
          this.cleanupEnemies();
          return 'retry';
        }
      }
      this.cleanupEnemies();
      for (const h of this.heroes) { h.burn = null; this.stopAura(h); if (h.down) this.revive(h, 0.25); h.rust = Math.max(0, h.rust - 2); }
      this.clearSummons();
      return res;
    }

    cleanupEnemies() {
      for (const e of this.enemies) { e.spr.destroy(); if (e.bar) e.bar.destroy(); if (e.stTxt) e.stTxt.destroy(); if (e.bob) e.bob.remove(); }
      this.enemies = [];
    }

    checkEnd() {
      if (!this.aliveEnemies().length) return 'win';
      if (!this.aliveHeroes().length) return 'lose';
      return null;
    }

    async loop() {
      for (let round = 0; round < 999; round++) {
        const units = [...this.aliveHeroes(), ...this.aliveEnemies()]
          .map((u) => ({ u, s: u.d.spd + rand(0, 5) })).sort((a, b) => b.s - a.s).map((x) => x.u);
        for (const u of units) {
          if (u.down || u.dead) continue;
          let r = this.checkEnd(); if (r) return r;
          await this.halfTalk();
          if (u.kind === 'hero') await this.heroTurn(u); else await this.enemyTurn(u);
          r = this.checkEnd(); if (r) { await this.wait(400); return r; }
        }
        await this.endRound();
      }
      return 'lose';
    }

    async halfTalk() {
      if (!this.halfLines) return;
      const b = this.enemies.find((e) => e.boss && !e.dead);
      if (b && b.hp <= b.maxHp / 2) {
        const lines = this.halfLines; this.halfLines = null;
        await this.say(lines);
      }
    }

    async endRound() {
      if (this.burning('erin', 'mossgold')) {
        for (const h of this.aliveHeroes()) this.heal(h, Math.round(h.maxHp * 0.07) + 3, false);
        this.sfx('heal', 0.3); this.showBanner('苔金：全家慢慢回復', 900); await this.wait(700);
      }
      this.refreshHud();
    }

    // ---------- hero turn
    async heroTurn(u) {
      if (u.key === 'jeff') this.ironwall = false;
      u.defending = false;
      if (u.rust >= RUST_FEVER) {
        const d = Math.max(1, Math.round(u.maxHp * 0.06));
        this.showBanner(`${u.d.name} 金屬熱發作！`, 900);
        await this.damageHero(u, d, { quiet: true, color: '#ff9060' });
        if (u.down) return;
      }
      this.refreshHud(u);
      await this.tw({ targets: u.spr, x: u.home.x - 30, duration: 160 });
      let swallowed = false;
      for (;;) {
        const combo = this.heroes.every((h) => !h.down && h.burn);
        const items = [
          { label: '攻擊', desc: '普通攻擊' },
          { label: '技能', desc: '技能（金屬技能要先吞金屬）' },
          { label: '吞金屬', desc: swallowed ? '這回合已經吞過了' : '吞下一片金屬（不會用掉回合）', disabled: swallowed },
          { label: '防禦', desc: '受到的傷害減半，精神回復 6' },
        ];
        if (combo) items.push({ label: '★ 晚餐時間', desc: '合體技：全家一起出手！傷害全部敵人、全家回復一半生命' });
        const c = await this.choose(items, { title: `${u.d.name} 的回合` });
        if (c === 0) {
          const t = await this.chooseTarget(this.aliveEnemies());
          if (!t) continue;
          await this.doAttack(u, t); break;
        }
        if (c === 1) {
          const list = SKILLS[u.key];
          const sItems = list.map((s) => {
            const need = s.need && !(u.burn && u.burn.metal === s.need);
            const cost = COST[s.id] || 0;
            const tag = s.need ? `〔${METALS[s.need].name}〕` : `　精神 ${cost}`;
            return { label: `${s.name}${tag}`, desc: s.desc + (need ? `（要先吞${METALS[s.need].name}）` : ''), disabled: need || u.mp < cost };
          });
          const si = await this.choose(sItems, { cancel: true, title: '技能' });
          if (si < 0) continue;
          const s = list[si];
          let t = null;
          if (s.target === 'enemy') { t = await this.chooseTarget(this.aliveEnemies()); if (!t) continue; }
          else if (s.target === 'ally') { t = await this.chooseTarget(this.aliveHeroes(), { label: (h) => `${h.d.name}　${Math.ceil(h.hp)}/${h.maxHp}` }); if (!t) continue; }
          else if (s.target === 'enemies') { t = await this.chooseTarget(this.aliveEnemies(), { all: true }); if (!t) continue; }
          else if (s.target === 'allies') { t = await this.chooseTarget(this.heroes, { all: true }); if (!t) continue; }
          u.mp -= COST[s.id] || 0;
          await this.doSkill(u, s, t); break;
        }
        if (c === 2) {
          const fever = u.rust >= RUST_FEVER;
          const mItems = u.d.metals.map((m) => {
            const n = this.fam[u.key].pouch[m];
            return { label: `${METALS[m].name}　×${n}`, desc: fever ? '金屬熱發作中，現在不能吞' : u.burn ? '正在燒另一片金屬' : METALS[m].desc, disabled: fever || !!u.burn || n <= 0 };
          });
          const mi = await this.choose(mItems, { cancel: true, title: '吞金屬' });
          if (mi < 0) continue;
          await this.doBurn(u, u.d.metals[mi]);
          swallowed = true;
          continue;
        }
        if (c === 3) {
          u.defending = true; u.mp = Math.min(u.maxMp, u.mp + 6);
          this.showBanner(`${u.d.name} 防禦`, 700); await this.wait(500); break;
        }
        if (c === 4) { await this.doCombo(u); break; }
      }
      if (!u.down) await this.endHeroTurn(u);
      this.refreshHud();
      if (!u.down) await this.tw({ targets: u.spr, x: u.home.x, duration: 180 });
    }

    async endHeroTurn(u) {
      u.mp = Math.min(u.maxMp, u.mp + 2);
      if (u.key === 'jasper' && this.frog && this.aliveEnemies().length) await this.frogAct(u);
      if (u.burn) {
        u.burn.turns--; u.rust = Math.min(RUST_MAX, u.rust + 1);
        if (u.burn.turns <= 0) {
          const m = METALS[u.burn.metal];
          u.burn = null; this.stopAura(u);
          if (u.key === 'jasper') this.clearSummons();
          this.showBanner(`${u.d.name} 的${m.name}燒完了`, 900); await this.wait(500);
        }
      } else u.rust = Math.max(0, u.rust - 1);
    }

    // ---------- damage math
    heroPow(u, phys) {
      if (phys) return u.d.atk * (this.burning('jeff', 'thundercobalt') && u.key === 'jeff' ? 1.5 : 1);
      return u.d.mag * (u.key === 'josh' && this.burning('josh', 'starsilver') ? 1.5 : 1);
    }
    calc(u, e, power, phys) {
      const crit = Math.random() < 0.08;
      let v = this.heroPow(u, phys) * power * rand(0.9, 1.1) - e.d.def * (phys ? 0.5 : 0.2);
      v = Math.max(1, Math.round(v * (crit ? 1.5 : 1)));
      return { v, crit };
    }
    async hitEnemy(u, e, power, phys, color = '#ffffff') {
      if (e.dead) return;
      const { v, crit } = this.calc(u, e, power, phys);
      await this.damageEnemy(e, v, { crit, color });
      if (!e.dead && u.key === 'josh' && this.burning('josh', 'frostnickel') && Math.random() < (e.boss ? 0.12 : 0.25)) { e.st.freeze = 1; this.popText(this.top(e), '凍住了！', '#bfe8ff'); }
    }

    popText(p, text, color = '#ffffff', size = 34) {
      const t = this.add.text(p.x + rand(-10, 10), p.y, text, { fontFamily: SERIF, fontSize: size, fontStyle: '900', color, stroke: '#1a0a06', strokeThickness: 6 }).setOrigin(0.5).setDepth(1600);
      this.tweens.add({ targets: t, y: p.y - 60, duration: 500, ease: 'Cubic.out' });
      this.tweens.add({ targets: t, alpha: 0, delay: 700, duration: 300, onComplete: () => t.destroy() });
    }
    flash(spr) {
      spr.setTintFill(0xffffff);
      this.time.delayedCall(80, () => { spr.clearTint(); });
    }
    async damageEnemy(e, v, { crit = false, color = '#ffffff' } = {}) {
      e.hp -= v;
      this.flash(e.spr);
      this.popText(this.top(e), crit ? `${v}！` : `${v}`, crit ? '#ffd040' : color, crit ? 42 : 34);
      if (crit) this.popText({ x: e.spr.x, y: this.top(e).y - 40 }, '會心！', '#ffd040', 22);
      this.tweens.add({ targets: e.spr, x: e.home.x - 10, duration: 50, yoyo: true, repeat: 2 });
      if (e.st.sleep && Math.random() < 0.5) e.st.sleep = 0;
      if (e.hp <= 0) await this.killEnemy(e);
      this.refreshHud();
    }
    async killEnemy(e) {
      e.dead = true; e.hp = 0;
      if (e.bob) e.bob.remove();
      this.sfx('enemydie', 0.6);
      this.burst(this.center(e).x, this.center(e).y, 0xffb080, 26, 220);
      e.spr.setTint(0xff6040);
      this.tweens.add({ targets: e.spr, alpha: 0, scaleY: e.d.scale * 0.2, y: e.spr.y + 10, duration: 500, ease: 'Quad.in' });
      if (e.stTxt) e.stTxt.setText('');
      await this.wait(300);
    }
    heal(h, v, pop = true) {
      if (h.down) return;
      const before = h.hp;
      h.hp = Math.min(h.maxHp, h.hp + v);
      if (pop) this.popText(this.top(h), `+${Math.round(h.hp - before)}`, '#8dff8a');
      this.healFx(h);
      this.refreshHud();
    }
    healFx(h) {
      const c = this.center(h);
      const em = this.add.particles(c.x, c.y + 40, 'glow', { x: { min: -40, max: 40 }, speedY: { min: -140, max: -60 }, lifespan: 800, scale: { start: 0.35, end: 0 }, tint: 0x9dff7a, blendMode: 'ADD', emitting: false }).setDepth(1100);
      em.explode(18); this.time.delayedCall(1000, () => em.destroy());
    }
    async damageHero(h, v, { quiet = false, color = '#ff8a7a' } = {}) {
      if (h.down) return;
      h.hp -= v;
      this.flash(h.spr);
      this.popText(this.top(h), `${v}`, color);
      if (h.hp <= 0) {
        h.hp = 0; h.down = true; h.burn = null; this.stopAura(h);
        if (h.key === 'jasper') this.clearSummons();
        h.spr.play(`${h.key}_down`);
        this.popText({ x: h.spr.x, y: this.top(h).y - 40 }, '倒下了', '#ffb0a0', 24);
      } else if (!quiet) {
        h.spr.play(`${h.key}_hurt`);
        h.spr.once('animationcomplete', () => { if (!h.down) h.spr.play(`${h.key}_idle`); });
      }
      this.refreshHud();
      await this.wait(120);
    }

    // ---------- effects
    burst(x, y, color, n = 16, speed = 180, scale = 0.4) {
      const em = this.add.particles(x, y, 'glow', { speed: { min: speed * 0.3, max: speed }, lifespan: 600, scale: { start: scale, end: 0 }, tint: color, blendMode: 'ADD', emitting: false }).setDepth(1100);
      em.explode(n); this.time.delayedCall(800, () => em.destroy());
    }
    proj(from, to, tex, { tint = null, scale = 1, arc = 0, dur = 380, spin = 0, trail = null } = {}) {
      return new Promise((resolve) => {
        const o = this.add.image(from.x, from.y, tex).setScale(scale).setDepth(1150);
        if (tint !== null) o.setTint(tint);
        if (tex === 'glow') o.setBlendMode('ADD');
        let em = null;
        if (trail !== null) em = this.add.particles(0, 0, 'glow', { follow: o, lifespan: 260, frequency: 16, scale: { start: 0.35 * scale, end: 0 }, tint: trail, blendMode: 'ADD' }).setDepth(1140);
        const s = { t: 0 };
        this.tweens.add({
          targets: s, t: 1, duration: dur, ease: 'Linear',
          onUpdate: () => { o.x = from.x + (to.x - from.x) * s.t; o.y = from.y + (to.y - from.y) * s.t - Math.sin(Math.PI * s.t) * arc; o.rotation += spin; },
          onComplete: () => { o.destroy(); if (em) { em.stop(); this.time.delayedCall(300, () => em.destroy()); } resolve(); },
        });
      });
    }
    startAura(h, color) {
      this.stopAura(h);
      h.aura = this.add.particles(0, 0, 'glow', {
        follow: h.spr, followOffset: { x: 0, y: -h.height * 0.5 }, x: { min: -h.height * 0.25, max: h.height * 0.25 }, y: { min: -h.height * 0.4, max: h.height * 0.4 },
        frequency: 70, lifespan: 700, speedY: { min: -70, max: -25 }, scale: { start: 0.28, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: color, blendMode: 'ADD',
      }).setDepth(h.spr.depth + 1);
    }
    stopAura(h) { if (h.aura) { h.aura.destroy(); h.aura = null; } }
    playAnim(u, a) {
      return new Promise((resolve) => {
        u.spr.play(`${u.key}_${a}`);
        u.spr.once('animationcomplete', () => { if (!u.down) u.spr.play(`${u.key}_idle`); resolve(); });
      });
    }
    async melee(u, t, fn) {
      const tx = t.spr.x + (t.boss ? 150 : 90), ty = t.slot[1] + 2;
      await this.tw({ targets: u.spr, x: tx, y: ty, duration: 230, ease: 'Quad.in' });
      u.spr.setDepth(ty + 2);
      const anim = this.playAnim(u, 'attack');
      await this.wait(330);
      await fn();
      await anim;
      await this.tw({ targets: u.spr, x: u.home.x - 30, y: u.home.y, duration: 260, ease: 'Quad.out' });
      u.spr.setDepth(u.home.y);
    }

    // ---------- actions
    async doAttack(u, t) {
      const name = u.d.name;
      this.showBanner(`${name} 攻擊`, 700);
      if (u.key === 'jeff') return this.melee(u, t, async () => { this.sfx('hit'); await this.hitEnemy(u, t, 1.0, true); });
      const anim = this.playAnim(u, 'attack');
      await this.wait(380);
      const from = { x: u.spr.x - 40, y: this.center(u).y - 10 };
      if (u.key === 'erin') { await this.proj(from, this.center(t), 'i_potion', { scale: 0.5, arc: 90, spin: 0.25 }); this.sfx('vial'); this.burst(this.center(t).x, this.center(t).y, 0x9dff7a, 14); }
      else if (u.key === 'josh') { this.sfx('light', 0.5); await this.proj(from, this.center(t), 'glow', { tint: 0xffffff, scale: 0.5, trail: 0xbfd8ff, dur: 260 }); }
      else { await this.proj(from, this.center(t), 'gear', { scale: 1.4, arc: 70, spin: 0.4 }); this.sfx('hit', 0.5); }
      await this.hitEnemy(u, t, 1.0, true);
      await anim;
    }

    async doSkill(u, s, t) {
      this.showBanner(`${u.d.name}・${s.name}`, 1000);
      const C = (x) => this.center(x);
      switch (s.id) {
        case 'shieldbash':
          return this.melee(u, t, async () => { this.sfx('hit'); this.cameras.main.shake(120, 0.004); await this.hitEnemy(u, t, 1.4, true); });
        case 'ironwall':
          await this.melee(u, t, async () => { this.sfx('hit'); this.burst(C(t).x, C(t).y, 0xe0502e, 20); await this.hitEnemy(u, t, 1.5, true); });
          this.ironwall = true; this.showBanner('鐵壁：家人受到的傷害減半，敵人只會打爸爸', 1300); await this.wait(800); return;
        case 'quake': {
          const anim = this.playAnim(u, 'skill');
          await this.wait(560);
          this.sfx('quake'); this.cameras.main.shake(400, 0.012);
          for (let x = 120; x < 900; x += 70) this.burst(x, 600 + rand(-20, 20), 0xc8a070, 6, 160, 0.3);
          for (const e of this.aliveEnemies()) {
            await this.hitEnemy(u, e, 1.15, true, '#bfe0ff');
            if (!e.dead && Math.random() < (e.boss ? 0.15 : 0.35)) { e.st.stun = 1; this.popText(this.top(e), '暈眩', '#ffe080', 24); }
          }
          await anim; return;
        }
        case 'herb': {
          await this.playAnim(u, 'skill');
          this.sfx('heal'); this.heal(t, Math.round(u.d.mag * 2.4 + 10)); await this.wait(500); return;
        }
        case 'sprout': {
          await this.playAnim(u, 'skill');
          this.sfx('heal');
          for (const h of this.heroes) {
            if (h.down) { this.revive(h, 0.35); this.popText(this.top(h), '站起來了！', '#8dff8a', 26); this.healFx(h); }
            else this.heal(h, Math.round(u.d.mag * 1.9 + 8));
          }
          await this.wait(600); return;
        }
        case 'lullaby': {
          await this.playAnim(u, 'skill');
          this.sfx('heal', 0.4);
          for (const e of this.aliveEnemies()) {
            this.burst(C(e).x, C(e).y, 0xeaa8ff, 14, 120);
            if (Math.random() < (e.boss ? 0.3 : 0.7)) { e.st.sleep = 2; this.popText(this.top(e), '睡著了', '#eaa8ff', 26); }
            else this.popText(this.top(e), '沒效', '#c0b0c0', 22);
          }
          for (const h of this.aliveHeroes()) h.rust = Math.max(0, h.rust - 1);
          this.refreshHud(); await this.wait(700); return;
        }
        case 'lightball': {
          const anim = this.playAnim(u, 'attack'); await this.wait(360);
          this.sfx('light'); await this.proj({ x: u.spr.x - 40, y: C(u).y - 10 }, C(t), 'glow', { tint: 0xffffff, scale: 0.8, trail: 0xbfd8ff, dur: 300 });
          this.burst(C(t).x, C(t).y, 0xdfe8ff, 18);
          await this.hitEnemy(u, t, 1.1, false, '#dfe8ff'); await anim; return;
        }
        case 'stararrow': {
          const anim = this.playAnim(u, 'skill'); await this.wait(620);
          this.sfx('light', 0.9);
          await this.proj({ x: u.spr.x - 40, y: C(u).y - 20 }, C(t), 'glow', { tint: 0xffffff, scale: 1.6, trail: 0xfff4c0, dur: 240 });
          this.cameras.main.flash(120, 255, 255, 230);
          this.burst(C(t).x, C(t).y, 0xfff4c0, 40, 300, 0.6);
          await this.hitEnemy(u, t, 2.4, false, '#fff4c0'); await anim; return;
        }
        case 'frostbloom': {
          const anim = this.playAnim(u, 'skill'); await this.wait(600);
          this.sfx('ice');
          for (const e of this.aliveEnemies()) {
            this.burst(C(e).x, C(e).y, 0x9fdcff, 26, 200, 0.45);
            e.spr.setTint(0x9fdcff);
            await this.hitEnemy(u, e, 1.25, false, '#bfe8ff');
            if (!e.dead && Math.random() < (e.boss ? 0.15 : 0.35)) { e.st.freeze = 1; this.popText(this.top(e), '凍住了！', '#bfe8ff', 24); }
            const ee = e; this.time.delayedCall(500, () => { if (!ee.dead) ee.spr.clearTint(); });
          }
          await anim; return;
        }
        case 'gear': {
          const anim = this.playAnim(u, 'attack'); await this.wait(380);
          const n = 1 + Math.floor(Math.random() * 3);
          for (let i = 0; i < n && !t.dead; i++) {
            await this.proj({ x: u.spr.x - 30, y: C(u).y }, C(t), 'gear', { scale: 1.4, arc: 60 + i * 20, spin: 0.5, dur: 300 });
            this.sfx('hit', 0.45); await this.hitEnemy(u, t, 0.62, false);
          }
          await anim; return;
        }
        case 'toyarmy': {
          const anim = this.playAnim(u, 'skill'); await this.wait(500);
          this.sfx('summon');
          const army = this.add.image(u.spr.x - 60, u.home.y, 'i_toyarmy').setOrigin(0.5, 0.9).setScale(2.4).setDepth(1000).setFlipX(false);
          await this.tw({ targets: army, x: 700, duration: 350 });
          for (let i = 0; i < 5; i++) {
            const es = this.aliveEnemies(); if (!es.length) break;
            const e = pick(es);
            this.tweens.add({ targets: army, x: e.spr.x + 70, y: e.slot[1], duration: 120 });
            await this.wait(130);
            this.sfx('hit', 0.4); this.burst(C(e).x, C(e).y, 0xe8903e, 10);
            await this.hitEnemy(u, e, 0.55, false, '#ffd0a0');
          }
          await this.tw({ targets: army, alpha: 0, duration: 250 }); army.destroy();
          await anim; return;
        }
        case 'shadowbite': {
          const anim = this.playAnim(u, 'skill'); await this.wait(400);
          const dog = this.dog || this.add.image(DOG_POS[0], DOG_POS[1], 'i_shadowdog').setOrigin(0.5, 0.9).setScale(2.4).setFlipX(true).setDepth(DOG_POS[1]);
          const hx = dog.x, hy = dog.y;
          await this.tw({ targets: dog, x: t.spr.x + 80, y: t.slot[1], duration: 220, ease: 'Quad.in' });
          this.sfx('claw'); this.burst(C(t).x, C(t).y, 0x9a7cff, 20);
          await this.hitEnemy(u, t, 1.9, false, '#d8c8ff');
          if (this.dog) await this.tw({ targets: dog, x: hx, y: hy, duration: 260 });
          else { await this.tw({ targets: dog, alpha: 0, duration: 200 }); dog.destroy(); }
          await anim; return;
        }
      }
    }

    async doBurn(u, metal) {
      const m = METALS[metal];
      this.fam[u.key].pouch[metal]--;
      this.showBanner(`${u.d.name} 吞下了${m.name}！　${m.desc}`, 1500);
      const anim = this.playAnim(u, 'burn');
      await this.wait(300); this.sfx('burn');
      await anim;
      const c = this.center(u);
      this.burst(c.x, c.y, m.color, 30, 220, 0.5);
      u.burn = { metal, turns: BURN_TURNS };
      this.startAura(u, m.color);
      if (metal === 'rustcopper') {
        this.sfx('summon');
        this.frog = this.add.image(FROG_POS[0], FROG_POS[1], 'i_frog').setOrigin(0.5, 0.9).setScale(2).setDepth(FROG_POS[1]).setAlpha(0);
        this.tweens.add({ targets: this.frog, alpha: 1, y: '-=0', duration: 300 });
        this.frogBob = this.tweens.add({ targets: this.frog, y: this.frog.y - 8, duration: 360, yoyo: true, repeat: -1, ease: 'Quad.out' });
      }
      if (metal === 'nighttin') {
        this.dog = this.add.image(DOG_POS[0], DOG_POS[1], 'i_shadowdog').setOrigin(0.5, 0.9).setScale(2.4).setFlipX(true).setDepth(DOG_POS[1]).setAlpha(0);
        this.tweens.add({ targets: this.dog, alpha: 0.92, duration: 400 });
      }
      this.refreshHud(u);
      await this.wait(300);
    }

    clearSummons() {
      if (this.frogBob) { this.frogBob.remove(); this.frogBob = null; }
      if (this.frog) { this.frog.destroy(); this.frog = null; }
      if (this.dog) { this.dog.destroy(); this.dog = null; }
    }

    async frogAct(u) {
      const es = this.aliveEnemies(); if (!es.length) return;
      const t = pick(es), f = this.frog;
      this.frogBob.pause();
      const hx = f.x, hy = f.y;
      this.showBanner('發條青蛙跳了出去！', 800);
      await this.tw({ targets: f, x: t.spr.x + 70, y: t.slot[1], duration: 300, ease: 'Sine.inOut' });
      this.sfx('hit', 0.45); this.burst(this.center(t).x, this.center(t).y, 0xe8903e, 12);
      await this.hitEnemy(u, t, 0.9, false, '#ffd0a0');
      await this.tw({ targets: f, x: hx, y: hy, duration: 300, ease: 'Sine.inOut' });
      if (this.frogBob) this.frogBob.resume();
    }

    async doCombo(u) {
      this.showBanner('合體技・晚餐時間！', 1800);
      const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(890);
      await this.tw({ targets: dim, fillAlpha: 0.55, duration: 300 });
      this.sfx('combo', 0.9);
      const anims = this.heroes.map((h) => this.playAnim(h, 'skill'));
      const dish = this.add.image(W / 2, H / 2 + 40, 'i_dinner').setScale(1).setDepth(1500).setAlpha(0);
      this.tweens.add({ targets: dish, alpha: 1, scale: 4, y: H / 2 - 60, duration: 700, ease: 'Back.out' });
      for (const h of this.heroes) this.burst(this.center(h).x, this.center(h).y, METALS[h.burn.metal].color, 24, 220, 0.5);
      await this.wait(900);
      this.cameras.main.flash(300, 255, 230, 180);
      this.burst(W / 2, H / 2 - 60, 0xffd080, 60, 420, 0.7);
      await this.tw({ targets: dish, alpha: 0, scale: 6, duration: 300 }); dish.destroy();
      const total = this.heroes.reduce((s, h) => s + h.d.mag, 0);
      for (const e of this.aliveEnemies()) {
        const v = Math.round((36 + total * 1.25) * rand(0.92, 1.08) - e.d.def * 0.2);
        this.burst(this.center(e).x, this.center(e).y, 0xffd080, 24, 260);
        await this.damageEnemy(e, v, { color: '#ffd080' });
      }
      for (const h of this.heroes) {
        this.heal(h, Math.round(h.maxHp * 0.5));
        h.burn = null; this.stopAura(h); h.rust = Math.max(0, h.rust - 2);
      }
      this.clearSummons();
      await Promise.all(anims);
      await this.tw({ targets: dim, fillAlpha: 0, duration: 300 }); dim.destroy();
      this.refreshHud();
    }

    // ---------- enemy turn
    async enemyTurn(e) {
      const name = e.d.name;
      for (const [k, label] of [['sleep', '睡得很熟'], ['freeze', '被凍住了，動不了'], ['stun', '頭昏眼花，動不了']]) {
        if (e.st[k] > 0) {
          e.st[k]--; this.refreshHud();
          this.showBanner(`${name} ${label}`, 800); this.popText(this.top(e), k === 'sleep' ? 'Zz' : '…', '#bfe8ff', 26);
          await this.wait(700); return;
        }
      }
      let moves = e.d.moves.filter((m) => !(m[1] === 'summon' && (this.aliveEnemies().length >= 3 || !this.freeSlot())));
      const tot = moves.reduce((s, m) => s + m[3], 0);
      let r = Math.random() * tot, mv = moves[0];
      for (const m of moves) { r -= m[3]; if (r <= 0) { mv = m; break; } }
      const [mname, kind, power, , extra] = mv;
      this.showBanner(`${name}・${mname}`, 1000);
      const atk = e.d.atk * (this.burning('erin', 'moonbismuth') ? 0.8 : 1);
      if (kind === 'summon') {
        await this.tw({ targets: e.spr, scaleY: e.d.scale * 1.08, duration: 200, yoyo: true });
        const slot = this.freeSlot();
        const n = this.makeEnemy(extra, slot); this.enemies.push(n);
        this.refreshHud(); await this.wait(700); return;
      }
      if (kind === 'all') {
        await this.tw({ targets: e.spr, x: e.home.x + 40, duration: 180, yoyo: true });
        this.sfx(e.boss ? 'quake' : 'claw', 0.6);
        if (e.boss) this.cameras.main.shake(300, 0.008);
        for (const h of this.aliveHeroes()) {
          this.burst(this.center(h).x, this.center(h).y, e.key === 'furnace_guardian' ? 0xff6a20 : 0xc8b8a8, 10);
          await this.damageHero(h, this.enemyDmg(atk, power, h));
        }
        await this.wait(400); return;
      }
      let target = this.pickTarget(kind === 'kids');
      if (!target) return;
      // the shadow dog may block a hit aimed at Josh, Erin or Jasper
      if (this.dog && target.key !== 'jeff' && Math.random() < 0.4) {
        const jas = this.heroes.find((h) => h.key === 'jasper');
        const dx = this.dog.x, dy = this.dog.y;
        await this.tw({ targets: this.dog, x: target.spr.x - 70, y: target.home.y, duration: 160 });
        this.showBanner('影犬擋下了攻擊！', 900); this.sfx('claw', 0.5);
        await this.tw({ targets: e.spr, x: e.home.x + 60, duration: 160, yoyo: true });
        this.burst(this.dog.x, this.dog.y - 50, 0x9a7cff, 16);
        await this.hitEnemy(jas, e, 0.8, false, '#d8c8ff');
        if (this.dog) await this.tw({ targets: this.dog, x: dx, y: dy, duration: 200 });
        return;
      }
      const hits = kind === 'multi' ? 2 : 1;
      await this.tw({ targets: e.spr, x: e.home.x + (e.boss ? 120 : 160), duration: 200, ease: 'Quad.in' });
      for (let i = 0; i < hits; i++) {
        this.sfx(e.boss ? 'hit' : 'claw', 0.6);
        if (e.boss) this.cameras.main.shake(160, 0.006);
        this.burst(this.center(target).x, this.center(target).y, kind === 'rust' ? 0xc87a3a : 0xffffff, 10);
        await this.damageHero(target, this.enemyDmg(atk, power, target));
        if (target.down) break;
      }
      if (kind === 'rust' && !target.down) { target.rust = Math.min(RUST_MAX, target.rust + 2); this.popText({ x: target.spr.x, y: this.top(target).y - 36 }, '鏽痕 +2', '#e0904a', 22); }
      if (kind === 'kids' && !target.down) this.popText({ x: target.spr.x, y: this.top(target).y - 36 }, '別想帶走我！', '#ffe0a0', 22);
      this.refreshHud();
      await this.tw({ targets: e.spr, x: e.home.x, duration: 260, ease: 'Quad.out' });
    }
    freeSlot() {
      const used = this.aliveEnemies().map((e) => e.slot);
      return this.slots.find((s) => !used.includes(s));
    }
    pickTarget(kids) {
      let list = this.aliveHeroes();
      if (!list.length) return null;
      const jeff = list.find((h) => h.key === 'jeff');
      if (jeff && (this.burning('jeff', 'emberiron') || this.ironwall) && !kids) return jeff;
      if (kids) { const k = list.filter((h) => h.key === 'josh' || h.key === 'jasper'); if (k.length) list = k; }
      const w = list.map((h) => (h.key === 'jeff' ? 1.5 : 1));
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
      return list[0];
    }
    enemyDmg(atk, power, h) {
      const def = h.d.def * (h.key === 'jeff' && this.burning('jeff', 'emberiron') ? 2 : 1);
      let v = atk * power * rand(0.9, 1.1) - def * 0.5;
      if (h.defending) v *= 0.5;
      if (this.ironwall && h.key !== 'jeff') v *= 0.5;
      return Math.max(1, Math.round(v));
    }

    // ---------- results
    async victory() {
      this.playMusic('victory');
      for (const h of this.aliveHeroes()) { this.stopAura(h); h.spr.play(`${h.key}_victory`); }
      this.showBanner('戰鬥勝利！', 0);
      await this.waitClick(AUTO ? 300 : 2400);
      this.banner.setVisible(false);
      for (const h of this.aliveHeroes()) h.spr.play(`${h.key}_idle`);
    }
    waitClick(minMs) {
      return new Promise((resolve) => {
        this.time.delayedCall(minMs, () => {
          if (AUTO) return resolve();
          const t = this.add.text(W / 2, 120, '（點一下或按 Enter 繼續）', { fontFamily: FONT, fontSize: 20, color: '#d8cdb8' }).setOrigin(0.5).setDepth(1500);
          const done = () => { this.keyHandler = null; this.clickHandler = null; t.destroy(); resolve(); };
          this.keyHandler = (c) => { if (c === 'Enter' || c === 'Space' || c === 'KeyZ') done(); };
          this.clickHandler = done;
        });
      });
    }
    async defeat() {
      if (this.music) this.tweens.add({ targets: this.music, volume: 0.1, duration: 800 });
      this.showBanner('全家都倒下了……', 0);
      await this.wait(1200);
      this.hud.setVisible(true);
      const c = await this.choose([{ label: '再試一次', desc: '從這場戰鬥開始重來' }], { title: '' });
      this.hud.setVisible(false);
      void c;
      return 'retry';
    }

    async ending() {
      this.hud.setVisible(false);
      this.playMusic('victory');
      const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setDepth(1900);
      await this.tw({ targets: dim, fillAlpha: 0.75, duration: 1200 });
      const t1 = this.add.text(W / 2, H / 2 - 50, '燼星之子', { fontFamily: SERIF, fontSize: 84, fontStyle: '900', color: '#ffe2a8', stroke: '#3a1408', strokeThickness: 8 }).setOrigin(0.5).setDepth(1950).setAlpha(0);
      const t2 = this.add.text(W / 2, H / 2 + 50, '第一章　灰風鎮（試玩）　完', { fontFamily: SERIF, fontSize: 30, color: '#f3e3c3' }).setOrigin(0.5).setDepth(1950).setAlpha(0);
      const t3 = this.add.text(W / 2, H / 2 + 110, '一家人的旅程，才剛開始。', { fontFamily: FONT, fontSize: 24, color: '#d8cdb8' }).setOrigin(0.5).setDepth(1950).setAlpha(0);
      await this.tw({ targets: [t1, t2, t3], alpha: 1, duration: 1200 });
      window.__ended = true;
      await this.waitClick(AUTO ? 200 : 2500);
      if (!AUTO) this.scene.start('Title');
    }
  }

  window.EMBER = { W, H, FONT, SERIF, ambient, Game, AUTO, MAN: null };

  window.addEventListener('load', () => {
    const start = () => (window.__game = new Phaser.Game({
      type: Phaser.AUTO, width: W, height: H, parent: 'game', backgroundColor: '#000000', pixelArt: true,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [Boot, Title, Game, ...(window.EMBER_SCENES || [])],
    }));
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('28px "LXGW WenKai TC"'), document.fonts.load('900 40px "Noto Serif TC"')]).finally(start);
    } else start();
  });
})();
