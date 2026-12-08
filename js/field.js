// 燼星之子 — the walkable maps of chapter 1: 灰風鎮, the old mine road and the furnace hall.
// Walk, talk, rest, run into monsters; story events fire when the family reaches a spot.
'use strict';
(() => {
  const { W, H, FONT, SERIF, ambient, Game, AUTO } = window.EMBER;
  const MS = 3;            // map pixel scale (512 -> 1536)
  const CS = 2;            // character scale
  const SPEED = 240;
  const DIRS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const S = (d) => DIRS.indexOf(d);
  const ORDER = ['jeff', 'erin', 'josh', 'jasper'];
  const HSCALE = { jeff: 1, erin: 1, josh: 0.9, jasper: 0.84 };
  const R = (x0, y0, x1, y1) => [x0, y0, x1, y1];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  class Field extends Phaser.Scene {
    constructor() { super('Field'); }

    create(data) {
      data = data || {};
      const M = this.M = MAPS[data.map || 'town'];
      this.mapKey = data.map || 'town';
      this.runId = (this.runId || 0) + 1;
      this.leaving = false; this.target = null; this.resolveFight = null;
      this.flags = window.EMBER.flags = window.EMBER.flags || {};
      this.cameras.main.setZoom(1).fadeIn(800, 0, 0, 0);
      const WW = 512 * MS;
      this.add.image(0, 0, M.bg).setOrigin(0).setScale(MS).setDepth(0);
      this.cameras.main.setBounds(0, 0, WW, WW);
      this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(880).setAlpha(0.85);
      ambient(this, M.ambient).setScrollFactor(0);
      const rect = ([a, b, c, d]) => new Phaser.Geom.Rectangle(a * MS, b * MS, (c - a) * MS, (d - b) * MS);
      this.blocks = (M.blocks || []).map(rect);
      this.walk = M.walk ? M.walk.map(rect) : null;
      this.zones = (M.zones || []).map((z) => ({ ...z, r: rect(z.rect) }));
      this.exits = (M.exits || []).map((z) => ({ ...z, r: rect(z.rect) }));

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
      const [sx, sy, sdir] = data.at || M.start;
      const back = { north: [0, 1], south: [0, -1], east: [-1, 0], west: [1, 0] }[sdir] || [0, 1];
      this.heroes = ORDER.map((k, i) => {
        const spr = this.add.sprite(sx * MS, sy * MS, `w_${k}_rot`, S(sdir)).setOrigin(0.5, 0.9).setScale(CS * HSCALE[k]);
        return { key: k, spr, dir: sdir, down: false };
      });
      this.lead = this.heroes[0];
      this.noHop = true;   // speakers don't hop here: their positions are live
      this.trail = [];
      for (let i = 0; i < 80; i++) this.trail.push({ x: sx * MS + back[0] * i * 3, y: sy * MS + back[1] * i * 3 });

      this.npcs = (M.npcs || []).map((n) => {
        const spr = this.add.sprite(n.x * MS, n.y * MS, `n_${n.key}_rot`, S(n.dir)).setOrigin(0.5, 0.9).setScale(CS * (n.scale || 1)).setDepth(n.y * MS);
        spr.setInteractive({ useHandCursor: true });
        return { ...n, x: n.x * MS, y: n.y * MS, spr, talked: 0, name: window.EMBER.MAN.npcs[n.key] };
      });
      for (const n of this.npcs) this.blocks.push(new Phaser.Geom.Rectangle(n.x - 22, n.y - 18, 44, 26));
      this.spots = (M.spots || []).map((t) => ({ ...t, x: t.x * MS, y: t.y * MS, talked: 0 }));
      for (const t of this.spots) if (t.rest) this.restGlow(t);
      this.props = {};
      for (const pr of M.props || []) {
        if (pr.hideIf && this.flags[pr.hideIf]) continue;
        const o = this.add.image(pr.x * MS, pr.y * MS, pr.tex).setOrigin(0.5, 0.9).setScale(pr.scale || 1.6).setDepth(pr.y * MS).setFlipX(!!pr.flip);
        if (pr.bob) this.tweens.add({ targets: o, y: o.y - 6, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.props[pr.id] = o;
      }

      this.prompt = this.add.text(0, 0, '！', { fontFamily: SERIF, fontSize: 30, fontStyle: '900', color: '#ffe08a', stroke: '#2a1408', strokeThickness: 6 }).setOrigin(0.5).setDepth(5000).setVisible(false);
      this.tweens.add({ targets: this.prompt, scale: 1.2, duration: 400, yoyo: true, repeat: -1 });
      this.goal = this.add.text(20, H - 20, '', { fontFamily: FONT, fontSize: 22, color: '#fff3d6', backgroundColor: '#000000aa', padding: { x: 12, y: 6 } }).setOrigin(0, 1).setScrollFactor(0).setDepth(1500);
      this.hint = this.add.text(W - 20, H - 20, '方向鍵／WASD 移動　Enter 對話・調查　也可以用滑鼠點', { fontFamily: FONT, fontSize: 18, color: '#d8cdb8', backgroundColor: '#00000088', padding: { x: 10, y: 4 } }).setOrigin(1, 1).setScrollFactor(0).setDepth(1500);
      this.makeStatus();
      this.cameras.main.startFollow(this.lead.spr, true, 0.12, 0.12);
      for (const d of DIRS) for (const k of ORDER) {
        const key = `walk_${k}_${d}`;
        if (!this.anims.exists(key)) this.anims.create({ key, frames: this.anims.generateFrameNumbers(`w_${k}_${d}`), frameRate: 10, repeat: -1 });
      }
      this.music = this.sound.add(M.music, { loop: true, volume: 0 });
      this.music.play(); this.tweens.add({ targets: this.music, volume: M.musicVol || 0.4, duration: 1500 });
      this.stepsToFight = this.nextEncounter();
      this.events.on('wake', (sys, d) => this.onWake(d));
      this.busy = true;
      window.__scene = 'Field'; window.__map = this.mapKey;
      this.time.delayedCall(900, async () => {
        if (M.intro && !this.flags[`intro_${this.mapKey}`]) { this.flags[`intro_${this.mapKey}`] = 1; await M.intro.call(this); }
        this.setGoal(M.goal ? M.goal.call(this) : '');
        this.busy = false;
        if (AUTO) this.autoplay().catch((e) => { if (e !== 'stale') console.error(String(e && e.stack || e)); });
      });
    }

    // ---------- helpers
    wait(ms) { return new Promise((r) => this.time.delayedCall(ms, r)); }
    setGoal(t) { this.goal.setText(t).setVisible(!!t); }
    things() { return [...this.npcs, ...this.spots]; }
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
      if (this.walk && !this.walk.some((w) => w.contains(x - 14, y) && w.contains(x + 14, y))) return true;
      return this.blocks.some((b) => Phaser.Geom.Intersects.RectangleToRectangle(r, b));
    }
    restGlow(t) {
      const g = this.add.image(t.x, t.y - 20, 'glow').setTint(0xffb060).setBlendMode('ADD').setScale(1.6).setAlpha(0.5).setDepth(t.y - 1);
      this.tweens.add({ targets: g, alpha: 0.85, scale: 1.9, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    // party hp/mp, top right
    makeStatus() {
      const HE = HEROES;
      this.status = this.add.container(W - 74, 16).setScrollFactor(0).setDepth(1500);
      this.statusRows = ORDER.map((k, i) => {
        const y = i * 26;
        const name = this.add.text(-250, y, HE[k].name, { fontFamily: FONT, fontSize: 18, color: HE[k].color }).setOrigin(0, 0);
        const bg = this.add.rectangle(-170, y + 6, 120, 10, 0x000000, 0.6).setOrigin(0, 0);
        const bar = this.add.rectangle(-170, y + 6, 120, 10, 0x7ad36a).setOrigin(0, 0);
        const num = this.add.text(-40, y, '', { fontFamily: FONT, fontSize: 16, color: '#e8dcc4' }).setOrigin(0, 0);
        this.status.add([name, bg, bar, num]);
        return { k, bar, num };
      });
      const back = this.add.rectangle(-262, -8, 262, ORDER.length * 26 + 12, 0x000000, 0.45).setOrigin(0, 0);
      this.status.addAt(back, 0);
      this.refreshStatus();
    }
    refreshStatus() {
      const P = window.EMBER.party();
      for (const r of this.statusRows) {
        const f = P[r.k], max = HEROES[r.k].hp, t = Math.max(0, f.hp / max);
        r.bar.width = 120 * t; r.bar.fillColor = t > 0.5 ? 0x7ad36a : t > 0.25 ? 0xe8c64a : 0xe0583e;
        r.num.setText(`${Math.round(f.hp)}/${max}`);
      }
    }

    // ---------- movement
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
        const ox = p.x, oy = p.y;
        const nx = p.x + vx * SPEED * dt, ny = p.y + vy * SPEED * dt;
        if (!this.blocked(nx, p.y)) { p.x = nx; moved = true; }
        if (!this.blocked(p.x, ny)) { p.y = ny; moved = true; }
        if (!moved && this.target) this.target = null;
        this.lead.dir = DIRS[(Math.round(Math.atan2(vy, vx) / (Math.PI / 4)) + 8) % 8];
        if (moved) {
          const last = this.trail[0];
          if (Phaser.Math.Distance.Between(last.x, last.y, p.x, p.y) > 3) this.trail.unshift({ x: p.x, y: p.y });
          if (this.trail.length > 200) this.trail.pop();
          this.walked(Math.hypot(p.x - ox, p.y - oy));
        }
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
      if (n) this.prompt.setPosition(n.x, n.y - (n.spr ? 130 : 90)).setVisible(true); else this.prompt.setVisible(false);
      if (!this.busy) this.checkZones();
    }

    animate(live) {
      for (const h of this.heroes) {
        h.spr.setDepth(h.spr.y);
        if (live && h.moving) h.spr.play(`walk_${h.key}_${h.dir}`, true);
        else { h.spr.stop(); h.spr.setTexture(`w_${h.key}_rot`, S(h.dir)); }
      }
    }

    // story spots and exits: fire when Jeff steps in
    checkZones() {
      const p = this.lead.spr;
      for (const z of this.zones) {
        if (this.flags[z.id] || !z.r.contains(p.x, p.y)) continue;
        if (z.when && !z.when.call(this)) continue;
        this.flags[z.id] = 1;
        this.runEvent(z.run);
        return;
      }
      for (const x of this.exits) {
        if (!x.r.contains(p.x, p.y)) continue;
        if (x.need && !x.need.call(this)) { this.runEvent(x.blocked); return; }
        this.leave(x.to, x.at);
        return;
      }
    }
    async runEvent(fn) {
      this.busy = true; this.target = null; this.prompt.setVisible(false);
      try { await fn.call(this); } catch (e) { console.error(String(e && e.stack || e)); }
      this.setGoal(this.M.goal ? this.M.goal.call(this) : '');
      if (!this.leaving) this.busy = false;
    }
    // step back out of a zone the family may not pass yet
    pushBack(dx, dy) {
      this.lead.spr.x += dx * MS; this.lead.spr.y += dy * MS;
      this.trail.unshift({ x: this.lead.spr.x, y: this.lead.spr.y });
    }

    leave(to, at) {
      if (this.leaving) return;
      this.leaving = true; this.busy = true;
      this.tweens.add({ targets: this.music, volume: 0, duration: 900 });
      this.cameras.main.fadeOut(900, 0, 0, 0);
      this.time.delayedCall(950, () => { this.music.stop(); this.scene.restart({ map: to, at }); });
    }

    // ---------- talking
    face(n) {
      if (!n.spr) return null;
      const dx = this.lead.spr.x - n.x, dy = this.lead.spr.y - n.y;
      n.spr.setFrame(S(DIRS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]));
      const back = n.dir;
      return () => n.spr.setFrame(S(back));
    }
    give(metal, n = 1) {
      const P = window.EMBER.party();
      for (const k of ORDER) if (metal in P[k].pouch) P[k].pouch[metal] += n;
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
      const L = n.talk.call(this, first);
      if (L.lines && L.lines.length) await this.say(L.lines);
      if (L.after) await L.after.call(this);
      if (n.rest) await this.rest();
      if (restore && !n.stay) restore();
      this.setGoal(this.M.goal ? this.M.goal.call(this) : '');
      this.busy = false;
    }

    async rest() {
      const P = window.EMBER.party();
      for (const k of ORDER) {
        const f = P[k];
        f.hp = HEROES[k].hp; f.mp = window.EMBER.MP[k]; f.rust = 0;
        for (const m of HEROES[k].metals) f.pouch[m] = Math.max(f.pouch[m], 3);
      }
      this.sound.play('s_heal', { volume: 0.6 });
      for (const h of this.heroes) {
        const em = this.add.particles(h.spr.x, h.spr.y - 30, 'glow', { x: { min: -24, max: 24 }, speedY: { min: -120, max: -50 }, lifespan: 800, scale: { start: 0.3, end: 0 }, tint: 0x9dff7a, blendMode: 'ADD', emitting: false }).setDepth(3000);
        em.explode(14); this.time.delayedCall(1000, () => em.destroy());
      }
      this.refreshStatus();
      await this.say([[null, '全家休息了一會兒。生命、精神全滿，鏽痕消退，金屬囊補到每種 3 片。']]);
    }

    // ---------- fights
    nextEncounter() { const e = this.M.encounters; return e ? Phaser.Math.Between(e.every[0], e.every[1]) : Infinity; }
    walked(px) {
      if (!this.M.encounters || AUTO) return;
      this.stepsToFight -= px;
      if (this.stepsToFight <= 0) { this.stepsToFight = this.nextEncounter(); this.runEvent(() => this.encounter()); }
    }
    encounter() {
      const E = this.M.encounters;
      const table = typeof E.table === 'function' ? E.table.call(this) : E.table;
      if (!table.length) return Promise.resolve();
      return this.fight({ bg: E.bg, music: 'battle', enemies: pick(table) });
    }
    // a battle: the map sleeps, the battle scene runs, then wakes the map with the result
    fight(def) {
      return new Promise((resolve) => {
        this.busy = true; this.target = null;
        this.sound.play('s_hit', { volume: 0.5 });
        this.cameras.main.flash(250, 255, 240, 220);
        this.cameras.main.shake(300, 0.006);
        this.tweens.add({ targets: this.music, volume: 0, duration: 500 });
        this.tweens.add({ targets: this.cameras.main, zoom: 1.25, duration: 560, ease: 'Quad.in' });
        this.time.delayedCall(640, () => {
          this.music.pause();
          this.resolveFight = resolve;
          this.scene.sleep();
          this.scene.run('Game', { battle: def, from: 'Field' });
        });
      });
    }
    onWake(d) {
      window.__scene = 'Field';
      this.input.keyboard.resetKeys();
      this.tweens.killTweensOf(this.cameras.main);
      this.cameras.main.setZoom(1).fadeIn(500, 0, 0, 0);
      this.music.resume(); this.tweens.add({ targets: this.music, volume: this.M.musicVol || 0.4, duration: 900 });
      this.refreshStatus();
      this.stepsToFight = this.nextEncounter();
      const r = this.resolveFight; this.resolveFight = null;
      if (r) r(d && d.result);
    }

    async ending() {
      this.busy = true;
      this.goal.setVisible(false); this.hint.setVisible(false); this.status.setVisible(false);
      this.tweens.add({ targets: this.music, volume: 0, duration: 1500 });
      const v = this.sound.add('mu_victory', { volume: 0.45 }); v.play();
      const dim = this.add.rectangle(0, 0, W, H, 0x000000, 0).setOrigin(0).setScrollFactor(0).setDepth(1900);
      await new Promise((r) => this.tweens.add({ targets: dim, fillAlpha: 0.75, duration: 1200, onComplete: r }));
      const mk = (y, t, st) => this.add.text(W / 2, H / 2 + y, t, st).setOrigin(0.5).setScrollFactor(0).setDepth(1950).setAlpha(0);
      const t1 = mk(-50, '燼星之子', { fontFamily: SERIF, fontSize: 84, fontStyle: '900', color: '#ffe2a8', stroke: '#3a1408', strokeThickness: 8 });
      const t2 = mk(50, '第一章　灰風鎮（試玩）　完', { fontFamily: SERIF, fontSize: 30, color: '#f3e3c3' });
      const t3 = mk(110, '一家人的旅程，才剛開始。', { fontFamily: FONT, fontSize: 24, color: '#d8cdb8' });
      this.tweens.add({ targets: [t1, t2, t3], alpha: 1, duration: 1200 });
      window.__ended = true;
      if (AUTO) return;
      await this.wait(3000);
      await new Promise((r) => { this.keyHandler = () => r(); this.clickHandler = () => r(); });
      this.keyHandler = null; this.clickHandler = null;
      v.stop(); this.music.stop();
      this.scene.start('Title');
    }

    // ---------- test mode: visit everything on the map, fight once, move on
    async autoplay() {
      const id = this.runId;
      const go = async (x, y) => {
        if (id !== this.runId) throw 'stale';
        this.lead.spr.setPosition(x * MS, y * MS); this.trail.unshift({ x: x * MS, y: y * MS });
        await this.wait(250);
        while (this.busy) await this.wait(100);
      };
      for (const t of this.things()) {
        await go(t.x / MS, t.y / MS + 22);
        await this.interact();
      }
      if (this.M.encounters) { this.busy = true; await this.encounter(); this.busy = false; }
      for (const st of this.M.auto || []) await go(st[0], st[1]);
    }
  }
  // dialogue box shared with the battle scene
  Field.prototype.say = Game.prototype.say;

  // ======================================================================
  // the maps (coordinates in map pixels, 0..512)
  const MAPS = {};

  MAPS.town = {
    bg: 'bg_town', music: 'mu_town', ambient: 0xffc890, start: [252, 425, 'north'],
    blocks: [
      R(0, 0, 512, 64), R(0, 64, 204, 120), R(262, 64, 512, 118), R(262, 60, 372, 186),
      R(372, 60, 512, 186), R(410, 186, 512, 238), R(0, 120, 100, 228), R(100, 120, 186, 170), R(104, 166, 182, 242),
      R(0, 222, 92, 252), R(232, 232, 282, 286), R(48, 294, 192, 448), R(334, 306, 444, 452), R(384, 242, 494, 342),
      R(112, 452, 192, 512), R(334, 452, 422, 512), R(0, 252, 44, 512), R(468, 338, 512, 512), R(440, 238, 512, 250),
      R(204, 314, 222, 352), R(286, 314, 306, 352), R(198, 448, 222, 484), R(288, 448, 312, 484), R(184, 138, 202, 168),
      R(40, 458, 114, 484), R(420, 458, 470, 484), R(0, 500, 512, 512),
    ],
    npcs: [
      { key: 'glenn',  x: 233, y: 140, dir: 'south', stay: true, talk: (f) => TALK.glenn(f) },
      { key: 'granny', x: 146, y: 254, dir: 'south', scale: 0.92, talk: (f) => TALK.granny(f) },
      { key: 'lily',   x: 304, y: 270, dir: 'south-west', scale: 0.84, talk: (f) => TALK.lily(f) },
      { key: 'lan',    x: 322, y: 296, dir: 'west', talk: (f) => TALK.lan(f) },
      { key: 'patrol', x: 256, y: 490, dir: 'south', talk: (f) => TALK.patrol(f) },
    ],
    spots: [{ key: 'well', x: 257, y: 290, talk: (f) => TALK.well(f) }],
    exits: [{ rect: R(204, 96, 262, 124), to: 'mine1', need() { return this.flags.glenn; },
      async blocked() { await this.say([['jeff', '先跟葛倫叔打聲招呼再走。']]); this.pushBack(0, 14); } }],
    async intro() {
      await this.say([
        [null, '灰風鎮，入夜。帝國的收爐官就要來了。'],
        ['jeff', '大家準備好，就到礦坑口找葛倫叔。走之前……跟鎮上的人道個別吧。'],
        ['jasper', '我可以跟小莉說再見嗎？'],
        ['erin', '可以。但是不能說我們要去哪裡，知道嗎？'],
      ]);
    },
    goal() { return this.flags.glenn ? '目標：走進北邊的礦坑舊道' : '目標：到北邊的礦坑口找葛倫爺爺'; },
    auto: [[233, 112]],
  };


  // ---------------------------------------------------------------- the old mine road
  MAPS.mine1 = {
    bg: 'bg_map_mine1', music: 'mu_town', musicVol: 0.22, ambient: 0xffa050, start: [268, 494, 'north'],
    walk: [R(150, 450, 400, 510), R(225, 298, 312, 456), R(118, 246, 200, 302), R(200, 260, 362, 302), R(108, 126, 162, 252), R(108, 90, 408, 128), R(228, 60, 286, 94)],
    blocks: [R(234, 338, 254, 376), R(266, 262, 298, 284), R(330, 238, 362, 268), R(212, 296, 248, 330)],
    spots: [{ key: 'fire', x: 282, y: 276, rest: true, talk: (f) => f ? { lines: [
      [null, '營火還有一點溫度。看來不久前，還有人在這裡休息過。'],
      ['jeff', '這條坑道我二十年前走過一次。那時候，是你們媽媽拉著我的手逃出來的。'],
      ['josh', '爸……你們以前真的是嚐金者？'],
      ['erin', '是啊。所以我們比誰都清楚鑄塔是什麼地方。我們不會讓任何人把你們帶走。'],
      ['jasper', '那我也會保護媽媽！'],
      ['erin', '好，那就拜託你了，小騎士。'],
      ['erin', '再往裡面走，會有咬人的蝙蝠。被咬到，身上的鏽痕會變多。累了就回來營火這裡。'],
    ] } : { lines: [['jasper', '火好溫暖……再坐一下就好。']] } }],
    props: [{ id: 'rat', tex: 'e_rat_king', x: 300, y: 112, scale: 1.3, hideIf: 'ratking', bob: true }],
    zones: [
      { id: 'patrol', rect: R(108, 150, 162, 210), async run() {
        const P = [0, 1].map((i) => this.add.sprite((130 + i * 26) * MS, 300 * MS, 'n_patrol_rot', S('north')).setOrigin(0.5, 0.9).setScale(CS).setDepth(3000));
        this.lead.dir = 'south';
        for (const h of this.heroes) h.dir = 'south';
        this.animate(false);
        await this.say([['帝國巡查兵', '找到了！']]);
        await new Promise((r) => this.tweens.add({ targets: P, y: `-=${70 * MS}`, duration: 900, onComplete: r }));
        await this.say([
          ['帝國巡查兵', '收爐官大人有令——兩個小孩帶走！'],
          ['jeff', '……你們可以試試看。'],
        ]);
        await this.fight({ bg: 'mine', music: 'battle', enemies: ['patrol', 'patrol'] });
        P.forEach((o) => o.destroy());
        await this.say([
          ['josh', '他們追得好快。'],
          ['jeff', '收爐官瓦爾……他不會放棄的。走，往深處。'],
        ]);
      } },
      { id: 'ratking', rect: R(108, 90, 408, 128), async run() {
        await this.say([
          [null, '坑道深處，傳來喀喀的啃咬聲。'],
          ['jasper', '好……好大一隻老鼠！牠頭上戴著礦燈當皇冠耶！'],
          ['礦坑鼠王', '吱——這裡的金屬，全都是朕的！'],
        ]);
        await this.fight({ bg: 'mine', music: 'battle', enemies: ['rat_king', 'mine_rat', 'mine_rat'] });
        if (this.props.rat) { this.props.rat.destroy(); this.props.rat = null; }
        await this.say([
          ['jasper', '牠的皇冠掉了……原來只是一盞破燈。'],
          ['erin', '牠大概也只是想守住自己的家吧。'],
          [null, '北邊的通道往下延伸。下面……透出紅色的光。'],
        ]);
      } },
    ],
    exits: [{ rect: R(228, 60, 286, 72), to: 'mine2', need() { return this.flags.ratking; }, async blocked() { this.pushBack(0, 10); } }],
    encounters: { every: [900, 1500], bg: 'mine', table() {
      return this.lead.spr.y > 300 * MS
        ? [['coal_slime', 'mine_rat'], ['mine_rat', 'mine_rat'], ['coal_slime', 'coal_slime', 'mine_rat']]
        : [['rust_bat', 'lamp_wisp'], ['rust_bat', 'tin_beetle', 'lamp_wisp'], ['tin_beetle', 'mine_rat', 'coal_slime'], ['lamp_wisp', 'lamp_wisp']];
    } },
    async intro() {
      await this.say([
        [null, '礦坑舊道。礦燈一盞一盞亮著，是葛倫爺爺替他們點的。'],
        ['erin', '金屬囊、乾糧、藥……都帶了。Jasper，你口袋裡鼓鼓的是什麼？'],
        ['jasper', '零件！還有阿嬤給的鏽銅糖，留著肚子餓的時候吃。'],
        ['josh', '那不是糖啦！就是你吃了那個，青蛙才會跳起來，我們才會被發現的！'],
        ['jasper', '……可是牠跳起來很帥啊。'],
        ['jeff', '好了好了。記住：金屬一次只吃一片，燒完要休息。燒過頭，身上會長鏽。'],
        ['erin', '有東西過來了——是吃煤灰長大的小怪。大家站到我身後……不對，站到爸爸身後。'],
        ['jeff', '交給我。'],
      ]);
      await this.fight({ bg: 'mine', music: 'battle', enemies: ['coal_slime', 'mine_rat', 'coal_slime'], tip: true });
      await this.say([
        ['jasper', '贏了！我們好厲害！'],
        ['josh', '大部分是爸爸打的好不好。'],
        ['erin', '每個人都很棒。坑道裡還會有怪物跑出來，大家小心。'],
      ]);
    },
    goal() {
      if (this.flags.ratking) return '目標：走進北邊的通道，往下層去';
      return this.spots[0].talked ? '目標：往坑道深處前進（營火可以休息）' : '目標：沿著坑道往北走';
    },
    auto: [[135, 180], [135, 140], [200, 112], [257, 66]],
  };

  // ---------------------------------------------------------------- the furnace hall
  MAPS.mine2 = {
    bg: 'bg_map_mine2', music: 'mu_prologue', musicVol: 0.3, ambient: 0xff5a20, start: [258, 296, 'north'],
    walk: [R(96, 192, 412, 352), R(200, 176, 320, 194)],
    blocks: [R(160, 286, 206, 318), R(352, 286, 400, 318), R(150, 318, 176, 336)],
    spots: [{ key: 'lamp', x: 128, y: 338, rest: true, talk: (f) => f ? { lines: [
      [null, '一盞還亮著的老礦燈。燈火裡，有一股苔金的香氣。'],
      ['erin', '是礦工們留下的平安燈。……我們在這裡歇一下吧。'],
    ] } : { lines: [['erin', '再歇一下。']] } }],
    props: [{ id: 'guard', tex: 'e_furnace_guardian', x: 258, y: 214, scale: 1.4, hideIf: 'guardian' }],
    zones: [
      { id: 'guardian', rect: R(96, 192, 412, 262), async run() {
        this.lead.dir = 'north';
        await this.say([
          ['josh', '媽……那裡有一個人。'],
          ['erin', '不對……那是被金屬入骨的人。'],
          ['jeff', '……老周？是你嗎？以前在鎮口發糖給孩子們的那個老周？'],
          ['礦坑熔爐守衛', '……糖……孩子……不准……靠近……熔爐……'],
        ]);
        await this.fight({ bg: 'furnace', music: 'boss', enemies: ['furnace_guardian'], half: [
          ['礦坑熔爐守衛', '……快……逃……他們……要來了……'],
          ['jeff', '老周，你還記得我們！撐著點！'],
        ] });
        if (this.props.guard) this.tweens.add({ targets: this.props.guard, alpha: 0, duration: 2500 });
        await this.say([
          [null, '熔爐的光，慢慢暗了下去。'],
          ['老周', '……謝謝……你們……我好久……沒有這麼輕鬆了。'],
          ['老周', '小朋友……我的口袋裡……還有一顆糖……'],
          [null, 'Jasper 接過一顆小小的鏽銅糖。'],
          ['jasper', '……老爺爺，這一顆我會好好留著。我不吃。'],
          ['erin', '……（緊緊抱住 Jasper）'],
          ['jeff', '老周，安息吧。我們會走到無冠港的。替你走過去。'],
          [null, '礦坑的另一頭，透進了第一道晨光。'],
        ]);
        await this.ending();
      } },
    ],
    encounters: { every: [1000, 1600], bg: 'furnace', table() {
      return this.flags.guardian ? [] : [['lamp_wisp', 'rust_bat'], ['tin_beetle', 'lamp_wisp', 'rust_bat'], ['rust_bat', 'rust_bat']];
    } },
    async intro() {
      await this.say([
        [null, '坑道盡頭，是一座早就熄火的古老熔爐。但是熔爐，正在發光。'],
        ['erin', '左邊有一盞還亮著的燈。過去之前，先在那裡歇一下吧。'],
      ]);
    },
    goal() { return '目標：調查發光的熔爐（左邊的礦燈旁可以休息）'; },
    auto: [[258, 300], [258, 240]],
  };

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
    ], after() { this.flags.glenn = 1; } } : { lines: [['葛倫', '快走吧。鎮口的兵，我來想辦法。']] },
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

  window.EMBER.MAPS = MAPS;
  (window.EMBER_SCENES = window.EMBER_SCENES || []).push(Field);
})();
