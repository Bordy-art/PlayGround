// Willowmere — hand-pixelled farmer & villager characters (4 directions × 4 walk frames) + Player controller.
import { mkCanvas, outlineCanvas, R, P, clamp, lerp } from './util.js';

export const PLAYER_PAL = {
  hat: '#eccb74', hatHi: '#f9e39c', hatShade: '#c39a4a', hatBand: '#b64a3f',
  hair: '#7a4424', hairHi: '#9c5d31',
  skin: '#f2c496', skinShade: '#d39d72', blush: '#e89c86',
  shirt: '#f3e6c8', shirtShade: '#d6c199',
  overall: '#3f6f92', overallHi: '#5b8fb3', overallDark: '#2c506e',
  boots: '#5a3a27', bootsDark: '#3a2419', button: '#f1c95a'
};

function drawLegsDown(ctx, step, p) {
  if (step === 1) {
    // left leg stepping forward
    R(ctx, 6, 21, 2, 2, p.overallDark); R(ctx, 6, 23, 3, 1, p.bootsDark); R(ctx, 5, 24, 4, 2, p.boots); P(ctx, 5, 24, p.bootsDark);
    R(ctx, 11, 21, 2, 3, p.overallDark); R(ctx, 11, 24, 4, 2, p.boots); R(ctx, 11, 25, 4, 1, p.bootsDark);
  } else if (step === 2) {
    R(ctx, 7, 21, 2, 3, p.overallDark); R(ctx, 6, 24, 4, 2, p.boots); R(ctx, 6, 25, 4, 1, p.bootsDark);
    R(ctx, 11, 21, 2, 2, p.overallDark); R(ctx, 12, 23, 3, 1, p.bootsDark); R(ctx, 11, 24, 4, 2, p.boots); P(ctx, 14, 24, p.bootsDark);
  } else {
    R(ctx, 7, 21, 2, 3, p.overallDark); R(ctx, 11, 21, 2, 3, p.overallDark);
    R(ctx, 6, 24, 4, 2, p.boots); R(ctx, 10, 24, 4, 2, p.boots);
    R(ctx, 6, 25, 4, 1, p.bootsDark); R(ctx, 10, 25, 4, 1, p.bootsDark);
    P(ctx, 6, 24, '#7a5138'); P(ctx, 10, 24, '#7a5138');
  }
}

function drawLegsSide(ctx, step, p, flip = false) {
  if (step === 1) {
    R(ctx, 6, 21, 2, 3, p.overallDark); R(ctx, 4, 24, 5, 2, p.boots); R(ctx, 4, 25, 5, 1, p.bootsDark); P(ctx, 4, 24, '#7a5138');
    R(ctx, 10, 21, 2, 3, p.overall); R(ctx, 10, 24, 4, 2, p.boots); R(ctx, 10, 25, 4, 1, p.bootsDark);
  } else if (step === 2) {
    R(ctx, 7, 21, 2, 3, p.overall); R(ctx, 6, 24, 4, 2, p.boots); R(ctx, 6, 25, 4, 1, p.bootsDark);
    R(ctx, 10, 21, 2, 2, p.overallDark); R(ctx, 10, 23, 3, 1, p.bootsDark); R(ctx, 10, 24, 4, 2, p.boots);
  } else {
    R(ctx, 8, 21, 2, 3, p.overall); R(ctx, 10, 21, 2, 3, p.overallDark);
    R(ctx, 7, 24, 4, 2, p.boots); R(ctx, 9, 24, 4, 2, p.boots);
    R(ctx, 7, 25, 4, 1, p.bootsDark); R(ctx, 9, 25, 4, 1, p.bootsDark);
    P(ctx, 7, 24, '#7a5138');
  }
}

function drawArm(ctx, x, y, swing, p) {
  // arm hanging down, 2px wide
  R(ctx, x + swing, y, 2, 4, p.shirt);
  R(ctx, x + swing, y + 3, 1, 4, p.shirtShade);
  R(ctx, x + swing, y + 4, 2, 2, p.skin);
  P(ctx, x + swing + (swing >= 0 ? 1 : 0), y + 5, p.skinShade);
}

function drawCharRaw(ctx, dir, step, p, noHat) {
  const armSwing = step === 1 ? -1 : step === 2 ? 1 : 0;

  if (dir === 'down' || dir === 'up') {
    drawLegsDown(ctx, step, p);
    // torso
    R(ctx, 6, 16, 8, 5, p.shirt);
    R(ctx, 12, 16, 2, 5, p.shirtShade);
    R(ctx, 7, 17, 6, 4, p.overall);
    R(ctx, 7, 17, 6, 1, p.overallHi);
    R(ctx, 6, 16, 1, 2, p.overall); R(ctx, 13, 16, 1, 2, p.overall);
    if (dir === 'down') {
      R(ctx, 9, 18, 2, 2, p.overallDark);
      P(ctx, 7, 17, p.button); P(ctx, 12, 17, p.button);
    } else {
      // crossed back straps + pocket
      R(ctx, 8, 16, 1, 4, p.overallDark); R(ctx, 11, 16, 1, 4, p.overallDark);
      R(ctx, 8, 18, 4, 1, p.overallDark);
    }
    // arms
    drawArm(ctx, 4, 16, armSwing, p);
    drawArm(ctx, 14, 16, -armSwing, p);
    // head
    R(ctx, 6, 9, 8, 6, p.skin);
    R(ctx, 5, 9, 1, 4, p.hair); R(ctx, 14, 9, 1, 4, p.hair);
    R(ctx, 6, 8, 8, 1, p.hair);
    R(ctx, 13, 9, 1, 5, p.skinShade);
    if (dir === 'down') {
      R(ctx, 8, 11, 1, 2, '#2b1d22'); R(ctx, 11, 11, 1, 2, '#2b1d22');
      P(ctx, 8, 11, '#5b3c33'); P(ctx, 11, 11, '#5b3c33');
      P(ctx, 6, 13, p.blush); P(ctx, 13, 13, p.blush);
      R(ctx, 9, 14, 2, 1, '#a8614e'); P(ctx, 10, 13, '#c07a62');
    } else {
      // back of head hair
      R(ctx, 6, 9, 8, 4, p.hair);
      R(ctx, 7, 13, 6, 1, p.hair);
      P(ctx, 8, 10, p.hairHi); P(ctx, 9, 10, p.hairHi); P(ctx, 10, 11, p.hairHi);
      R(ctx, 5, 12, 1, 2, p.hair); R(ctx, 14, 12, 1, 2, p.hair);
    }
  } else {
    // side view (facing left)
    drawLegsSide(ctx, step, p);
    // torso
    R(ctx, 6, 16, 7, 5, p.shirt);
    R(ctx, 11, 16, 2, 5, p.shirtShade);
    R(ctx, 7, 17, 6, 4, p.overall);
    R(ctx, 7, 17, 6, 1, p.overallHi);
    R(ctx, 7, 20, 6, 1, p.overallDark);
    R(ctx, 8, 16, 1, 2, p.overall);
    P(ctx, 8, 17, p.button);
    // near arm swings with step
    R(ctx, 8 + armSwing, 16, 2, 4, p.shirt);
    R(ctx, 8 + armSwing, 19, 2, 1, p.shirtShade);
    R(ctx, 8 + armSwing, 20, 2, 2, p.skin);
    P(ctx, 8 + armSwing, 21, p.skinShade);
    // head
    R(ctx, 5, 9, 8, 6, p.skin);
    R(ctx, 12, 9, 2, 5, p.hair); R(ctx, 11, 8, 3, 1, p.hair); R(ctx, 9, 8, 3, 1, p.hair);
    R(ctx, 6, 8, 4, 1, p.hair);
    P(ctx, 10, 10, p.hairHi); P(ctx, 11, 11, p.hairHi);
    R(ctx, 7, 11, 1, 2, '#2b1d22'); P(ctx, 7, 11, '#5b3c33');
    P(ctx, 5, 13, p.blush); P(ctx, 5, 14, '#a8614e');
    P(ctx, 4, 12, p.skin); // button nose
    P(ctx, 6, 14, p.skinShade);
    R(ctx, 11, 9, 1, 4, p.skinShade);
  }

  // ------------------------------------------------------------- hat / hair top
  if (!noHat) {
    if (dir === 'left') {
      R(ctx, 2, 7, 14, 2, p.hat); R(ctx, 2, 7, 12, 1, p.hatHi); R(ctx, 2, 8, 14, 1, p.hatShade);
      P(ctx, 1, 8, p.hatShade); P(ctx, 15, 8, p.hatShade);
      R(ctx, 6, 3, 8, 4, p.hat); R(ctx, 6, 3, 8, 1, p.hatHi); R(ctx, 6, 3, 1, 3, p.hatHi);
      R(ctx, 11, 4, 3, 3, p.hatShade); R(ctx, 6, 6, 8, 1, p.hatBand);
    } else {
      R(ctx, 3, 7, 14, 2, p.hat); R(ctx, 3, 7, 14, 1, p.hatHi); R(ctx, 3, 8, 14, 1, p.hatShade);
      P(ctx, 2, 8, p.hatShade); P(ctx, 17, 8, p.hatShade);
      R(ctx, 6, 3, 8, 4, p.hat); R(ctx, 6, 3, 8, 1, p.hatHi); R(ctx, 6, 3, 1, 3, p.hatHi);
      R(ctx, 11, 4, 3, 3, p.hatShade); R(ctx, 6, 6, 8, 1, p.hatBand);
      P(ctx, 7, 6, p.hatHi); P(ctx, 8, 6, p.hatHi);
    }
  } else {
    // uncovered hair (villagers)
    if (dir === 'left') {
      R(ctx, 5, 5, 8, 3, p.hair); R(ctx, 4, 6, 10, 3, p.hair); R(ctx, 5, 4, 6, 1, p.hair);
      P(ctx, 7, 5, p.hairHi); P(ctx, 8, 5, p.hairHi); P(ctx, 6, 6, p.hairHi);
      R(ctx, 11, 8, 3, 4, p.hair); P(ctx, 12, 8, p.hairHi);
    } else {
      R(ctx, 5, 5, 10, 3, p.hair); R(ctx, 4, 6, 12, 2, p.hair); R(ctx, 6, 4, 8, 1, p.hair);
      P(ctx, 8, 5, p.hairHi); P(ctx, 9, 5, p.hairHi); P(ctx, 10, 4, p.hairHi); P(ctx, 7, 6, p.hairHi);
      R(ctx, 5, 8, 1, 2, p.hair); R(ctx, 14, 8, 1, 2, p.hair);
    }
  }
}

function flipCanvas(src) {
  const { c, x } = mkCanvas(src.width, src.height);
  x.translate(src.width, 0);
  x.scale(-1, 1);
  x.drawImage(src, 0, 0);
  return c;
}

export function makeCharacterSheets(pal = PLAYER_PAL, opt = {}) {
  const p = { ...PLAYER_PAL, ...pal };
  const noHat = !!opt.noHat;
  const dirs = {};
  // step order in sheet: 0 neutral, 1 left step, 2 right step
  for (const dir of ['down', 'up', 'left']) {
    dirs[dir] = [];
    for (let step = 0; step < 3; step++) {
      const { c, x } = mkCanvas(20, 28);
      drawCharRaw(x, dir, step, p, noHat);
      outlineCanvas(c, '#251a1d', 110);
      dirs[dir].push(c);
    }
  }
  dirs.right = dirs.left.map(flipCanvas);
  // walking frame index → step canvas index
  return { dirs, frames: [0, 1, 0, 2], w: 20, h: 28, ox: 10, oy: 26 };
}

export const VILLAGER_SHEETS = {
  mabel: { noHat: false, pal: { hat: '#f4d7c4', hatHi: '#fff0e0', hatShade: '#d3ad98', hatBand: '#d8526a', hair: '#8a4a2a', hairHi: '#b06a3e', shirt: '#fff1e0', shirtShade: '#e6cdb8', overall: '#d8637d', overallHi: '#f18ba0', overallDark: '#a8455e', boots: '#6d4630' } },
  tomas: { noHat: true, pal: { hair: '#b9b4a8', hairHi: '#e2ded2', shirt: '#e7d9b8', shirtShade: '#c7b794', overall: '#5c6b7d', overallHi: '#7a8b9d', overallDark: '#404c5c', boots: '#4c3527', hat: '#c9b27a', hatHi: '#e2cc96', hatShade: '#a38c58' } },
  elowen: { noHat: true, pal: { hair: '#3f3558', hairHi: '#62558a', shirt: '#dcebd2', shirtShade: '#b9cdb0', overall: '#6d5a99', overallHi: '#8f7bc0', overallDark: '#4d3f74', boots: '#4c3a30', skin: '#f6d1ab' } },
  bram: { noHat: true, pal: { hair: '#5a3a26', hairHi: '#84583a', shirt: '#e9b98e', shirtShade: '#c8986c', overall: '#7a5236', overallHi: '#9c6f4a', overallDark: '#5a3b27', boots: '#3f2a1e', skin: '#e6b283' } },
  pippin: { noHat: true, pal: { hair: '#c98a3c', hairHi: '#edb35e', shirt: '#f4e6b8', shirtShade: '#d6c596', overall: '#4e8f8c', overallHi: '#6fb3ad', overallDark: '#356b69', boots: '#6b4a34', skin: '#f6cfa8' } }
};

// ============================================================================ Player
export class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.dir = 'up';
    this.moving = false;
    this.walkPhase = 0;
    this.action = null;      // {type, t, dur, hitAt, cb, hit}
    this.fishing = null;     // {phase, t, biteAt, biteTimer, x, y}
    this.speed = 96;
  }
  reset(x, y, dir = 'up') {
    this.x = x; this.y = y; this.dir = dir;
    this.action = null; this.fishing = null; this.moving = false; this.walkPhase = 0;
  }
  get busy() { return !!(this.action || (this.fishing && this.fishing.phase !== 'idle')); }
  startAction(type, dur, hitAt, cb) {
    this.action = { type, t: 0, dur, hitAt, cb, hit: false };
  }
  cancelFishing() { this.fishing = null; }

  update(dt, input, game) {
    if (this.action) {
      const a = this.action;
      a.t += dt;
      if (!a.hit && a.t >= a.hitAt) {
        a.hit = true;
        if (a.cb) a.cb();
      }
      if (a.t >= a.dur) this.action = null;
      this.moving = false;
      return;
    }
    if (this.fishing) {
      if (this.fishing.phase === 'cast') {
        this.fishing.t += dt;
        if (this.fishing.t >= 0.42) { this.fishing.phase = 'wait'; this.fishing.t = 0; this.fishing.biteAt = 1.1 + Math.random() * 2.6; game.audio.play('cast'); game.world.splash(this.fishing.x, this.fishing.y, 5); }
        return;
      }
      if (this.fishing.phase === 'wait' || this.fishing.phase === 'bite') {
        // moving cancels the cast
        if (input.left || input.right || input.up || input.down) { game.cancelFishing('Reeled in.'); return; }
        this.fishing.t += dt;
        if (this.fishing.phase === 'wait' && this.fishing.t >= this.fishing.biteAt) {
          this.fishing.phase = 'bite'; this.fishing.t = 0; this.fishing.biteTimer = 1.25;
          game.audio.play('bite');
        } else if (this.fishing.phase === 'bite' && this.fishing.t >= this.fishing.biteTimer) {
          game.cancelFishing('It got away...');
        }
        return;
      }
    }
    let dx = 0, dy = 0;
    if (input.left) dx -= 1;
    if (input.right) dx += 1;
    if (input.up) dy -= 1;
    if (input.down) dy += 1;
    if (dx === 0 && dy === 0) {
      this.moving = false;
      this.walkPhase = 0;
      return;
    }
    if (dy !== 0) this.dir = dy < 0 ? 'up' : 'down';
    if (dx !== 0) this.dir = dx < 0 ? 'left' : 'right';
    const len = Math.hypot(dx, dy);
    const sp = this.speed * (game.state.energy <= 0 ? 0.62 : 1);
    const vx = (dx / len) * sp * dt, vy = (dy / len) * sp * dt;
    let moved = false;
    if (vx !== 0) {
      const nx = this.x + vx;
      if (game.world.canWalk(nx, this.y)) { this.x = nx; moved = true; }
      else if (vy === 0) {
        // gently slide around small blockers to keep movement fluid
        for (const off of [-3, 3, 6, -6]) {
          if (game.world.canWalk(nx, this.y + off)) { this.y += Math.sign(off) * Math.min(Math.abs(off), 2.2); moved = true; break; }
        }
      }
    }
    if (vy !== 0) {
      const ny = this.y + vy;
      if (game.world.canWalk(this.x, ny)) { this.y = ny; moved = true; }
      else if (vx === 0) {
        for (const off of [-3, 3, 6, -6]) {
          if (game.world.canWalk(this.x + off, ny)) { this.x += Math.sign(off) * Math.min(Math.abs(off), 2.2); moved = true; break; }
        }
      }
    }
    this.moving = moved;
    if (moved) this.walkPhase += dt * 9.6;
  }

  frameIndex() {
    if (!this.moving) return 0;
    return [1, 0, 2, 0][Math.floor(this.walkPhase) % 4];
  }
  get bob() {
    return this.moving && [1, 2].includes([1, 0, 2, 0][Math.floor(this.walkPhase) % 4]) ? 0 : 0;
  }

  dirVec() {
    return this.dir === 'down' ? [0, 1] : this.dir === 'up' ? [0, -1] : this.dir === 'left' ? [-1, 0] : [1, 0];
  }
  facingTile() {
    const [dx, dy] = this.dirVec();
    const px = this.x + dx * 24, py = this.y - 2 + dy * 22;
    return [Math.floor(px / 16), Math.floor(py / 16), px, py];
  }
  handPos() {
    const [dx, dy] = this.dirVec();
    return [this.x + dx * 7, this.y - 13 + (dy > 0 ? 2 : 0)];
  }

  draw(ctx, cam, time, game) {
    const sx = Math.round(this.x - cam.x), sy = Math.round(this.y - cam.y);
    // soft ground shadow
    ctx.fillStyle = 'rgba(18,26,28,0.28)';
    ctx.fillRect(sx - 6, sy - 2, 12, 4); ctx.fillRect(sx - 4, sy - 4, 8, 1); ctx.fillRect(sx - 4, sy + 2, 8, 1);

    const sheet = game.sheets.player;
    const stepIdx = sheet.frames[this.frameIndex()];
    let img = sheet.dirs[this.dir][stepIdx];
    if (this.action) {
      if (this.action.type === 'hoe' || this.action.type === 'axe' || this.action.type === 'pick') img = sheet.dirs[this.dir][stepIdx];
    }
    ctx.drawImage(img, sx - sheet.ox, sy - sheet.oy);

    if (this.action) this.drawTool(ctx, sx, sy, game.icons);
    if (this.fishing) this.drawFishing(ctx, cam, sx, sy, time);
  }

  drawTool(ctx, sx, sy, icons) {
    const a = this.action;
    const p = clamp(a.t / a.dur, 0, 1);
    const iconsMap = { hoe: 'hoe', axe: 'axe', pick: 'pick', sickle: 'sickle', can: 'can', seed_turnip: 'turnip_seed', seed_radish: 'radish_seed', rod: 'rod' };
    const icon = icons[iconsMap[a.type] || 'hoe'];
    const [dx, dy] = this.dirVec();
    const hx = sx + dx * 8, hy = sy - 13 + (dy > 0 ? 1 : 0) + (dy < 0 ? -2 : 0);
    let base = 0;
    if (this.dir === 'down') base = Math.PI;
    else if (this.dir === 'left') base = -Math.PI / 2;
    else if (this.dir === 'up') base = Math.PI / 2;
    // swing curve: quick out, settle back
    const swingIn = clamp(p / 0.55, 0, 1);
    const swingOut = clamp((p - 0.62) / 0.38, 0, 1);
    let swing;
    if (a.type === 'can') {
      swing = Math.sin(Math.min(1, p / 0.8) * Math.PI) * 0.9;
      base += this.dir === 'down' ? 0 : 0;
    } else if (a.type === 'seed_turnip' || a.type === 'seed_radish') {
      swing = 0.9 - Math.sin(Math.min(1, p / 0.7) * Math.PI) * 0.6;
    } else {
      swing = lerp(-1.35, 0.95, swingIn) * (1 - swingOut);
    }
    // mirror horizontal directions so the icon faces outward consistently
    const mirror = this.dir === 'left' || this.dir === 'right' ? -1 : 1;
    ctx.save();
    ctx.translate(Math.round(hx), Math.round(hy));
    ctx.rotate(base + swing * (this.dir === 'down' || this.dir === 'up' ? (this.dir === 'down' ? 1 : -1) : mirror));
    if (this.dir === 'left' || this.dir === 'right') ctx.scale(-1, 1);
    ctx.drawImage(icon, -6, -24, 24, 24);
    ctx.restore();

    // swing swoosh
    if (a.type !== 'seed_turnip' && a.type !== 'seed_radish' && p > 0.3 && p < 0.8) {
      const ang = base;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,250,225,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy - 11, 17, ang - 0.9, ang + 0.2, false);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawFishing(ctx, cam, sx, sy, time) {
    const f = this.fishing;
    const [dx, dy] = this.dirVec();
    const hx = sx + dx * 7, hy = sy - 13;
    const bx = Math.round(f.x - cam.x), by = Math.round(f.y - cam.y);
    // rod
    ctx.save();
    ctx.strokeStyle = '#6b452b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 2);
    ctx.lineTo(hx + dx * 13, hy - 8 + dy * 6);
    ctx.stroke();
    ctx.strokeStyle = '#d8b076';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx, hy + 1);
    ctx.lineTo(hx + dx * 13, hy - 9 + dy * 6);
    ctx.stroke();
    ctx.restore();
    if (f.phase === 'cast') return;
    // line
    ctx.strokeStyle = 'rgba(250,246,230,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx + dx * 13, hy - 8 + dy * 6);
    ctx.quadraticCurveTo((hx + bx) / 2, Math.min(hy, by) - 14, bx, by - 1);
    ctx.stroke();

    // ripple rings around bobber
    const rip = (time * 1.4) % 1;
    ctx.strokeStyle = `rgba(230,248,250,${0.55 * (1 - rip)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(bx + 0.5, by + 1, 4 + rip * 9, 2 + rip * 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    // bobber (dips when biting)
    const dip = f.phase === 'bite' ? Math.round(Math.abs(Math.sin(f.t * 14)) * 2) : Math.round(Math.sin(time * 3) * 0.6);
    const yoff = dip;
    R(ctx, bx - 2, by - 6 + yoff, 5, 3, '#e64b4b'); P(ctx, bx - 2, by - 6 + yoff, '#ff8d84'); P(ctx, bx + 2, by - 6 + yoff, '#a52f38');
    R(ctx, bx - 1, by - 3 + yoff, 3, 2, '#f6f1e2'); P(ctx, bx + 1, by - 2 + yoff, '#c9c1ac');
    R(ctx, bx - 1, by - 8 + yoff, 3, 2, '#f6f1e2'); P(ctx, bx, by - 9 + yoff, '#3a2a25');
    if (f.phase === 'bite') {
      // alert bubble
      const bx0 = bx - 7, by0 = by - 27 + Math.round(Math.sin(f.t * 20) * 1);
      R(ctx, bx0 + 1, by0, 12, 14, '#fff7e2'); R(ctx, bx0, by0 + 1, 14, 12, '#fff7e2');
      R(ctx, bx0 + 1, by0, 12, 1, '#4a2f23'); R(ctx, bx0 + 1, by0 + 13, 12, 1, '#4a2f23');
      R(ctx, bx0, by0 + 1, 1, 12, '#4a2f23'); R(ctx, bx0 + 13, by0 + 1, 1, 12, '#4a2f23');
      R(ctx, bx0 + 6, by0 + 17, 2, 2, '#fff7e2');
      R(ctx, bx0 + 6, by0 + 3, 2, 5, '#e0484b'); P(ctx, bx0 + 6, by0 + 9, '#e0484b');
    }
  }
}
