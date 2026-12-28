import Phaser from 'phaser';
import { drawCat, drawMember } from './art';
import { GameAudio } from './audio';
import { CanopyArt, drawSquirrel } from './canopy';
import { drawCrowd, drawWeather, WeatherMotion } from './events-art';
import { characterSvg } from './portraits';
import { CAT_POINTS, URGENT_SECONDS, levelScore } from './score';
import { easeToward, swayAtHeight, TreeMotion, type HazardKind } from './tree-motion';
import {
  CAT_NAMES, GROUND, HEIGHT, LEVELS, MEMBERS, WIDTH, canReach, electricityAvailable, generateTree,
  gripWindow, landingBranch, rescueOnBranch, seededRandom, singCatsCloser, willBreak,
  type Branch, type Member, type Point, type Tree,
} from './model';

interface Hazard { kind: HazardKind; warning: number; duration: number; elapsed: number; failed: boolean }
interface Movement { from: Point; target: Point; elapsed: number; duration: number; branch?: Branch; fall: boolean }
export interface SceneState {
  level: number;
  rescued: number;
  cameraTop: number;
  viewportHeight: number;
  player: Point;
  branches: Branch[];
  busy: boolean;
  grip: boolean;
  stamina: number;
  hazard: string;
  warningProgress: number;
  stunned: number;
  powerLabel: string;
  powerDisabled: boolean;
  blur: boolean;
  paused: boolean;
  seconds: number;
  score: number;
}
export interface SceneCallbacks {
  state: (state: SceneState) => void;
  frame: (cameraTop: number, sway: number, treeTop: number, viewportHeight: number) => void;
  message: (message: string) => void;
  saved: (names: string[]) => void;
  complete: (level: number, score: number, bonus: number) => void;
  expired: () => void;
}

export class RescueScene extends Phaser.Scene {
  tree!: Tree;
  member: Member;
  level = 1;
  seed: string;
  player: Point = { x: WIDTH / 2, y: GROUND };
  cameraTop = 0;
  gripping = false;
  paused = false;
  stamina = 100;
  private graphics!: Phaser.GameObjects.Graphics;
  private landscape!: Phaser.Textures.CanvasTexture;
  private foreground!: Phaser.Textures.CanvasTexture;
  private canopy!: CanopyArt;
  private head!: Phaser.GameObjects.Image;
  private movement?: Movement;
  private hazard?: Hazard;
  private random: () => number;
  private clock = 0;
  private stateClock = 0;
  private nextHazard = 9;
  private meowClock = 2;
  private stunned = 0;
  private songUsed = false;
  private cooldown = 0;
  private squirrelShield = 0;
  private glasses = 0;
  private fanCount = 0;
  private nextFan = 8;
  private finished = false;
  private meowCat = -1;
  private meowVisible = 0;
  private effects = 0;
  private seconds = 0;
  private bankedScore = 0;
  private sway = 0;
  private gripPose = 0;
  private gripSwing = 0;
  private motion = new TreeMotion();
  private weather = new WeatherMotion();
  private squirrelApproach = 1;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private debris?: { x: number; y: number; age: number };
  private readonly callbacks: SceneCallbacks;
  readonly audio: GameAudio;

  constructor(member: Member, seed: string, audio: GameAudio, callbacks: SceneCallbacks) {
    super('rescue');
    this.member = member;
    this.seed = seed;
    this.audio = audio;
    this.callbacks = callbacks;
    this.random = seededRandom(`${seed}:events:1`);
  }
  preload(): void {
    const uri = (id: Member['id'], glasses: boolean) => `data:image/svg+xml;base64,${btoa(characterSvg(id, true, glasses))}`;
    for (const { id } of MEMBERS) this.load.image(`member-${id}`, uri(id, true));
    this.load.image('member-no-glasses', uri('cameron', false));
  }
  create(): void {
    const layer = (key: string, depth: number) => {
      const texture = this.textures.createCanvas(key, WIDTH, HEIGHT);
      if (!texture) throw new Error(`Unable to create ${key} canvas.`);
      const image = this.add.image(0, 0, key).setOrigin(0).setDepth(depth);
      this.scale.on(Phaser.Scale.Events.RESIZE, (size: Phaser.Structs.Size) => {
        texture.setSize(WIDTH, size.height);
        image.setSizeToFrame().setOrigin(0);
      });
      return texture;
    };
    this.landscape = layer('landscape', 0);
    this.graphics = this.add.graphics().setDepth(1);
    this.head = this.add.image(0, 0, `member-${this.member.id}`).setDepth(2);
    this.foreground = layer('foreground', 3);
    const parent = this.scale.parent;
    const fitViewport = () => {
      const { width, height } = parent.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const logicalHeight = Math.max(1, Math.round(height / width * WIDTH));
      if (this.scale.gameSize.height === logicalHeight) return;
      this.scale.setGameSize(WIDTH, logicalHeight);
      if (this.tree) {
        this.cameraTop = this.desiredCameraTop();
        this.draw();
        this.publishState();
        this.publishFrame();
      }
    };
    const observer = new ResizeObserver(fitViewport);
    observer.observe(parent);
    this.events.once(Phaser.Scenes.Events.DESTROY, () => observer.disconnect());
    fitViewport();
    this.startLevel(1);
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.paused) return;
      const distance = (b: Branch) => Math.hypot(this.swayedX(b) - pointer.x, b.y - this.cameraTop - pointer.y);
      const branch = this.reachable().sort((a, b) => distance(a) - distance(b))[0];
      if (branch && distance(branch) < 45) this.climb(branch.id);
    });
    this.input.keyboard?.on('keydown-SPACE', (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'BUTTON' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      e.preventDefault(); this.setGrip(true);
    });
    this.input.keyboard?.on('keyup-SPACE', () => this.setGrip(false));
  }
  startRun(member: Member, seed: string): void {
    this.member = member;
    this.seed = seed;
    this.bankedScore = 0;
    this.startLevel(1);
  }
  startLevel(level: number): void {
    this.level = level;
    this.tree = generateTree(this.seed, level);
    this.canopy = new CanopyArt(this.tree, level, this.seed);
    this.random = seededRandom(`${this.seed}:events:${level}`);
    this.player = { x: WIDTH / 2, y: GROUND };
    this.cameraTop = this.groundCameraTop();
    this.clock = 0;
    this.stateClock = 0;
    this.seconds = LEVELS[level - 1].seconds;
    this.sway = 0;
    this.gripPose = 0;
    this.gripSwing = 0;
    this.motion = new TreeMotion();
    this.weather = new WeatherMotion();
    this.squirrelApproach = 1;
    this.debris = undefined;
    this.nextHazard = 10 + this.random() * 5;
    this.nextFan = 8 + this.random() * 3;
    this.fanCount = 0;
    this.songUsed = false;
    this.cooldown = 0;
    this.stamina = 100;
    this.stunned = 0;
    this.glasses = 0;
    this.hazard = undefined;
    this.movement = undefined;
    this.gripping = false;
    this.finished = false;
    this.paused = false;
    this.squirrelShield = 0;
    this.meowClock = 1;
    this.meowVisible = 0;
    this.meowCat = -1;
    this.effects = 0;
    this.audio.endHazard();
    this.audio.setWeather(LEVELS[level - 1].weather);
    this.callbacks.message(level < 3 ? 'Land on a cat’s branch to rescue it. Thick branches hold.' : 'Some cats are under leaves. Follow the meows and watch for rustling.');
    this.publishState();
    this.draw();
    this.publishFrame();
  }
  reachable(): Branch[] {
    return this.tree.branches.filter(b => canReach(this.player, b)).sort((a, b) =>
      Number(a.y > this.player.y) - Number(b.y > this.player.y)
      || Math.abs(a.y - this.player.y) - Math.abs(b.y - this.player.y));
  }
  climb(id: number): void {
    if (this.paused || this.finished || this.movement || this.stunned > 0 || this.gripping) return;
    const branch = this.tree.branches.find(b => b.id === id);
    if (!branch || !canReach(this.player, branch)) return;
    this.movement = { from: { ...this.player }, target: { x: branch.x, y: branch.y }, elapsed: 0,
      duration: 0.82 / this.member.speed, branch, fall: false };
    this.audio.climb();
    this.publishState();
  }
  private rescue(branchId: number): void {
    const rescued = rescueOnBranch(this.tree, branchId);
    if (!rescued.length) return;
    this.audio.rescue();
    this.effects = 0.9;
    const names = rescued.map(c => CAT_NAMES[c.id]);
    this.callbacks.saved(names);
    this.callbacks.message(`${names.join(' & ')} saved! +${rescued.length * CAT_POINTS}`);
    if (this.tree.cats.every(c => c.rescued)) {
      this.finished = true;
      this.gripping = false;
      this.hazard = undefined;
      const points = levelScore(this.tree.cats.length, this.seconds);
      this.bankedScore += points;
      this.callbacks.complete(this.level, this.bankedScore, points - this.tree.cats.length * CAT_POINTS);
    }
    this.publishState();
  }
  setGrip(value: boolean): void {
    this.gripping = value && !this.paused && !this.finished && this.stunned <= 0 && !this.movement && this.stamina > 0;
    this.publishState();
  }
  setPaused(value: boolean): void {
    this.paused = value; this.gripping = false;
    if (!this.tree) return;
    this.audio.setWeather(value || this.finished ? 'clear' : LEVELS[this.level - 1].weather);
    if (value) this.audio.endHazard();
    else if (this.hazard?.kind === 'fans') this.audio.hazard('fans');
    this.publishState();
  }
  power(): void {
    if (this.paused || this.finished || this.movement || this.stunned > 0) return;
    if (this.member.id === 'mason' && !this.songUsed) {
      singCatsCloser(this.tree, this.player);
      this.songUsed = true;
      this.audio.power();
      this.effects = 1.2;
      this.callbacks.message('Mason sings. The cats move two sturdy branches closer.');
    } else if (this.member.id === 'dylan' && electricityAvailable(this.level) && this.cooldown <= 0) {
      this.squirrelShield = this.level === 5 ? 12 : 7;
      this.cooldown = this.level === 5 ? 14 : 20;
      if (this.hazard?.kind === 'squirrel') { this.hazard = undefined; this.audio.endHazard() }
      this.audio.power();
      this.effects = 1.2;
      this.callbacks.message(this.level === 5 ? 'Storm-powered riff! Squirrels scatter for 12 seconds.' : 'Electric riff! Squirrels scatter for 7 seconds.');
    }
    this.publishState();
  }
  private fall(previous?: Point): void {
    const landing = previous && landingBranch(this.tree, this.player, previous);
    const target = landing ? { x: landing.x, y: landing.y } : { x: WIDTH / 2, y: GROUND };
    this.movement = { from: { ...this.player }, target, elapsed: 0, duration: previous ? .95 : 1.15, branch: landing || undefined, fall: true };
    this.gripping = false;
    if (this.member.id === 'cameron' && this.random() < 0.25) {
      this.glasses = 7;
      this.callbacks.message('Cameron dropped his glasses! The view clears in 7 seconds.');
    }
    if (previous) this.audio.crack();
  }
  private beginHazard(kind: HazardKind): void {
    const text: Record<HazardKind, string> = {
      wind: 'Gust incoming! Hold Grip until the wind passes.',
      rain: 'The bark is slipping! Hold Grip until it passes.',
      fans: 'Ethan’s fans are shaking the tree! Hold Grip.',
      squirrel: 'Squirrel incoming! Grip to dodge, or use Dylan’s riff.',
      storm: 'Thunderstorm surge! Hold Grip until it passes.',
    };
    this.hazard = { kind, warning: gripWindow(this.member), duration: kind === 'fans' ? 5 + this.random() * 5 : kind === 'squirrel' ? 0.7 : 3,
      elapsed: 0, failed: false };
    this.callbacks.message(text[kind]);
    this.audio.hazard(kind);
  }
  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    if (!this.graphics || !this.tree) return;
    if (!this.paused && !this.finished) {
      const before = this.seconds;
      this.seconds = Math.max(0, this.seconds - Math.max(0, this.game.loop.rawDelta) / 1000);
      if (before > URGENT_SECONDS && this.seconds <= URGENT_SECONDS) this.audio.urgent();
      if (this.seconds === 0) {
        this.finished = true;
        this.hazard = undefined;
        this.gripping = false;
        this.callbacks.expired();
        this.publishState();
        return;
      }
      this.clock += dt;
      if (this.debris && (this.debris.age += dt) > .7) this.debris = undefined;
      this.stunned = Math.max(0, this.stunned - dt);
      this.cooldown = Math.max(0, this.cooldown - dt);
      this.squirrelShield = Math.max(0, this.squirrelShield - dt);
      this.glasses = Math.max(0, this.glasses - dt);
      this.effects = Math.max(0, this.effects - dt);
      // A full meter survives even the longest fan shake; idle gripping costs nothing.
      this.stamina = Phaser.Math.Clamp(this.stamina + (this.gripping && this.hazard ? -6 : 14) * dt, 0, 100);
      if (this.stamina === 0) this.gripping = false;
      this.updateMovement(dt);
      if (!this.finished) this.updateHazards(dt);
      this.meowClock -= dt;
      this.meowVisible = Math.max(0, this.meowVisible - dt);
      if (this.meowClock <= 0) {
        this.meowClock = 3.5;
        const closest = this.tree.cats.filter(c => !c.rescued).sort((a, b) =>
          Math.abs(this.tree.branches[a.branchId].y - this.player.y) - Math.abs(this.tree.branches[b.branchId].y - this.player.y))[0];
        if (closest) {
          const b = this.tree.branches[closest.branchId];
          const distance = Math.abs(b.y - this.player.y);
          this.audio.meow(distance, (b.x - WIDTH / 2) / (WIDTH / 2));
          this.meowCat = closest.id;
          this.meowVisible = 1;
        }
      }
    }
    const desired = this.desiredCameraTop();
    this.cameraTop = Phaser.Math.Linear(this.cameraTop, desired, Math.min(1, dt * 5));
    if (!this.paused || this.finished) {
      this.sway = this.motion.step(this.hazard?.kind, dt);
      this.weather.step(this.hazard?.kind, dt);
      if (this.hazard?.kind === 'squirrel') this.squirrelApproach = Math.max(0, 1 - this.hazard.elapsed / this.hazard.warning);
    }
    if (this.reducedMotion.matches) this.sway = 0;
    if (!this.paused) {
      const hanging = this.gripping && this.player.y < GROUND;
      this.gripPose = this.movement ? 0 : easeToward(this.gripPose, Number(hanging), dt, 12);
      const deflection = this.sway * swayAtHeight(this.player.y, this.tree.top);
      this.gripSwing = easeToward(this.gripSwing, Phaser.Math.Clamp(this.sway * .012 + deflection * .012, -.62, .62), dt, 13);
    }
    this.draw();
    this.stateClock += dt;
    if (this.stateClock >= 0.08) { this.stateClock = 0; this.publishState() }
    this.publishFrame();
  }
  private groundCameraTop(): number {
    return GROUND + 60 - this.landscape.height;
  }
  private desiredCameraTop(): number {
    return Math.max(this.tree.top, Math.min(this.groundCameraTop(), this.player.y - this.landscape.height * .7));
  }
  private publishFrame(): void {
    this.callbacks.frame(this.cameraTop, this.sway, this.tree.top, this.landscape.height);
  }
  private updateMovement(dt: number): void {
    const movement = this.movement;
    if (!movement) return;
    movement.elapsed += dt;
    const p = Math.min(1, movement.elapsed / movement.duration);
    const ease = movement.fall ? p * p : Phaser.Math.Easing.Sine.InOut(p);
    this.player = { x: Phaser.Math.Linear(movement.from.x, movement.target.x, ease),
      y: Phaser.Math.Linear(movement.from.y, movement.target.y, ease) - (movement.fall ? 0 : Math.sin(p * Math.PI) * 12) };
    if (p < 1) return;
    this.movement = undefined;
    if (movement.branch && willBreak(movement.branch, this.member)) {
      movement.branch.broken = true;
      this.debris = { ...this.player, age: 0 };
      this.callbacks.message('Crack! You dropped several branches. Look for thicker wood.');
      this.fall(movement.from);
    } else if (movement.branch) this.rescue(movement.branch.id);
  }
  private updateHazards(dt: number): void {
    if (!this.hazard && !this.movement && this.stunned === 0) {
      if (this.member.id === 'ethan' && this.fanCount < 2 && this.clock >= this.nextFan) {
        this.beginHazard('fans');
        this.fanCount++;
        this.nextFan = this.clock + 38 + this.random() * 10;
      } else if (this.level > 1 && this.clock >= this.nextHazard) {
        const kind = LEVELS[this.level - 1].weather;
        const hazard: HazardKind = kind === 'squirrels' ? 'squirrel' : kind === 'storm' && this.random() < 0.3 ? 'squirrel' : kind === 'clear' ? 'wind' : kind;
        if (hazard !== 'squirrel' || this.squirrelShield <= 0) this.beginHazard(hazard);
        this.nextHazard = this.clock + 17 + this.random() * 8;
      }
    }
    const h = this.hazard;
    if (!h) return;
    const before = h.elapsed;
    h.elapsed += dt;
    if (before < h.warning && h.elapsed >= h.warning) this.audio.impact(h.kind);
    if (h.elapsed >= h.warning && !h.failed && !this.gripping) {
      h.failed = true;
      if (this.player.y < GROUND - 20) {
        if (h.kind === 'squirrel') {
          this.stunned = 3;
          this.callbacks.message('Bonk! The squirrel stunned you for 3 seconds.');
        } else {
          this.callbacks.message('Lost your grip! Back to the ground. Your rescued cats are still safe.');
          this.fall();
        }
      } else this.callbacks.message('The shake passes. Start climbing when the tree settles.');
    }
    if (h.elapsed > h.warning + h.duration) {
      if (!h.failed) this.callbacks.message('Good grip! The danger has passed.');
      this.hazard = undefined;
      this.audio.endHazard();
    }
  }
  private publishState(): void {
    const h = this.hazard;
    const hazardNames: Record<HazardKind, string> = { wind: 'Wind gust', rain: 'Slippery bark', fans: 'Fans shaking', squirrel: 'Squirrel', storm: 'Storm surge' };
    const powerLabel = this.member.id === 'mason' ? this.songUsed ? 'Song used' : 'Sing to cats'
      : this.member.id === 'dylan' ? !electricityAvailable(this.level) ? 'Disabled in rain' : this.cooldown > 0 ? `Riff ${Math.ceil(this.cooldown)}s` : this.level === 5 ? 'Storm riff' : 'Electric riff'
        : this.member.id === 'ethan' ? 'Light & speedy' : 'Strong grip';
    this.callbacks.state({
      level: this.level, rescued: this.tree.cats.filter(c => c.rescued).length,
      cameraTop: this.cameraTop, viewportHeight: this.landscape.height, player: { ...this.player },
      branches: this.reachable(), busy: !!this.movement || this.stunned > 0 || this.finished,
      grip: this.gripping, stamina: this.stamina,
      hazard: h ? hazardNames[h.kind] : '', warningProgress: h ? Math.min(1, h.elapsed / h.warning) : 0,
      stunned: this.stunned, powerLabel,
      powerDisabled: this.member.id === 'mason' ? this.songUsed : this.member.id === 'dylan' ? !electricityAvailable(this.level) || this.cooldown > 0 : true,
      blur: this.glasses > 0, paused: this.paused,
      seconds: Math.ceil(this.seconds),
      score: this.bankedScore + (this.finished ? 0 : this.tree.cats.filter(c => c.rescued).length * CAT_POINTS),
    });
  }
  private swayedX(point: Point): number {
    return point.x + this.sway * swayAtHeight(point.y, this.tree.top);
  }
  private draw(): void {
    const g = this.graphics;
    const fg = this.foreground.context;
    const height = this.foreground.height;
    const t = this.clock;
    const y = (world: number) => world - this.cameraTop;
    const h = this.hazard;
    const reduced = this.reducedMotion.matches;
    const impact = h?.kind === 'storm' ? h.elapsed - h.warning : -1;
    this.canopy.draw(this.landscape.context, this.tree, this.cameraTop, reduced ? 0 : t, this.sway, this.level === 5 ? 1 : 0);
    fg.clearRect(0, 0, WIDTH, height);
    g.clear();
    if (!this.movement && !this.gripping && this.stunned <= 0 && !this.finished) for (const b of this.reachable()) {
      const bx = this.swayedX(b), by = y(b.y);
      g.fillStyle(0x203740, .84); g.fillCircle(bx, by, 15);
      g.lineStyle(1.7, b.safe ? 0xf6e8a4 : 0xf1a977, .94); g.strokeCircle(bx, by, 15);
    }
    for (const c of this.tree.cats) {
      const b = this.tree.branches[c.branchId];
      const cy = y(b.y);
      const cx = this.swayedX(b);
      if (!c.rescued && cy > -50 && cy < height + 55) {
        const calling = c.id === this.meowCat && this.meowVisible > 0;
        drawCat(g, c.id, cx, cy - 6, reduced ? 0 : t);
        if (c.concealed) this.canopy.cover(fg, c.id, cx, cy, calling && !reduced ? Math.sin(t * 29) * 7 : 0);
      }
    }
    const anchor = { x: this.swayedX(this.player), y: y(this.player.y) };
    const scale = this.member.height;
    const foot = { x: anchor.x, y: anchor.y + this.gripPose * 90 * scale };
    const swing = reduced ? 0 : this.gripSwing * this.gripPose;
    let extension = this.gripPose * .55;
    let hand: Point | undefined;
    if (this.movement && !this.movement.fall) {
      const m = this.movement;
      const progress = Math.min(1, m.elapsed / m.duration);
      const p = Math.min(1, progress * 2.5);
      extension = Math.sin(progress * Math.PI);
      const reach = { x: Phaser.Math.Linear(m.from.x - 23, m.target.x, p), y: Phaser.Math.Linear(m.from.y - 26, m.target.y, p) };
      hand = { x: this.swayedX(reach), y: y(reach.y) };
    } else if (this.gripping || this.gripPose > 0) {
      hand = { x: anchor.x - 12 * (1 - this.gripPose), y: anchor.y - 36 * (1 - this.gripPose) };
    }
    if (swing) {
      g.save(); g.translateCanvas(anchor.x, anchor.y); g.rotateCanvas(swing); g.translateCanvas(-anchor.x, -anchor.y);
    }
    const headY = drawMember(g, this.member, foot, hand, reduced ? 0 : t, extension);
    if (swing) g.restore();
    this.head.setTexture(this.glasses > 0 ? 'member-no-glasses' : `member-${this.member.id}`)
      .setPosition(anchor.x - Math.sin(swing) * (headY - anchor.y), anchor.y + Math.cos(swing) * (headY - anchor.y))
      .setDisplaySize(46 * scale, 51 * scale)
      .setRotation(reduced ? 0 : this.movement?.fall ? Math.sin(t * 17) * .22 : swing);
    if (this.stunned > 0) {
      g.fillStyle(0xffdc87);
      for (let i = 0; i < 3; i++) g.fillCircle(foot.x + Math.cos(t * 4 + i * 2.1) * 26, foot.y - 100 + Math.sin(t * 4 + i * 2.1) * 7, 3);
    }
    if (this.effects > 0) {
      g.lineStyle(2, this.member.id === 'dylan' ? 0xbfeef5 : 0xfbe2a1, this.effects / 1.2);
      g.strokeCircle(foot.x, foot.y - 40, 35 + (1.2 - this.effects) * 45);
    }
    if (this.debris && !reduced) {
      const d = this.debris;
      for (let i = 0; i < 17; i++) {
        const dx = this.swayedX(d) + Math.cos(i * 7) * d.age * (25 + i * 6);
        const dy = y(d.y) - Math.sin(i * 4) * d.age * 60 + d.age * d.age * 170;
        g.fillStyle(i % 3 === 0 ? 0x89a456 : 0xc58f56, 1 - d.age);
        g.fillTriangle(dx, dy, dx + 8, dy - 4, dx + 4, dy + 4);
      }
    }
    if (this.weather.squirrel) {
      fg.save();
      fg.globalAlpha = this.weather.squirrel;
      const side = this.player.x > WIDTH / 2 ? -1 : 1;
      const approach = this.squirrelApproach;
      drawSquirrel(fg, foot.x + side * (reduced ? 70 : 28 + approach * 119), foot.y - 24 - Math.sin(approach * Math.PI) * 45, side, reduced ? 0 : t);
      fg.restore();
    }
    if (this.weather.fans) {
      fg.save();
      fg.globalAlpha = this.weather.fans;
      if (y(GROUND) < height + 55) drawCrowd(fg, y(GROUND), t, reduced);
      else {
        fg.fillStyle = '#302638'; fg.fillRect(0, height - 57, WIDTH, 57);
        fg.translate(30, height - 8); fg.scale(.85, .76);
        drawCrowd(fg, 0, t, reduced);
      }
      fg.restore();
    }
    drawWeather(fg, this.level, t, this.weather, impact, reduced);
  }
}
