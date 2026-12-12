/* Choc des Légendes — projectiles, rayons, piliers, invocations.
   Le combat se joue en 2D : x le long de la ligne de combat, y la hauteur. Le décalage latéral zl ne sert
   qu'à la mise en scène en 3D (renforts placés un peu en retrait ou en avant, qui visent la ligne de combat). */
(function (C) {
  'use strict';
  const U = C.U, FX = C.FX;
  const PI = Math.PI;

  function baseHit(h) {
    return Object.assign({ dmg: 40, stun: 18, bstun: 14, kb: [6, 0], level: 'mid', hitstop: 6, spark: 'hit', sfx: 'hit_light', proj: true }, h);
  }

  // -------------------------------------------------------------- Projectile
  class Projectile {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.isProjectile = true;
      this.kind = o.kind || 'ki';
      this.x = o.x; this.y = o.y;
      this.vx = o.vx || 0; this.vy = o.vy || 0;
      this.zl = o.zl || 0; this.vzl = o.vzl || 0;
      // les tirs partis à côté de la ligne de combat (renforts) y reviennent
      this.track = o.track != null ? o.track : 2.1;
      this.r = o.r || 16;
      this.w = o.w || this.r * 1.6; this.h = o.h || this.r * 1.6;
      this.life = o.life || 120; this.age = 0;
      this.grav = o.grav || 0;
      this.hitsLeft = o.hits || 1;
      this.interval = o.interval || 8;
      this.cool = 0;
      this.hit = baseHit(o.hit);
      this.color = o.color || owner.ch.aura || '#6cf';
      this.color2 = o.color2 || '#ffffff';
      this.strength = o.strength != null ? o.strength : this.hitsLeft;
      this.latR = o.latR != null ? o.latR : U.clamp(Math.max(this.r, Math.min(this.w, this.h) * 0.5), 14, 60);
      this.ground = o.ground || false;
      this.homing = o.homing || 0;
      this.boomerang = o.boomerang || null;
      this.explode = o.explode || null;
      this.wave = o.wave || 0;
      this.spin = 0;
      this.scale = o.scale || 1;
      this.dir = U.sign(this.vx) || owner.facing;
      this.reflectable = o.reflectable !== false;
      this.pierce = o.pierce || false;
      this.trail = o.trail != null ? o.trail : true;
      this.onDeath = o.onDeath || null;
      this.baseY = this.y;
      this.dead = false;
      this.unparryable = !!o.unparryable;
      this.text = o.text || null;
    }
    hitbox() { return { x: this.x - this.w / 2, y: this.y - this.h / 2, w: this.w, h: this.h }; }
    update() {
      this.age++;
      if (this.cool > 0) this.cool--;
      if (this.homing) {
        const t = this.battle.opponentOf(this.owner);
        const ty = t.y - t.height() * 0.5;
        this.vy += U.clamp((ty - this.y) * 0.004, -0.4, 0.4) * this.homing;
        this.vy *= 0.96;
      }
      if (this.boomerang) {
        const b = this.boomerang;
        const ow = this.owner;
        if (!b.back && Math.abs(this.x - b.x0) > b.dist) b.back = true;
        if (b.back) {
          const hx = ow.x, hy = ow.y - ow.height() * 0.55;
          const dx = hx - this.x, dy = hy - this.y;
          const d = Math.hypot(dx, dy) || 1;
          this.vx = U.lerp(this.vx, dx / d * b.speed, 0.15);
          this.vy = U.lerp(this.vy, dy / d * b.speed, 0.15);
          this.zl = U.lerp(this.zl, ow.zl, 0.15);
          if (d < 40) { this.dead = true; ow.weaponAway = false; }
        }
      }
      this.vy += this.grav;
      this.x += this.vx; this.y += this.vy;
      this.zl += this.vzl;
      if (this.track && !(this.boomerang && this.boomerang.back)) {
        const tg = this.battle.opponentOf(this.owner);
        if ((tg.x - this.x) * this.vx > 0) this.zl += U.clamp(tg.zl - this.zl, -this.track, this.track);
        this.vzl *= 0.94;
      }
      if (this.wave) this.y = this.baseY + Math.sin(this.age * 0.12) * this.wave + (this.vy ? 0 : 0);
      if (this.ground) this.y = -this.h / 2;
      this.spin += 0.45;
      const st = this.battle.stage;
      if (this.y >= -2 && this.grav > 0) this.die(true);
      if (this.x < st.left - 200 || this.x > st.right + 200) this.die(false);
      if (--this.life <= 0) this.die(true);
      if (this.trail && this.age % 2 === 0) this.emitTrail();
    }
    emitTrail() {
      const k = this.kind;
      if (k === 'fire' || k === 'firestar') FX.ember(this.x - this.vx * 2 + U.rand(-6, 6), this.y + U.rand(-6, 6), U.choice(['#ff6a00', '#ffb000', '#ffe08a']), -this.vx * 0.1, U.rand(-1, 0.5), U.rand(4, 9) * this.scale, 14);
      else if (k === 'ki' || k === 'violet' || k === 'psy' || k === 'light' || k === 'stun' || k === 'curse' || k === 'void' || k === 'star' || k === 'spirit')
        FX.ember(this.x - this.vx * 1.5, this.y + U.rand(-this.r * 0.4, this.r * 0.4), this.color, -this.vx * 0.05, U.rand(-0.5, 0.5), this.r * 0.45 * this.scale, 12);
      else if (k === 'bolt' || k === 'boulet') FX.smoke(this.x - this.vx, this.y, k === 'boulet' ? 7 : 4, '#888', 14, 0, -0.3);
      else if (k === 'foudre') FX.ember(this.x - this.vx * 1.5, this.y + U.rand(-8, 8), this.color, -this.vx * 0.05, U.rand(-1, 1), 5, 10);
      else if (k === 'repulseur') FX.ember(this.x - this.vx * 1.2, this.y + U.rand(-6, 6), this.color, -this.vx * 0.05, U.rand(-0.5, 0.5), 6, 10);
      else if (k === 'missile') { FX.smoke(this.x - this.vx * 1.5, this.y - this.vy * 1.5, 5, '#9a9aa4', 16, 0, -0.2); FX.ember(this.x - this.vx, this.y - this.vy, '#ff9a3c', 0, 0, 5, 6); }
      else if (k === 'tornade') { FX.dust(this.x + U.rand(-30, 30), 0, -this.dir, 1, true); FX.ember(this.x + U.rand(-this.w * 0.4, this.w * 0.4), this.y + U.rand(-this.h * 0.4, this.h * 0.3), '#f2d48a', U.rand(-2, 2), -U.rand(0.5, 2.5), 3, 14); }
      else if (k === 'scarabee') FX.ember(this.x - this.vx * 1.2, this.y + U.rand(-4, 4), '#ffd23f', -this.vx * 0.05, U.rand(-0.4, 0.4), 3.5, 9);
      else if (k === 'chauvesouris') { if (this.age % 6 === 0) FX.ember(this.x - this.vx * 1.5, this.y + U.rand(-6, 6), '#ff3a5a', -this.vx * 0.05, U.rand(-0.5, 0.5), 3, 10); }
      else if (k === 'rocher') { if (this.age % 4 === 0) FX.smoke(this.x - this.vx, this.y - this.vy, 6, '#8a7a66', 14, 0, -0.2); }
      else if (k === 'formule') FX.ember(this.x - this.vx * 2 + U.rand(-14, 14), this.y + U.rand(-10, 10), '#f4f8ff', -this.vx * 0.04, U.rand(0.2, 1), 2.5, 16);
      else if (k === 'snake') { /* rien */ }
      else if (k === 'wave') FX.dust(this.x, 0, this.dir, 1);
    }
    die(explode) {
      if (this.dead) return;
      this.dead = true;
      if (this.boomerang) this.owner.weaponAway = false;
      if (explode && this.explode) {
        const e = this.explode;
        this.battle.addEntity(new Area(this.battle, this.owner, { x: this.x, zl: this.zl, y: Math.min(this.y, -e.r * 0.4), r: e.r, hit: e.hit, color: e.color || '#ff9a3c' }));
        C.Audio.play('explosion');
        this.battle.shake(8);
      } else if (!explode) {
        // sortie d'écran
      } else {
        FX.energyBurst(this.x, this.y, this.color, 8, 5);
      }
      if (this.onDeath) this.onDeath(this);
    }
    onHitTarget(target, result) {
      if (result === 'reflect') return;
      this.hitsLeft--;
      this.cool = this.interval;
      if (this.explode && this.hitsLeft <= 0) { this.die(true); return; }
      if (this.hitsLeft <= 0 && !this.pierce) {
        this.dead = true;
        if (this.boomerang) this.owner.weaponAway = false;
        FX.energyBurst(this.x, this.y, this.color, 10, 7);
      }
    }
    reflect(newOwner) {
      this.owner = newOwner;
      this.vx = -this.vx * 1.15; this.vy = -this.vy * 0.5;
      this.vzl = -this.vzl;
      this.dir = -this.dir;
      if (this.boomerang) { this.boomerang = null; this.life = 80; }
      this.hit = Object.assign({}, this.hit);
      FX.parry(this.x, this.y);
      C.Audio.play('reflect');
    }
    draw(ctx, t) { DRAW[this.kind] ? DRAW[this.kind](ctx, this, t) : DRAW.ki(ctx, this, t); }
  }

  // -------------------------------------------------------------- dessins
  function glow(ctx, x, y, s, c, a) {
    ctx.globalAlpha = a == null ? 1 : a;
    ctx.drawImage(FX.glowSprite(c), x - s / 2, y - s / 2, s, s);
    ctx.globalAlpha = 1;
  }
  // Toile d'araignée : n rayons et quelques anneaux (ellipse de rayons rx, ry)
  function web(ctx, x, y, rx, ry, rot, n, rings) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = i * PI * 2 / n; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * rx, Math.sin(a) * ry); }
    for (let j = 1; j <= rings; j++) {
      const k = j / rings;
      for (let i = 0; i <= n; i++) {
        const a = i * PI * 2 / n, sag = i % 2 ? 0.9 : 1;
        const px = Math.cos(a) * rx * k * sag, py = Math.sin(a) * ry * k * sag;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
  const DRAW = {
    ki(ctx, p, t) {
      const r = p.r * p.scale, pul = 1 + Math.sin(p.age * 0.6) * 0.08;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 5 * pul, p.color, 0.8);
      glow(ctx, p.x, p.y, r * 2.4, p.color, 1);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.75 * pul, 0, PI * 2); ctx.fill();
    },
    violet(ctx, p, t) { DRAW.ki(ctx, p, t); },
    light(ctx, p, t) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 6, p.color, 0.7);
      ctx.strokeStyle = U.rgba('#ffffff', 0.7); ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = p.spin * 0.3 + i * PI / 4, l = r * (1.6 + 0.5 * Math.sin(p.age * 0.5 + i));
        ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r * 0.8, p.y + Math.sin(a) * r * 0.8); ctx.lineTo(p.x + Math.cos(a) * l * 1.4, p.y + Math.sin(a) * l * 1.4); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.8, 0, PI * 2); ctx.fill();
    },
    fire(ctx, p, t) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 4.5, '#ff5a00', 0.8);
      for (let i = 0; i < 4; i++) glow(ctx, p.x + U.rand(-r * 0.4, r * 0.4), p.y + U.rand(-r * 0.4, r * 0.4), r * U.rand(1.5, 2.5), i % 2 ? '#ffb000' : '#ff7a00', 0.9);
      glow(ctx, p.x, p.y, r * 1.4, '#fff2c0', 1);
      ctx.globalCompositeOperation = 'source-over';
    },
    firestar(ctx, p, t) {
      DRAW.fire(ctx, p, t);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin * 0.2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,200,80,0.8)';
      const r = p.r * p.scale * 1.8;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * PI / 5, rr = i % 2 ? r * 0.4 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    },
    shuriken(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
      const r = p.r * 1.1;
      ctx.fillStyle = '#c9ced6'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, PI * 2); ctx.fill();
      ctx.restore();
    },
    kunai(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.fillStyle = '#c9ced6'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(2, -5); ctx.lineTo(2, 5); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#5a1010'; ctx.fillRect(-14, -2.5, 16, 5);
      ctx.strokeStyle = '#c9ced6'; ctx.beginPath(); ctx.arc(-17, 0, 3.5, 0, PI * 2); ctx.stroke();
      ctx.restore();
    },
    bolt(ctx, p) {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, 34, '#ffb347', 0.8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#d9b44a'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 9, 4, 0, 0, PI * 2); ctx.stroke(); ctx.fill();
    },
    laser(ctx, p) {
      const a = Math.atan2(p.vy, p.vx);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = U.rgba(p.color, 0.5); ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    },
    stun(ctx, p) {
      const a = Math.atan2(p.vy, p.vx);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 0, 0, 60, p.color, 0.8);
      ctx.strokeStyle = U.rgba(p.color, 0.8); ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    },
    curse(ctx, p) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 5, p.color, 0.7);
      glow(ctx, p.x, p.y, r * 2.2, '#b8ffcc', 0.9);
      ctx.globalCompositeOperation = 'source-over';
      // crâne stylisé
      ctx.fillStyle = 'rgba(10,40,20,0.85)';
      ctx.beginPath(); ctx.arc(p.x, p.y - 2, r * 0.55, 0, PI * 2); ctx.fill();
      ctx.fillRect(p.x - r * 0.3, p.y, r * 0.6, r * 0.45);
      ctx.fillStyle = '#b8ffcc';
      ctx.beginPath(); ctx.arc(p.x - r * 0.2, p.y - 3, r * 0.13, 0, PI * 2); ctx.arc(p.x + r * 0.2, p.y - 3, r * 0.13, 0, PI * 2); ctx.fill();
    },
    snake(ctx, p) {
      const dir = p.dir;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const pts = [];
      for (let i = 0; i < 9; i++) pts.push([p.x - dir * i * 9, p.y + Math.sin(p.age * 0.5 - i * 0.9) * 6]);
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? '#2f8a3a' : '#0d1f10'; ctx.lineWidth = pass ? 9 : 13;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      }
      ctx.fillStyle = '#2f8a3a'; ctx.strokeStyle = '#0d1f10'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x + dir * 6, p.y - 2, 10, 7, 0, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#ffdd33'; ctx.beginPath(); ctx.arc(p.x + dir * 9, p.y - 5, 2, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = '#c62828'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x + dir * 15, p.y); ctx.lineTo(p.x + dir * 22, p.y + (p.age % 10 < 5 ? -2 : 2)); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, p.x, p.y, 50, '#42ff7a', 0.3); ctx.globalCompositeOperation = 'source-over';
    },
    saber(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin * 1.1);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.strokeStyle = U.rgba(p.color, 0.3); ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(70, 0); ctx.stroke();
      ctx.strokeStyle = U.rgba(p.color, 0.6); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(70, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(70, 0); ctx.stroke();
      ctx.strokeStyle = '#9aa3ad'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-6, 0); ctx.stroke();
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, p.x, p.y, 140, p.color, 0.25); ctx.globalCompositeOperation = 'source-over';
    },
    bubble(ctx, p) {
      const r = p.r * p.scale * (1 + Math.sin(p.age * 0.2) * 0.06);
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, p.x, p.y, r * 3.5, p.color, 0.45); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = U.rgba(p.color, 0.3); ctx.strokeStyle = U.rgba('#ffffff', 0.85); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(p.x - r * 0.35, p.y - r * 0.4, r * 0.25, r * 0.15, -0.6, 0, PI * 2); ctx.fill();
    },
    psy(ctx, p) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 5, p.color, 0.7);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#1a0630'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = U.rgba(p.color, 0.9); ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.x, p.y, r * (0.4 + i * 0.25), p.spin * (i % 2 ? 1 : -1) + i, p.spin * (i % 2 ? 1 : -1) + i + 3.5); ctx.stroke(); }
    },
    void(ctx, p) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 5, '#ff3df2', 0.6);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#05010a'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff3df2'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,61,242,0.5)';
      for (let i = 0; i < 4; i++) { const a = p.spin * 0.6 + i * PI / 2; ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * r * 1.5, p.y + Math.sin(a) * r * 1.5, 3, 0, PI * 2); ctx.stroke(); }
    },
    wave(ctx, p) {
      const dir = p.dir, h = p.h;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = U.rgba(p.color, 0.35 + i * 0.2);
        const s = 1 - i * 0.25;
        ctx.beginPath();
        ctx.moveTo(p.x - dir * 30 * s, 0);
        ctx.quadraticCurveTo(p.x + dir * 4, -h * 1.3 * s - Math.sin(p.age) * 4, p.x + dir * 22 * s, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    },
    crescent(ctx, p) {
      const dir = p.dir, r = p.r * p.scale;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(dir, 1);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 0, 0, r * 3, p.color, 0.5);
      ctx.fillStyle = U.rgba(p.color, 0.75);
      ctx.beginPath(); ctx.arc(-r * 0.4, 0, r, -1.2, 1.2); ctx.arc(-r * 0.75, 0, r * 0.8, 1.1, -1.1, true); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(-r * 0.4, 0, r, -0.9, 0.9); ctx.arc(-r * 0.55, 0, r * 0.88, 0.85, -0.85, true); ctx.closePath(); ctx.fill();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    },
    grenade(ctx, p) {
      ctx.fillStyle = '#2d3a2a'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = p.age % 10 < 5 ? '#ff3030' : '#601010'; ctx.beginPath(); ctx.arc(p.x + 2, p.y - 3, 2.5, 0, PI * 2); ctx.fill();
    },
    detonator(ctx, p) {
      ctx.fillStyle = '#6b7078'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = p.age % 8 < 4 ? '#ff3030' : '#ffdd33'; ctx.fillRect(p.x - 5, p.y - 1.5, 10, 3);
    },
    spirit(ctx, p) {
      const dir = p.dir, s = p.scale;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(dir * s, s);
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 0, 0, 220, p.color, 0.5);
      const flap = Math.sin(p.age * 0.35) * 0.8;
      ctx.fillStyle = U.rgba('#e8f6ff', 0.75);
      ctx.beginPath(); ctx.ellipse(0, 0, 38, 14, 0, 0, PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(34, -8, 11, 0, PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(44, -8); ctx.lineTo(58, -4); ctx.lineTo(44, -2); ctx.fill();
      ctx.fillStyle = U.rgba(p.color, 0.7);
      ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(-20, -70 * flap - 20, -70, -60 * flap - 10); ctx.quadraticCurveTo(-30, -12, 10, -2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-36, 0); ctx.lineTo(-90, -18); ctx.lineTo(-80, 6); ctx.lineTo(-92, 22); ctx.closePath(); ctx.fill();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    },
    star(ctx, p) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 5, p.color, 0.8);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin * 0.3);
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, rr = i % 2 ? r * 0.45 : r * 1.1; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
    },
    // boulet de canon
    boulet(ctx, p) {
      const r = p.r * p.scale;
      ctx.fillStyle = '#1e1e24'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.3, 0, PI * 2); ctx.fill();
    },
    // balle de pistolet ou de mousquet, avec son trait de lumière
    balle(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.strokeStyle = 'rgba(255,233,168,0.6)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#4a4a52'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.restore();
    },
    // trait de foudre
    foudre(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, 0, 0, 80, p.color, 0.8);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const k = p.age % 4 < 2 ? 1 : -1;
      const zig = () => { ctx.beginPath(); ctx.moveTo(-50, -7 * k); ctx.lineTo(-24, 9 * k); ctx.lineTo(-12, -9 * k); ctx.lineTo(10, 8 * k); ctx.lineTo(26, 0); ctx.stroke(); };
      ctx.strokeStyle = U.rgba(p.color, 0.85); ctx.lineWidth = 11; zig();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; zig();
      ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    },
    bomb(ctx, p) {
      ctx.fillStyle = '#26262c'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 7, 13, 0, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#c62828'; ctx.fillRect(p.x - 7, p.y - 14, 14, 4);
    },
    rainbow(ctx, p) {
      const r = p.r * p.scale;
      const cols = ['#ff5a5a', '#ffb347', '#fff275', '#7dff8a', '#6ad7ff', '#b88aff'];
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < cols.length; i++) glow(ctx, p.x, p.y + (i - 2.5) * r * 0.3, r * 3, cols[(i + Math.floor(p.age / 3)) % 6], 0.55);
      glow(ctx, p.x, p.y, r * 2, '#ffffff', 0.9);
      ctx.globalCompositeOperation = 'source-over';
    },
    // disque d'énergie tiré par les gants de Cobalt
    repulseur(ctx, p) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, p.x, p.y, r * 4.6, p.color, 0.8);
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(0.42, 1);
      ctx.strokeStyle = U.rgba(p.color, 0.95); ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.2, 0, PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, PI * 2); ctx.stroke();
      ctx.restore();
      glow(ctx, p.x, p.y, r * 1.5, '#ffffff', 1);
      ctx.globalCompositeOperation = 'source-over';
    },
    // mini-missile à tête chercheuse
    missile(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, -15, 0, 34, '#ff9a3c', 0.9);
      glow(ctx, -12, 0, 14, '#fff2c0', 1);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#dfe4ea'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(5, -4); ctx.lineTo(-9, -4); ctx.lineTo(-9, 4); ctx.lineTo(5, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(-5, -4); ctx.lineTo(-12, -9); ctx.lineTo(-12, 9); ctx.lineTo(-5, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    },
    // boule de toile : rayons et anneaux de fil blanc
    toile(ctx, p) {
      const r = p.r * p.scale;
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, p.x, p.y, r * 3, '#ffffff', 0.3); ctx.globalCompositeOperation = 'source-over';
      web(ctx, p.x, p.y, r, r, p.spin * 0.15, 8, 3);
    },
    // grand filet : une toile entière lancée droit devant
    filet(ctx, p) {
      const s = p.scale;
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, p.x, p.y, p.h * 1.3 * s, '#ffffff', 0.35); ctx.globalCompositeOperation = 'source-over';
      web(ctx, p.x, p.y, p.w * 0.45 * s, p.h * 0.5 * s, Math.sin(p.age * 0.2) * 0.1, 12, 4);
    },
    // formule écrite à la craie, qui file en tournoyant doucement
    formule(ctx, p) {
      const s = Math.round((p.r || 18) * 1.6 * p.scale), str = p.text || 'E=mc²';
      ctx.save(); ctx.translate(p.x, p.y);
      const m = ctx.getTransform();
      if (m.a * m.d - m.b * m.c < 0) ctx.scale(-1, 1); // jamais écrite à l'envers, même vue de l'autre côté
      ctx.rotate(Math.sin(p.age * 0.15) * 0.15);
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, s * 3.6, p.color, 0.6); ctx.globalCompositeOperation = 'source-over';
      ctx.font = 'bold ' + s + 'px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(18,28,40,0.9)';
      ctx.strokeText(str, 0, 0);
      ctx.fillStyle = '#fbfaf2'; ctx.fillText(str, 0, 0);
      ctx.restore();
    },
    // horloge du temps relatif : les aiguilles tournent à toute vitesse
    horloge(ctx, p) {
      const r = p.r * p.scale * Math.min(1, p.age / 5), k = Math.min(1, p.life / 6);
      ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = k;
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, r * 3.2, p.color, 0.7); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(230,246,255,0.25)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); ctx.stroke(); }
      ctx.lineCap = 'round';
      ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-p.age * 0.12) * r * 0.5, Math.sin(-p.age * 0.12) * r * 0.5); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-p.age * 0.6) * r * 0.78, Math.sin(-p.age * 0.6) * r * 0.78); ctx.stroke();
      ctx.restore();
    },
    // scarabée doré de la Momie : carapace fendue, petite tête, pattes qui gigotent
    scarabee(ctx, p) {
      const r = p.r * p.scale;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.atan2(p.vy, p.vx));
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, r * 4, p.color, 0.55); ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#2a1c06'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      const wig = Math.sin(p.age * 0.9) * 0.35;
      ctx.beginPath();
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const x = r * (0.45 - i * 0.45); ctx.moveTo(x, 0); ctx.lineTo(x + r * 0.3 * (i % 2 ? wig : -wig), s * r * 1.05); }
      ctx.stroke();
      ctx.fillStyle = '#1f4fa8'; ctx.beginPath(); ctx.ellipse(r * 0.95, 0, r * 0.38, r * 0.34, 0, 0, PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b21e'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.95, r * 0.72, 0, 0, PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.9, 0); ctx.lineTo(r * 0.55, 0); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(r * 0.15, -r * 0.35, r * 0.35, r * 0.12, 0, 0, PI * 2); ctx.fill();
      ctx.restore();
    },
    // tornade de sable : anneaux qui tournent et s'évasent vers le haut, grains qui volent
    tornade(ctx, p) {
      const s = p.scale, h = p.h * s, w = p.w * s, k = Math.min(1, p.age / 6, p.life / 8);
      ctx.save(); ctx.translate(p.x, p.y + h * 0.5);
      ctx.globalAlpha = k;
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, -h * 0.5, h * 1.1, '#e8c872', 0.35); ctx.globalCompositeOperation = 'source-over';
      const n = 9;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), y = -t * h, rx = w * (0.16 + 0.42 * t), ry = 6 + 10 * t;
        const off = Math.sin(p.age * 0.35 + i * 0.9) * w * 0.12 * (0.4 + t);
        ctx.fillStyle = i % 2 ? 'rgba(214,170,92,0.75)' : 'rgba(242,212,138,0.8)';
        ctx.strokeStyle = 'rgba(110,78,34,0.8)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(off, y, rx, ry, 0, 0, PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 2.5;
        const a0 = p.age * 0.5 + i;
        ctx.beginPath(); ctx.ellipse(off, y, rx * 0.8, ry * 0.7, 0, a0, a0 + 1.6); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(120,90,50,0.9)';
      for (let i = 0; i < 10; i++) {
        const a = p.age * 0.3 + i * 2.4, t = (i * 0.37 + p.age * 0.01) % 1;
        ctx.beginPath(); ctx.arc(Math.cos(a) * w * (0.2 + 0.4 * t), -t * h, 3, 0, PI * 2); ctx.fill();
      }
      ctx.restore();
    },
    // chauve-souris : ailes qui battent, yeux rouges
    chauvesouris(ctx, p) {
      const r = p.r * p.scale, flap = Math.sin(p.age * 0.8);
      ctx.save(); ctx.translate(p.x, p.y);
      if (p.vx < 0) ctx.scale(-1, 1);
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, r * 4, '#c0204a', 0.4); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#2a1238'; ctx.strokeStyle = '#0c0410'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
      for (const s of [1, -1]) {
        const tip = -r * (0.4 + flap * 0.9);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.4, s * r * 0.3 + tip * 0.6, -r * 0.2, s * r * 1.6 + tip);
        ctx.lineTo(-r * 0.55, s * r * 1.15 + tip * 0.6);
        ctx.lineTo(-r * 0.75, s * r * 1.35 + tip * 0.5);
        ctx.lineTo(-r * 0.9, s * r * 0.75 + tip * 0.3);
        ctx.quadraticCurveTo(-r * 0.6, s * r * 0.3, 0, 0);
        ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.55, r * 0.4, 0, 0, PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.5, 0, r * 0.32, 0, PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.45, -r * 0.2); ctx.lineTo(r * 0.5, -r * 0.6); ctx.lineTo(r * 0.62, -r * 0.25); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.45, r * 0.2); ctx.lineTo(r * 0.5, r * 0.6); ctx.lineTo(r * 0.62, r * 0.25); ctx.fill();
      ctx.fillStyle = '#ff3a3a';
      ctx.beginPath(); ctx.arc(r * 0.66, -r * 0.1, r * 0.08, 0, PI * 2); ctx.arc(r * 0.66, r * 0.1, r * 0.08, 0, PI * 2); ctx.fill();
      ctx.restore();
    },
    // gros rocher arraché du sol, fendu et poussiéreux
    rocher(ctx, p) {
      const r = p.r * p.scale;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin * 0.25);
      ctx.fillStyle = '#7a6a58'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-r, -r * 0.3); ctx.lineTo(-r * 0.45, -r * 0.95); ctx.lineTo(r * 0.35, -r); ctx.lineTo(r, -r * 0.35); ctx.lineTo(r * 0.85, r * 0.55); ctx.lineTo(r * 0.1, r); ctx.lineTo(-r * 0.75, r * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9a8a74'; ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.8); ctx.lineTo(r * 0.3, -r * 0.85); ctx.lineTo(r * 0.1, -r * 0.3); ctx.lineTo(-r * 0.5, -r * 0.25); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#3a2e22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.1); ctx.lineTo(r * 0.25, r * 0.2); ctx.lineTo(r * 0.15, r * 0.6); ctx.moveTo(r * 0.25, r * 0.2); ctx.lineTo(r * 0.6, r * 0.1); ctx.stroke();
      ctx.restore();
    },
    rock(ctx, p) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin * 0.2);
      ctx.fillStyle = '#6a5a4a'; ctx.strokeStyle = '#160d1f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-p.r, -p.r * 0.4); ctx.lineTo(-p.r * 0.3, -p.r); ctx.lineTo(p.r * 0.8, -p.r * 0.6); ctx.lineTo(p.r, p.r * 0.4); ctx.lineTo(0, p.r); ctx.lineTo(-p.r * 0.8, p.r * 0.6); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.restore();
    }
  };

  // -------------------------------------------------------------- Rayon
  class Beam {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.isBeam = true;
      this.selfView = true;   // se place lui-même à l'écran (segment entre deux points de l'arène)
      this.latR = (o.width || 50) * 0.5;
      this.joint = o.joint || 'hand1';
      this.dy = o.dy || 0;
      this.maxLen = o.len || 1400;
      this.len = 0;
      this.grow = o.grow || 70;
      this.width = o.width || 50;
      this.life = this.max = o.life || 60;
      this.interval = o.interval || 5;
      this.cool = 0;
      this.hit = baseHit(Object.assign({ stun: 12, bstun: 10, kb: [3, 0], hitstop: 3, sfx: 'hit_light', chip: 0.25 }, o.hit));
      this.finalHit = o.finalHit ? baseHit(o.finalHit) : null;
      this.color = o.color || '#6cf';
      this.color2 = o.color2 || '#ffffff';
      this.style = o.style || 'ki';
      this.strength = 99;
      this.dir = owner.facing;
      this.angle = o.angle || 0; // inclinaison (vers le bas > 0)
      this.dead = false;
      this.age = 0;
      this.unblockable = !!o.unblockable;
      this.origin = [owner.x, owner.y];
      this.updateOrigin();
    }
    updateOrigin() {
      const o = this.owner;
      if (this.fixed) return;
      const p = C.Moves.spawnPoint(o, this.joint);
      this.origin = [p[0] + this.dir * 8, p[1] + this.dy];
    }
    hitbox() {
      const w = this.width * (this.life < 10 ? this.life / 10 : 1);
      const x0 = this.origin[0], y0 = this.origin[1];
      const ex = x0 + Math.cos(this.angle) * this.len * this.dir, ey = y0 + Math.sin(this.angle) * this.len;
      return { x: Math.min(x0, ex), y: Math.min(y0, ey) - w / 2, w: Math.abs(ex - x0), h: Math.abs(ey - y0) + w };
    }
    update() {
      this.age++;
      if (this.cool > 0) this.cool--;
      if (this.owner.state !== 'move' && this.owner.state !== 'locked') { this.life = Math.min(this.life, 6); }
      this.updateOrigin();
      this.len = Math.min(this.maxLen, this.len + this.grow);
      const st = this.battle.stage;
      const limit = this.dir > 0 ? st.right + 100 - this.origin[0] : this.origin[0] - (st.left - 100);
      this.len = Math.min(this.len, limit / Math.max(0.3, Math.cos(this.angle)));
      if (--this.life <= 0) this.dead = true;
      if (this.age % 2 === 0) {
        const x = this.origin[0] + this.dir * U.rand(0, this.len), y = this.origin[1] + Math.sin(this.angle) * (x - this.origin[0]) * this.dir + U.rand(-this.width / 2, this.width / 2);
        FX.ember(x, y, this.color, this.dir * U.rand(2, 6), U.rand(-2, 2), U.rand(4, 9), 14);
      }
    }
    onHitTarget(target) {
      this.cool = this.interval;
      if (this.finalHit && this.life <= this.interval + 2) this.useFinal = true;
    }
    // Le rayon part dans la direction visée par son lanceur : distance latérale à la cible
    lateral(t) { return Math.abs(Math.abs(t.x - this.origin[0]) * Math.sin(this.owner.aimErr())); }
    currentHit() { return (this.finalHit && this.life <= this.interval * 2) ? this.finalHit : this.hit; }
    draw(ctx, t, V) {
      const k = this.life < 10 ? this.life / 10 : Math.min(1, this.age / 6);
      const w = this.width * k * (1 + Math.sin(this.age * 0.9) * 0.08);
      const x0 = this.origin[0], y0 = this.origin[1];
      const L = Math.max(1, this.len);
      ctx.save();
      if (V) {
        const o = this.owner, e = o.aimErr(), ca = Math.cos(this.angle) * L * this.dir;
        if (!V.seg(ctx, x0, y0, o.zl, x0 + ca * Math.cos(e), y0 + Math.sin(this.angle) * L, o.zl + ca * Math.sin(e), L)) { ctx.restore(); return; }
      } else { ctx.translate(x0, y0); ctx.rotate(this.dir > 0 ? this.angle : PI - this.angle); }
      ctx.globalCompositeOperation = 'lighter';
      if (this.style === 'lightning') {
        for (let i = 0; i < 3; i++) {
          FX.drawBolt(ctx, { x: 0, y: (i - 1) * w * 0.25, x2: L, y2: (i - 1) * w * 0.3 + U.rand(-w * 0.3, w * 0.3), seed: i * 99 + this.age, color: this.color, width: 2.5 + (i === 1 ? 1.5 : 0) }, k);
        }
        glow(ctx, 0, 0, w * 3, this.color, 0.8);
      } else if (this.style === 'fire') {
        for (let i = 0; i < 12; i++) {
          const t = (i / 12 + (this.age * 0.04) % (1 / 12)) * L;
          const s = w * (0.5 + t / L * 1.1);
          glow(ctx, t, Math.sin(this.age * 0.7 + i) * w * 0.15, s * 2.2, i % 3 === 0 ? '#ffb000' : '#ff5a00', 0.75);
        }
        glow(ctx, 0, 0, w * 2, '#fff2c0', 0.9);
      } else {
        const cols = this.style === 'rainbow' ? ['#ff5a5a', '#ffb347', '#fff275', '#7dff8a', '#6ad7ff', '#b88aff'] : null;
        const g = ctx.createLinearGradient(0, -w, 0, w);
        const c1 = cols ? cols[Math.floor(this.age / 3) % 6] : this.color;
        g.addColorStop(0, U.rgba(c1, 0)); g.addColorStop(0.3, U.rgba(c1, 0.6)); g.addColorStop(0.5, U.rgba(this.color2, 1)); g.addColorStop(0.7, U.rgba(c1, 0.6)); g.addColorStop(1, U.rgba(c1, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(0, -w * 0.5); ctx.lineTo(L, -w * 0.75); ctx.arc(L, 0, w * 0.75, -PI / 2, PI / 2); ctx.lineTo(0, w * 0.5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(0, -w * 0.16, L, w * 0.32);
        glow(ctx, 0, 0, w * 3.2, c1, 0.9);
        glow(ctx, L, 0, w * 3, c1, 0.8);
      }
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // -------------------------------------------------------------- Pilier (frappe verticale à une position)
  class Pillar {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.x = o.x; this.width = o.width || 90;
      this.zl = o.zl || 0; this.latR = this.width * 0.5;
      this.delay = o.delay || 20; this.life = this.max = o.life || 30;
      this.interval = o.interval || 6; this.cool = 0;
      this.hit = baseHit(Object.assign({ stun: 14, kb: [2, -4], launch: true, hitstop: 4 }, o.hit));
      this.color = o.color || '#ffffff';
      this.style = o.style || 'light';
      this.top = o.top || -1400;
      this.age = 0; this.dead = false;
      this.strength = 99;
      this.sfx = o.sfx || 'explosion';
      this.unblockable = !!o.unblockable;
    }
    hitbox() { return this.delay > 0 ? null : { x: this.x - this.width / 2, y: this.top, w: this.width, h: -this.top }; }
    update() {
      this.age++;
      if (this.cool > 0) this.cool--;
      if (this.delay > 0) {
        this.delay--;
        if (this.delay === 0) { C.Audio.play(this.sfx); this.battle.shake(10); FX.dust(this.x, 0, 1, 8, true); FX.dust(this.x, 0, -1, 8, true); }
        return;
      }
      if (--this.life <= 0) this.dead = true;
      if (this.age % 2 === 0) FX.ember(this.x + U.rand(-this.width / 2, this.width / 2), U.rand(-500, 0), this.color, 0, -U.rand(3, 8), U.rand(5, 10), 16);
    }
    onHitTarget() { this.cool = this.interval; }
    draw(ctx) {
      ctx.globalCompositeOperation = 'lighter';
      if (this.delay > 0) {
        const a = 0.3 + 0.3 * Math.sin(this.age * 0.6);
        ctx.fillStyle = U.rgba(this.color, a * 0.4);
        ctx.fillRect(this.x - this.width / 2, this.top, this.width, -this.top);
        glow(ctx, this.x, -4, this.width * 2, this.color, a);
      } else {
        const k = Math.min(1, this.life / 8);
        const w = this.width * (0.8 + Math.sin(this.age * 0.8) * 0.1) * k;
        if (this.style === 'lightning') {
          for (let i = 0; i < 3; i++) FX.drawBolt(ctx, { x: this.x + U.rand(-10, 10), y: this.top, x2: this.x + U.rand(-w * 0.3, w * 0.3), y2: 0, seed: this.age * 3 + i, color: this.color, width: 4 }, k);
        } else if (this.style === 'sand') {
          // geyser de sable : une colonne opaque qui jaillit du sol, plus large en haut, avec des grains
          ctx.globalCompositeOperation = 'source-over';
          const hgt = Math.min(1, this.age / 4) * 520;
          for (let i = 0; i < 7; i++) {
            const t = i / 6, y = -t * hgt, wob = Math.sin(this.age * 0.7 + i) * w * 0.08;
            ctx.fillStyle = i % 2 ? U.rgba(this.color, 0.85 * k) : U.rgba(U.shade(this.color, -0.18), 0.85 * k);
            ctx.beginPath(); ctx.ellipse(this.x + wob, y, w * (0.45 + t * 0.35), 26 + t * 18, 0, 0, PI * 2); ctx.fill();
          }
          ctx.fillStyle = 'rgba(110,80,40,' + (0.8 * k) + ')';
          for (let i = 0; i < 12; i++) { const a = this.age * 0.4 + i * 1.7; ctx.beginPath(); ctx.arc(this.x + Math.cos(a) * w * 0.6, -((i * 47 + this.age * 9) % hgt), 3.5, 0, PI * 2); ctx.fill(); }
          ctx.globalCompositeOperation = 'lighter';
        } else {
          const g = ctx.createLinearGradient(this.x - w, 0, this.x + w, 0);
          g.addColorStop(0, U.rgba(this.color, 0)); g.addColorStop(0.35, U.rgba(this.color, 0.7)); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(0.65, U.rgba(this.color, 0.7)); g.addColorStop(1, U.rgba(this.color, 0));
          ctx.fillStyle = g;
          ctx.fillRect(this.x - w, this.top, w * 2, -this.top);
        }
        glow(ctx, this.x, -10, this.width * 3.5 * k, this.color, 0.9);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // -------------------------------------------------------------- Zone (explosion, onde de choc)
  class Area {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.x = o.x; this.y = o.y; this.r = o.r || 60;
      this.zl = o.zl || 0; this.latR = this.r;
      this.life = o.life || 6; this.hits = o.hits || 1; this.interval = o.interval || 6; this.cool = 0;
      this.hit = baseHit(Object.assign({ dmg: 60, kb: [8, -8], launch: true, hitstop: 8, sfx: 'hit_heavy' }, o.hit));
      this.dead = false; this.strength = 0;
      this.visual = o.visual !== false;
      this.dir = U.sign(battle.opponentOf(owner).x - this.x) || owner.facing;
      if (this.visual) FX.explosion(this.x, this.y, this.r, o.color || '#ff9a3c', o.smoke);
    }
    hitbox() { return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2 }; }
    update() { if (this.cool > 0) this.cool--; if (--this.life <= 0) this.dead = true; }
    onHitTarget() { this.hits--; this.cool = this.interval; if (this.hits <= 0) this.dead = true; }
    draw() { }
  }

  // -------------------------------------------------------------- Cocon de toile (adversaire pris au piège)
  class Cocoon {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.target = o.target; this.life = this.max = o.life || 50;
      this.x = this.target.x; this.y = this.target.y; this.zl = this.target.zl || 0;
      this.dead = false; this.age = 0;
      this.isCocoon = true;
      this.pull = o.pull || 0; // traction vers le lanceur (pixels par image), 0 : aucune
      this.style = o.style || 'web'; // 'web' : toile d'araignée ; 'bandage' : bandelettes de momie
    }
    hitbox() { return null; }
    update() {
      const t = this.target, a = this.owner;
      this.age++;
      // Filet Géant : la proie emballée est ramenée au bout du fil jusque devant le lanceur
      if (this.pull && this.age <= 30 && t.state === 'hitstun') {
        const dx = a.x - t.x, gap = 115;
        if (Math.abs(dx) > gap) {
          t.x += Math.sign(dx) * Math.min(this.pull, Math.abs(dx) - gap); t.vx = 0;
          if (this.age % 2 === 0) {
            const h = a.jointWorld('hand1');
            if (this.style === 'bandage') FX.strap(h[0], h[1], t.x, t.y - t.height() * 0.5, 3, t.zl || 0);
            else FX.webLine(h[0], h[1], t.x, t.y - t.height() * 0.5, 3, t.zl || 0);
          }
        }
      }
      this.x = t.x; this.y = t.y; this.zl = t.zl || 0;
      // le cocon se défait dès que la cible se libère
      if (--this.life <= 0 || (t.state !== 'hitstun' && t.state !== 'stun' && t.state !== 'airhit' && t.state !== 'locked')) this.dead = true;
    }
    draw(ctx) {
      const h = this.target.height(), k = Math.min(1, this.age / 4, this.life / 6);
      ctx.globalAlpha = k;
      if (this.style === 'bandage') {
        // bandelettes enroulées en spirale autour de la cible
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const y = this.y - h * (0.12 + i * 0.15), tilt = i % 2 ? 0.28 : -0.28;
          for (const [col, wd] of [['#3a2e1c', 11], ['#efe4c8', 7.5]]) {
            ctx.strokeStyle = col; ctx.lineWidth = wd;
            ctx.beginPath(); ctx.ellipse(this.x, y, h * 0.2, 8, tilt, 0, PI * 2); ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
        return;
      }
      web(ctx, this.x, this.y - h * 0.5, h * 0.33, h * 0.55, 0.2, 10, 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const y = this.y - h * (0.18 + i * 0.16);
        ctx.beginPath(); ctx.ellipse(this.x, y, h * 0.2, 7, (i % 2 ? 0.3 : -0.3), 0, PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  // -------------------------------------------------------------- Invocation (soldats en renfort)
  class Summon {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.x = o.x; this.y = 0; this.zl = o.zl || 0; this.facing = owner.facing;
      this.life = o.life || 150; this.age = 0; this.dead = false;
      this.every = o.every || 22;
      this.look = C.Roster.look(o.char || 'tk7', o.costume || 0);
      this.fire = o.fire;
      this.isSummon = true;
      FX.smoke(this.x, -60, 40, '#ddd', 30);
    }
    hitbox() { return null; }
    update() {
      this.age++;
      const t = this.battle.opponentOf(this.owner);
      this.facing = t.x > this.x ? 1 : -1;
      if (this.age > 18 && this.age % this.every === 0 && this.life > 20) this.fire(this);
      if (--this.life <= 0) { this.dead = true; FX.smoke(this.x, -60, 40, '#ddd', 30); }
    }
    // (dessiné en 3D par le moteur de rendu)
  }

  // -------------------------------------------------------------- Vaisseau (frappe aérienne)
  class Ship {
    constructor(battle, owner, o) {
      this.battle = battle; this.owner = owner;
      this.dir = o.dir; this.x = o.x; this.y = o.y; this.vx = o.dir * 16;
      this.zl = 0; this.vzl = 0; this.isShip = true; this.latR = 0;
      this.dropEvery = o.dropEvery || 9; this.age = 0; this.dead = false;
      this.drop = o.drop;
      C.Audio.play('beam');
    }
    hitbox() { return null; }
    update() {
      this.age++;
      this.x += this.vx;
      if (this.age % this.dropEvery === 0) this.drop(this);
      const st = this.battle.stage;
      if (this.x < st.left - 400 || this.x > st.right + 400) this.dead = true;
    }
    draw(ctx) {
      ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.dir, 1);
      ctx.fillStyle = '#3a3d44'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-50, -34); ctx.lineTo(-38, 0); ctx.lineTo(-50, 34); ctx.lineTo(-44, 34); ctx.lineTo(-30, 0); ctx.lineTo(-44, -34); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(50, -34); ctx.lineTo(38, 0); ctx.lineTo(50, 34); ctx.lineTo(44, 34); ctx.lineTo(30, 0); ctx.lineTo(44, -34); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#5c6068'; ctx.fillRect(-36, -3, 72, 6);
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, PI * 2); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, PI * 2); ctx.fill();
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.x - this.dir * 50, this.y, 50, '#ff4040', 0.6); ctx.globalCompositeOperation = 'source-over';
    }
  }

  C.Proj = { Projectile, Beam, Pillar, Area, Summon, Ship, Cocoon, baseHit, DRAW };
})(window.CDL = window.CDL || {});
