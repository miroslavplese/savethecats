import type { HazardKind } from './tree-motion';
import type { LEVELS } from './model';

type Weather = (typeof LEVELS)[number]['weather'];
const effects = ['meow', 'soft-meow', 'safe', 'climb', 'crack', 'wind', 'rain', 'squirrel', 'thunder', 'urgent', 'power', 'crowd'] as const;
type Clip = (typeof effects)[number];
const url = (clip: string) => `${import.meta.env.BASE_URL}audio/${clip}.mp3`;

export class GameAudio {
  private context?: AudioContext;
  private ready?: Promise<void>;
  private buffers = new Map<Clip, AudioBuffer>();
  private rain?: AudioBufferSourceNode;
  private crowd?: AudioBufferSourceNode;
  private track?: HTMLAudioElement;
  private weather: Weather = 'clear';
  private musicAllowed = true;
  enabled = true;
  music = false;

  async unlock(): Promise<void> {
    const context = this.context ??= new AudioContext();
    if (context.state === 'suspended') await context.resume();
    this.ready ??= Promise.all(effects.map(async clip => {
      const response = await fetch(url(clip));
      if (!response.ok) throw new Error(`Unable to load ${clip}: HTTP ${response.status}`);
      this.buffers.set(clip, await context.decodeAudioData(await response.arrayBuffer()));
    })).then(() => undefined);
    await this.ready;
    this.syncWeather();
  }

  private play(clip: Clip, volume: number, pan = 0, loop = false, duration?: number): AudioBufferSourceNode | undefined {
    const c = this.context;
    const buffer = this.buffers.get(clip);
    if (!this.enabled || !c || c.state !== 'running' || !buffer) return;
    const source = c.createBufferSource(), gain = c.createGain(), stereo = c.createStereoPanner();
    source.buffer = buffer; source.loop = loop; gain.gain.value = volume;
    stereo.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(gain).connect(stereo).connect(c.destination);
    source.start(0, 0, duration);
    return source;
  }

  meow(distance: number, pan: number): void {
    this.play(distance > 180 ? 'soft-meow' : 'meow', Math.max(.04, .78 * (1 - distance / 680)), pan);
  }
  climb(): void { this.play('climb', .23) }
  crack(): void { this.play('crack', .7) }
  rescue(): void { this.play('safe', .68, 0, false, 1.65) }
  power(): void { this.play('power', .28) }
  urgent(): void { this.play('urgent', .42) }
  hazard(kind: HazardKind): void {
    if (kind === 'fans') this.crowd ??= this.play('crowd', .42, 0, true);
    else if (kind === 'squirrel') this.play('squirrel', .68);
    else if (kind === 'wind') this.play('wind', .48);
  }
  impact(kind: HazardKind): void {
    if (kind === 'storm') this.play('thunder', .78);
    else if (kind === 'rain') this.play('crack', .38);
  }
  endHazard(): void { this.crowd?.stop(); this.crowd = undefined }
  setWeather(weather: Weather): void { this.weather = weather; this.syncWeather() }
  syncWeather(): void {
    this.rain?.stop(); this.rain = undefined;
    if (!this.enabled) this.endHazard();
    if (this.weather === 'rain' || this.weather === 'storm') this.rain = this.play('rain', this.weather === 'storm' ? .58 : .33, 0, true);
  }
  async syncMusic(): Promise<void> {
    if (!this.music || !this.musicAllowed) { this.track?.pause(); return }
    if (!this.track) {
      this.track = new Audio(url('music'));
      this.track.loop = true;
      this.track.volume = .32;
    }
    await this.track.play();
  }
  suspendMusic(): void { this.musicAllowed = false; this.track?.pause() }
  resumeMusic(): Promise<void> { this.musicAllowed = true; return this.syncMusic() }
}
