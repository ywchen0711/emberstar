// 燼星之子 — chapter 1 demo: a side-view turn-based battle game on Phaser 3.
'use strict';
(() => {
  const W = 1376, H = 768, BG_SCALE = 2, PANEL_Y = 618;
  const Q = new URLSearchParams(location.search);
  const AUTO = Q.has('auto');                       // test mode: plays itself, fast
  const FONT = '"LXGW WenKai TC", "Noto Serif TC", serif';
  const SERIF = '"Noto Serif TC", serif';
  // summons stand in the open ground in front of the family, facing the enemies
  const FROG_POS = [858, 648], DOG_POS = [846, 500];
  const HERO_POS = { jeff: [990, 560], josh: [1105, 520], jasper: [1118, 606], erin: [1240, 560] };
  const SLOTS = [[400, 560], [255, 522], [300, 612], [530, 606]];
  const BOSS_SLOTS = [[330, 614], [585, 532], [600, 612]];
  const FPS = { idle: 6, attack: 14, skill: 12, burn: 10, hurt: 14, knockback: 12, victory: 10, down: 10 };
  let MAN = null;
  // every backdrop / map picture and every music track the game loads
  const BGS = ['village', 'mine', 'furnace', 'town', 'map_mine1', 'map_mine2', 'wheat', 'mill', 'mossfield', 'map_farm', 'map_wheat', 'map_mill', 'city', 'roof', 'palace', 'map_city', 'map_roof', 'map_palace', 'forest', 'station', 'deep', 'map_forest', 'map_station', 'map_deep', 'crater', 'outpost', 'tower', 'map_crater', 'map_outpost', 'map_cliff'];
  const MUSIC = ['battle', 'boss', 'victory', 'town', 'prologue', 'farm', 'tears', 'city', 'lullaby', 'snow', 'post', 'hunt', 'crater', 'vahl', 'dawn'];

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
      for (const b of BGS) this.load.image(`bg_${b}`, `assets/bg/${b}.png`);
      for (const b of ['star', 'crater', 'tower', 'home']) this.load.image(`pr_${b}`, `assets/bg/pr_${b}.png`);
      for (const m of MUSIC) this.load.audio(`mu_${m}`, `assets/audio/${m}.mp3`);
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
      const want = Q.get('map');   // test: ?map=town|mine1|mine2 starts on that map
      this.scene.start(want ? 'Field' : 'Title', want ? { map: want } : undefined);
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
      this.add.text(380, 330, '第一季　金屬與家', { fontFamily: SERIF, fontSize: 30, color: '#f3e3c3' }).setOrigin(0.5).setDepth(950);
      let save = null;
      try { save = JSON.parse(localStorage.getItem('emberstar_save') || 'null'); } catch (e) { save = null; }
      if (save && save.v !== 2) save = null;
      const opts = save ? ['繼續旅程', '從頭開始'] : ['開始旅程'];
      let idx = 0, chosen = false;
      const rows = opts.map((t, i) => this.add.text(380, 450 + i * 54, t, { fontFamily: FONT, fontSize: 30, color: '#fff3d6' }).setOrigin(0.5).setDepth(950).setInteractive({ useHandCursor: true }));
      const cur = this.add.text(0, 0, '▶', { fontFamily: SERIF, fontSize: 26, color: '#ffd080' }).setOrigin(0.5).setDepth(950);
      if (save) this.add.text(380, 450 + opts.length * 54 + 6, `存檔：第 ${save.ch} 章　Jeff Lv${save.fam.jeff.lv}`, { fontFamily: FONT, fontSize: 18, color: '#c9b9a0' }).setOrigin(0.5).setDepth(950);
      const draw = () => { cur.setPosition(380 - rows[idx].width / 2 - 30, rows[idx].y); rows.forEach((r, i) => r.setColor(i === idx ? '#ffe2a8' : '#c9b9a0')); };
      const E = window.EMBER;
      const go = (i) => {
        if (chosen) return; chosen = true;
        this.sound.play('s_cursor');
        this.cameras.main.fadeOut(500, 0, 0, 0);
        if (save && i === 0) {
          Object.assign(E, { fam: save.fam, flags: save.flags || {}, inv: save.inv, coins: save.coins, ch: save.ch, codex: save.codex || {}, tips: save.tips || {}, tipShown: !!save.tipShown });
          this.time.delayedCall(520, () => this.scene.start('Field', { map: save.map, at: save.at || undefined }));
        } else {
          Object.assign(E, { fam: null, flags: {}, inv: null, coins: null, ch: null, codex: null, tips: null, tipShown: false });
          this.time.delayedCall(520, () => this.scene.start('Prologue'));
        }
      };
      rows.forEach((r, i) => { r.on('pointerover', () => { idx = i; draw(); }); r.on('pointerdown', () => go(i)); });
      this.input.keyboard.on('keydown', (e) => {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') { idx = (idx + opts.length - 1) % opts.length; draw(); }
        else if (e.code === 'ArrowDown' || e.code === 'KeyS') { idx = (idx + 1) % opts.length; draw(); }
        else if (['Enter', 'Space', 'KeyZ'].includes(e.code)) go(idx);
      });
      draw();
      const start = () => go(save ? 1 : 0);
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
      this.ambientColor = { village: 0xc8b8a8, mine: 0xffa050, furnace: 0xff5a20, wheat: 0xffe0a0, mill: 0xffd8a0, mossfield: 0xa8f070, city: 0xd8a8ff, roof: 0xffc8a0, palace: 0xe0c090, forest: 0xc8d8ff, station: 0xffd0a0, deep: 0x98b0ff, crater: 0xffa070, outpost: 0xff9060 };
      this.amb = ambient(this, 0xc8b8a8);
      // family state carries between battles and the map (window.EMBER.party)
      this.fam = window.EMBER.party();
      this.heroes = PARTY.map((k) => this.makeHero(k));
      this.enemies = [];
      this.buildHud();
      this.banner = this.add.text(W / 2, 106, '', { fontFamily: FONT, fontSize: 30, color: '#fff3d6', backgroundColor: '#000000aa', padding: { x: 22, y: 8 } })
        .setOrigin(0.5).setDepth(1500).setVisible(false);
      this.music = null;
      window.__scene = 'Game';
      this.runBattle(data).catch((e) => { console.error(String(e && e.stack || e)); });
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
    makeEnemy(key, slot) {
      const d = ENEMIES[key], e = MAN.enemies[key];
      const [x, y] = slot;
      const fly = d.fly || 0;
      const spr = this.add.image(x - 260, y - fly, `e_${key}`).setOrigin(0.5, e.foot / e.size).setScale(d.scale).setDepth(y).setAlpha(0);
      const u = { kind: 'enemy', key, d, spr, home: { x, y: y - fly }, slot, hp: d.hp, maxHp: d.hp, st: { sleep: 0, freeze: 0, stun: 0, blind: 0, mark: 0, rust: 0, brk: 0, atkdn: 0 }, buffs: {}, adapt: [], height: (e.foot - e.top) * d.scale, dead: false, boss: !!d.boss };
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

    center(u) { return { x: u.spr.x, y: u.spr.y - u.height * 0.55 }; }
    top(u) { return { x: u.spr.x, y: u.spr.y - u.height - 12 }; }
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
        const burnT = this.add.text(x + 32, y + 101, '', { fontFamily: FONT, fontSize: 16, color: '#ffd9a0' });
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
    // ---------- menus and targeting
    choose(items, { cancel = false, title = '' } = {}) {
      return new Promise((resolve) => {
        this.menuC.removeAll(true);
        let idx = items.findIndex((it) => !it.disabled); if (idx < 0) idx = 0;
        const x = 30, lh = items.length > 4 ? 28 : 30;
        // long lists grow upward out of the panel, on their own dark card
        const y0 = Math.min(PANEL_Y + 14, H - 16 - items.length * lh - (title ? 20 : 0));
        if (y0 < PANEL_Y + 14) {
          // one card from the top of the list down to the bottom of the screen, so the panel line never runs through it
          const g = this.add.graphics(); g.fillStyle(0x0b0710, 0.96); g.fillRoundedRect(12, y0 - 12, 372, H - 6 - (y0 - 12), 10);
          g.lineStyle(2, 0xc8a060, 0.7); g.strokeRoundedRect(12, y0 - 12, 372, H - 6 - (y0 - 12), 10);
          this.menuC.add(g);
        }
        window.__menu = title || 'menu';
        if (title) this.menuC.add(this.add.text(x, y0 - 2, title, { fontFamily: FONT, fontSize: 16, color: '#c9a878' }));
        const top = y0 + (title ? 20 : 0);
        const cur = this.add.text(x, top, '▶', { fontFamily: SERIF, fontSize: 20, color: '#ffd080' });
        this.menuC.add(cur);
        // "name　cost" labels: the part after the first full-width space goes in its own column, lined up across rows
        const style = (it) => ({ fontFamily: FONT, fontSize: items.length > 4 ? 21 : 24, color: it.disabled ? '#6a6060' : '#fff3d6' });
        const parts = items.map((it) => { const k = it.label.indexOf('　'); return k < 0 ? [it.label, ''] : [it.label.slice(0, k), it.label.slice(k + 1).replace(/^　+/, '')]; });
        const names = items.map((it, i) => this.add.text(x + 26, top + i * lh, parts[i][0], style(it)));
        const col = x + 26 + Math.max(0, ...names.filter((t, i) => parts[i][1]).map((t) => t.width)) + 18;
        const rows = items.map((it, i) => {
          const t = names[i];
          const tail = parts[i][1] ? this.add.text(col, top + i * lh, parts[i][1], style(it)) : null;
          // the whole row is clickable, not only the letters
          const hit = this.add.zone(x, top + i * lh, 372 - x, lh).setOrigin(0).setInteractive({ useHandCursor: !it.disabled });
          hit.on('pointerover', () => { if (!it.disabled) { idx = i; draw(); } });
          hit.on('pointerdown', () => { if (!it.disabled) { idx = i; done(i); } });
          this.menuC.add([t, hit]); if (tail) this.menuC.add(tail);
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
          // on the title line, top right of the menu, clear of the options
          const back = this.add.text(360, title ? y0 + 8 : H - 30, '返回', { fontFamily: FONT, fontSize: 18, color: '#c9a878' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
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

    // ---------- one battle, called from the map (Field); hands the result back when done
    async runBattle(data) {
      const E = window.EMBER;
      let res;
      do { res = await this.battle(data.battle, !!data.battle.tip && !E.tipShown); E.tipShown = true; } while (res === 'retry');
      E.fam = this.fam;
      if (this.music) this.tweens.add({ targets: this.music, volume: 0, duration: 450 });
      this.cameras.main.fadeOut(500, 0, 0, 0);
      await this.wait(520);
      if (this.music) this.music.stop();
      this.scene.wake(data.from || 'Field', { result: res });
      this.scene.stop();
    }

    // ---------- battle
    cleanupEnemies() {
      for (const e of this.enemies) { e.spr.destroy(); if (e.bar) e.bar.destroy(); if (e.stTxt) e.stTxt.destroy(); if (e.bob) e.bob.remove(); }
      this.enemies = [];
    }

    checkEnd() {
      if (!this.aliveEnemies().length) return 'win';
      if (!this.aliveHeroes().length) return 'lose';
      return null;
    }

    async halfTalk() {
      if (!this.halfLines) return;
      const b = this.enemies.find((e) => e.boss && !e.dead);
      if (b && b.hp <= b.maxHp / 2) {
        const lines = this.halfLines; this.halfLines = null;
        await this.say(lines);
      }
    }

    // ---------- hero turn
    // ---------- damage math
    popText(p, text, color = '#ffffff', size = 34) {
      const t = this.add.text(p.x + rand(-10, 10), p.y, text, { fontFamily: SERIF, fontSize: size, fontStyle: '900', color, stroke: '#1a0a06', strokeThickness: 6 }).setOrigin(0.5).setDepth(1600);
      this.tweens.add({ targets: t, y: p.y - 60, duration: 500, ease: 'Cubic.out' });
      this.tweens.add({ targets: t, alpha: 0, delay: 700, duration: 300, onComplete: () => t.destroy() });
    }
    flash(spr) {
      spr.setTintFill(0xffffff);
      this.time.delayedCall(80, () => { spr.clearTint(); });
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
    // ---------- enemy turn
    freeSlot() {
      const used = this.aliveEnemies().map((e) => e.slot);
      return this.slots.find((s) => !used.includes(s));
    }
    // ---------- results
    waitClick(ms) {
      return new Promise((resolve) => {
        let over = false;
        const done = () => { if (over) return; over = true; this.keyHandler = null; this.clickHandler = null; resolve(); };
        this.time.delayedCall(ms, done);
        this.time.delayedCall(Math.min(500, ms), () => {
          if (over) return;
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

  }

  window.EMBER = { W, H, FONT, SERIF, ambient, Game, AUTO, MAN: null, HERO_POS, FROG_POS, DOG_POS, SLOTS, BOSS_SLOTS, PANEL_Y, BG_SCALE };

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
