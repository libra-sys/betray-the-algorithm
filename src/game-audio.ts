export type AudioScene = 'menu' | 'combat' | 'core-break' | 'victory' | 'defeat';
export type AudioBus = 'master' | 'music' | 'sfx' | 'ui';
export type AudioCue = 'hit' | 'light2-hit' | 'light3-hit' | 'heavy-hit' | 'ultimate-hit' | 'miss' | 'dodge' | 'parry' | 'guard' | 'proof' | 'verdict' | 'ui' | 'hurt' | 'stagger' | 'charge-ready' | 'record' | 'veil' | 'warning' | 'danger';
type Source = OscillatorNode | AudioBufferSourceNode;
type Track = (source: Source) => void;
const sampleAssets = {
  metalLight: new URL('./assets/audio/impact_metal_light_000.ogg', import.meta.url).href,
  metalMedium: new URL('./assets/audio/impact_metal_medium_000.ogg', import.meta.url).href,
  metalHeavy: new URL('./assets/audio/impact_metal_heavy_000.ogg', import.meta.url).href,
  plateMedium: new URL('./assets/audio/impact_plate_medium_000.ogg', import.meta.url).href,
  plateHeavy: new URL('./assets/audio/impact_plate_heavy_000.ogg', import.meta.url).href,
  punchHeavy: new URL('./assets/audio/impact_punch_heavy_000.ogg', import.meta.url).href,
  scifiMetal: new URL('./assets/audio/scifi_impact_metal_000.ogg', import.meta.url).href,
  forceField: new URL('./assets/audio/scifi_force_field_000.ogg', import.meta.url).href,
  explosion: new URL('./assets/audio/scifi_explosion_crunch_000.ogg', import.meta.url).href,
};
type SampleId = keyof typeof sampleAssets;
const cueSamples: Partial<Record<AudioCue, { id: SampleId; gain: number }>> = {
  hit: { id: 'metalLight', gain: .42 },
  'light2-hit': { id: 'metalMedium', gain: .42 },
  'light3-hit': { id: 'plateMedium', gain: .42 },
  'heavy-hit': { id: 'metalHeavy', gain: .48 },
  'ultimate-hit': { id: 'explosion', gain: .30 },
  parry: { id: 'scifiMetal', gain: .42 },
  guard: { id: 'plateHeavy', gain: .42 },
  hurt: { id: 'punchHeavy', gain: .40 },
  stagger: { id: 'metalHeavy', gain: .42 },
  proof: { id: 'forceField', gain: .22 },
  verdict: { id: 'forceField', gain: .22 },
};
const db = (value: number) => 10 ** (value / 20);
const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
const tempos: Record<AudioScene, number> = { menu: 54, combat: 96, 'core-break': 112, victory: 58, defeat: 44 };
function noiseBuffer(context: BaseAudioContext) {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0); let seed = 872341;
    for (let i = 0; i < samples.length; i++) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; samples[i] = (seed >>> 0) / 2147483648 - 1; }
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}
function tone(context: BaseAudioContext, destination: AudioNode, time: number, duration: number, frequency: number, amplitude: number, type: OscillatorType = 'sine', endFrequency?: number, track?: Track) {
  const oscillator = context.createOscillator(), envelope = context.createGain();
  oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, time);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), time + duration);
  envelope.gain.setValueAtTime(.0001, time); envelope.gain.exponentialRampToValueAtTime(Math.max(.0002, amplitude), time + Math.min(.025, duration * .12));
  envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
  oscillator.connect(envelope); envelope.connect(destination); track?.(oscillator);
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  oscillator.start(time); oscillator.stop(time + duration + .015);
  return oscillator;
}
function noise(context: BaseAudioContext, destination: AudioNode, time: number, duration: number, amplitude: number, cutoff: number, track?: Track) {
  const source = context.createBufferSource(), filter = context.createBiquadFilter(), envelope = context.createGain();
  source.buffer = noiseBuffer(context); filter.type = 'bandpass'; filter.frequency.value = cutoff; filter.Q.value = .7;
  envelope.gain.setValueAtTime(Math.max(.0002, amplitude), time); envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
  source.connect(filter); filter.connect(envelope); envelope.connect(destination); track?.(source);
  source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
  source.start(time); source.stop(time + duration + .01); return source;
}

/** Original procedural score: five distinct arrangements, low-register tension rather than bright arpeggios. */
export function scheduleMusicBar(context: BaseAudioContext, destination: AudioNode, scene: AudioScene, start: number, intensity: number, bar: number, track?: Track) {
  const beat = 60 / tempos[scene], length = beat * 4;
  const voice = (at: number, duration: number, note: number, gain: number, wave: OscillatorType = 'sine') => tone(context, destination, start + at * beat, duration * beat, midi(note), gain, wave, undefined, track);
  const pulse = (at: number, gain: number, pitch = 74) => tone(context, destination, start + at * beat, .22, pitch, gain, 'sine', 29, track);
  const texture = (at: number, duration: number, gain: number, cutoff: number) => noise(context, destination, start + at * beat, duration * beat, gain, cutoff, track);
  if (scene === 'menu') {
    // Suspended D pedal, distant detuned machine harmonics, no dance backbeat.
    voice(0, 3.9, 38, .037); voice(.02, 3.85, 45, .016, 'triangle');
    voice(0, 3.7, bar % 2 ? 51 : 50, .011);
    texture(0, 2.8, .014, 280);
    for (const at of [0, 1.75, 3]) { voice(at, .12, 74 + (bar % 2), .010); texture(at, .06, .012, 1800); }
    if (bar % 4 === 3) voice(2.5, 1.35, 63, .012);
  } else if (scene === 'combat') {
    // Low, syncopated ostinato. Sparse metallic accents leave the weapon band free.
    const root = [38, 38, 37, 38][bar % 4];
    voice(0, 3.8, root - 12, .035);
    for (const [i, at] of [0, .75, 1.5, 2.5, 3.25].entries()) voice(at, .30, root + (i === 3 ? 1 : 0), .037, 'triangle');
    pulse(0, .085); pulse(2.5, .065);
    texture(1.5, .16, .032, 580); texture(3.5, .10, .024, 1150);
    if (intensity > .5) { pulse(3.25, .038, 65); voice(2, 1.7, root + 13, .012); }
    if (bar % 2 === 1) voice(3, .7, root + 25, .010);
  } else if (scene === 'core-break') {
    // Core instability: semitone pedal, more insistent low drums and short industrial bursts.
    voice(0, 3.9, 26, .043); voice(0, 3.8, 39, .019, 'triangle');
    for (const [i, at] of [0, .5, 1.5, 2, 2.75, 3.5].entries()) { pulse(at, i % 2 ? .052 : .090, 82); voice(at, .22, i % 2 ? 39 : 38, .033, 'triangle'); }
    texture(.75, .20, .045, 440); texture(2.75, .20, .045, 760);
    voice(3, .85, 62, .015); voice(3.25, .60, 63, .011);
  } else if (scene === 'victory') {
    // Restrained release: open fifth resolving to a quiet major third; no victory march.
    voice(0, 3.85, 38, .035); voice(.15, 3.65, 45, .022);
    voice(.5, 3.1, bar === 0 ? 53 : 54, .020);
    if (bar % 2 === 0) { voice(1, 1.3, 69, .020); voice(2.5, 1.3, 66, .017); }
    texture(0, 2.5, .008, 420);
  } else {
    // Defeat: descending low-register interval and sparse dead mechanical resonance.
    voice(0, 3.9, 26, .040); voice(0, 3.7, 39, .013);
    voice(.25, 1.5, 50, .023, 'triangle'); voice(2, 1.7, 49, .019, 'triangle');
    texture(0, 1.6, .023, 210);
    if (bar % 2 === 0) voice(3, .8, 38, .018);
  }
  return length;
}

export function scheduleAudioCue(context: BaseAudioContext, destination: AudioNode, cue: AudioCue, time: number, variation = 0, track?: Track) {
  const shift = 1 + ((variation % 5) - 2) * .018;
  const note = (offset: number, duration: number, frequency: number, amplitude: number, wave: OscillatorType = 'sine', end?: number) => tone(context, destination, time + offset, duration, frequency * shift, amplitude, wave, end, track);
  switch (cue) {
    case 'hit': noise(context, destination, time, .065, .26, 2100, track); note(0, .09, 185, .17, 'triangle', 70); note(.005, .06, 1250, .045, 'sine', 680); break;
    case 'light2-hit': noise(context, destination, time, .085, .26, 2900, track); note(0, .13, 245, .15, 'triangle', 90); note(.012, .08, 1870, .05, 'sine', 900); break;
    case 'light3-hit': noise(context, destination, time, .12, .25, 1350, track); note(0, .20, 125, .21, 'triangle', 42); note(.01, .12, 720, .065, 'sine', 240); break;
    case 'heavy-hit': noise(context, destination, time, .21, .29, 620, track); note(0, .32, 92, .25, 'sine', 28); note(.018, .17, 310, .09, 'triangle', 95); noise(context, destination, time + .035, .08, .10, 2600, track); break;
    case 'ultimate-hit': noise(context, destination, time, .27, .24, 1250, track); note(0, .38, 95, .20, 'triangle', 32); note(.025, .19, 660, .06, 'sine', 220); break;
    case 'miss': noise(context, destination, time, .13, .09, 3900, track); break;
    case 'dodge': noise(context, destination, time, .19, .12, 2600, track); note(0, .12, 240, .04, 'sine', 700); break;
    case 'parry': note(0, .48, 1760, .17); note(.003, .34, 2637, .09); note(.008, .18, 3520, .04); noise(context, destination, time, .035, .19, 5100, track); break;
    case 'guard': noise(context, destination, time, .055, .24, 480, track); note(0, .095, 290, .16, 'triangle', 120); note(.008, .10, 640, .065, 'sine', 420); break;
    case 'proof': for (const [i, frequency] of [587, 698, 880, 1175].entries()) note(i * .075, .28, frequency, .09); break;
    case 'verdict': note(0, .35, 85, .19, 'triangle', 35); noise(context, destination, time, .25, .18, 1400, track); note(.03, .28, 1175, .085, 'sine', 587); break;
    case 'ui': note(0, .065, 880, .07); note(.04, .08, 1175, .035); break;
    case 'hurt': noise(context, destination, time, .24, .24, 390, track); note(0, .31, 156, .17, 'triangle', 38); note(.045, .22, 77, .10, 'sine', 36); break;
    case 'stagger': noise(context, destination, time, .3, .17, 950, track); note(0, .38, 330, .1, 'triangle', 82); break;
    case 'charge-ready': note(0, .16, 587, .055, 'triangle'); note(.065, .2, 1175, .045); break;
    case 'record': note(0, .12, 440, .07, 'sine', 880); note(.10, .16, 880, .045); break;
    case 'veil': noise(context, destination, time, .24, .11, 2100, track); note(0, .24, 700, .05, 'triangle', 175); break;
    case 'warning': note(0, .10, 830, .085); note(.095, .10, 1108, .065); break;
    case 'danger': note(0, .19, 208, .09, 'triangle'); note(.035, .15, 311, .06, 'triangle'); noise(context, destination, time, .07, .055, 2200, track); break;
  }
}

export class GameAudio {
  private context: AudioContext | null = null;
  private buses: Record<AudioBus, GainNode> | null = null;
  private musicDuck: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private captureDestination: MediaStreamAudioDestinationNode | null = null;
  private voices = new Set<Source>();
  private musicVoices = new Set<Source>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private volumes: Record<AudioBus, number> = { master: .9, music: .85, sfx: .9, ui: .75 };
  private scene: AudioScene = 'menu';
  private paused = false;
  private disposed = false;
  private bar = 0;
  private nextBar = 0;
  private intensity = .2;
  private variation = 0;
  private lastCue = new Map<AudioCue, number>();
  private dropped = 0;
  private unlockFailure: string | null = null;
  private sampleBuffers: Partial<Record<SampleId, AudioBuffer>> = {};
  private sampleFailures: string[] = [];
  private samplesLoading = false;
  private samplesLoaded = false;
  private track = (source: Source) => {
    if (this.voices.size >= 96) { const oldest = this.voices.values().next().value; if (oldest) { try { oldest.stop(); } catch { /* Already stopped. */ } this.voices.delete(oldest); this.musicVoices.delete(oldest); this.dropped++; } }
    this.voices.add(source); source.addEventListener('ended', () => { this.voices.delete(source); this.musicVoices.delete(source); }, { once: true });
  };
  /** Must be called directly from a user gesture. Construction never opens an audio device. */
  async unlock(): Promise<boolean> {
    if (this.disposed || typeof window === 'undefined') return false;
    try {
      if (!this.context) {
        this.context = new AudioContext(); const context = this.context;
        this.buses = { master: context.createGain(), music: context.createGain(), sfx: context.createGain(), ui: context.createGain() };
        this.musicDuck = context.createGain(); this.limiter = context.createDynamicsCompressor();
        this.limiter.threshold.value = -8; this.limiter.knee.value = 8; this.limiter.ratio.value = 8; this.limiter.attack.value = .003; this.limiter.release.value = .18;
        this.buses.music.connect(this.musicDuck); this.musicDuck.connect(this.buses.master);
        this.buses.sfx.connect(this.buses.master); this.buses.ui.connect(this.buses.master); this.buses.master.connect(this.limiter); this.limiter.connect(context.destination);
        for (const bus of Object.keys(this.volumes) as AudioBus[]) this.applyVolume(bus);
      }
      await this.context.resume();
      if (this.paused) await this.context.suspend();
      this.unlockFailure = null;
      const context = this.context;
      if (context) void this.loadSamples(context);
      if (!this.timer) { this.nextBar = this.context.currentTime + .04; this.timer = setInterval(() => this.schedule(), 100); }
      this.schedule(); return this.context.state === 'running' || this.paused;
    } catch (error) { this.unlockFailure = error instanceof Error ? error.message : 'Audio unavailable'; return false; }
  }
  private applyVolume(bus: AudioBus) {
    if (!this.context || !this.buses) return;
    const gain = this.volumes[bus] === 0 ? 0 : db(-24 + 24 * this.volumes[bus]);
    this.buses[bus].gain.setTargetAtTime(gain, this.context.currentTime, .025);
  }
  setVolume(bus: AudioBus, value: number) { this.volumes[bus] = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0; this.applyVolume(bus); }
  setIntensity(value: number) { this.intensity = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0; }
  private async loadSamples(context: AudioContext) {
    if (this.samplesLoading || this.samplesLoaded || this.disposed) return;
    this.samplesLoading = true;
    await Promise.all((Object.entries(sampleAssets) as Array<[SampleId, string]>).map(async ([id, url]) => {
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        if (this.context === context && !this.disposed) this.sampleBuffers[id] = buffer;
      } catch (error) {
        this.sampleFailures.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }));
    this.samplesLoading = false; this.samplesLoaded = true;
  }
  setScene(scene: AudioScene) {
    if (scene === this.scene) return; this.scene = scene; this.stopVoices(true); this.bar = 0;
    if (this.context) this.nextBar = this.context.currentTime + .05;
    this.schedule();
  }
  private schedule() {
    if (!this.context || !this.buses || this.paused || this.context.state !== 'running') return;
    if (this.nextBar < this.context.currentTime) this.nextBar = this.context.currentTime + .03;
    if (this.nextBar <= this.context.currentTime + .2) {
      const musicTrack: Track = source => { this.track(source); this.musicVoices.add(source); };
      this.nextBar += scheduleMusicBar(this.context, this.buses.music, this.scene, this.nextBar, this.intensity, this.bar++, musicTrack);
    }
  }
  play(cue: AudioCue) {
    if (!this.context || !this.buses || this.paused || this.context.state !== 'running') return;
    const now = this.context.currentTime;
    if (now - (this.lastCue.get(cue) ?? -1) < (cue === 'hit' || cue === 'miss' ? .055 : .035)) return;
    this.lastCue.set(cue, now);
    if (this.voices.size - this.musicVoices.size >= 28) { this.dropped++; return; }
    const variation = this.variation++, sample = cueSamples[cue];
    const buffer = sample ? this.sampleBuffers[sample.id] : undefined;
    if (buffer && sample) {
      const source = this.context.createBufferSource(), gain = this.context.createGain();
      source.buffer = buffer; source.playbackRate.value = 1 + ((variation % 5) - 2) * .018;
      gain.gain.value = sample.gain; source.connect(gain); gain.connect(this.buses[cue === 'ui' ? 'ui' : 'sfx']);
      this.track(source); source.addEventListener('ended', () => gain.disconnect(), { once: true }); source.start(now + .004);
    } else scheduleAudioCue(this.context, this.buses[cue === 'ui' ? 'ui' : 'sfx'], cue, now + .004, variation, this.track);
    if (this.musicDuck && ['hit', 'light2-hit', 'light3-hit', 'heavy-hit', 'hurt', 'guard', 'parry', 'proof', 'verdict', 'stagger', 'ultimate-hit', 'warning', 'danger'].includes(cue)) {
      const gain = this.musicDuck.gain;
      const light = ['hit', 'light2-hit', 'guard'].includes(cue);
      const depth = cue === 'warning' || cue === 'danger' ? .55 : light ? .52 : .28;
      gain.cancelAndHoldAtTime(now); gain.linearRampToValueAtTime(depth, now + .008);
      gain.setValueAtTime(depth, now + (light ? .065 : .13)); gain.linearRampToValueAtTime(1, now + (light ? .28 : .48));
    }
  }
  async setPaused(paused: boolean) {
    this.paused = paused; if (!this.context || this.disposed) return;
    if (paused) await this.context.suspend(); else { await this.context.resume(); this.schedule(); }
  }
  private stopVoices(musicOnly = false) {
    for (const source of musicOnly ? this.musicVoices : this.voices) { try { source.stop(); } catch { /* Stop is idempotent at this boundary. */ } if (!musicOnly) this.musicVoices.delete(source); this.voices.delete(source); }
    if (musicOnly) this.musicVoices.clear(); else this.voices.clear();
  }
  restart(scene: AudioScene = 'combat') { this.stopVoices(); this.lastCue.clear(); this.bar = 0; this.scene = scene; this.nextBar = (this.context?.currentTime ?? 0) + .04; if (this.musicDuck && this.context) { this.musicDuck.gain.cancelScheduledValues(this.context.currentTime); this.musicDuck.gain.value = 1; } this.schedule(); }
  diagnostics() { return { state: this.context?.state ?? 'locked', scene: this.scene, paused: this.paused, activeVoices: this.voices.size, musicVoices: this.musicVoices.size, voiceLimit: 96, dropped: this.dropped, volumes: { ...this.volumes }, unlockFailure: this.unlockFailure, audioSamples: { status: this.samplesLoading ? 'loading' : this.samplesLoaded ? 'ready' : 'not-started', loaded: Object.keys(this.sampleBuffers), failed: [...this.sampleFailures] }, disposed: this.disposed }; }
  /** Recording tap of the actual post-volume/post-limiter mix; never opens a device or changes playback. */
  captureStream(): MediaStream | null {
    if (!this.context || !this.limiter || this.disposed || this.context.state === 'closed') return null;
    if (!this.captureDestination) { this.captureDestination = this.context.createMediaStreamDestination(); this.limiter.connect(this.captureDestination); }
    return this.captureDestination.stream;
  }
  async dispose() { this.disposed = true; if (this.timer) clearInterval(this.timer); this.timer = null; this.stopVoices(); this.sampleBuffers = {}; this.captureDestination?.stream.getTracks().forEach(track => track.stop()); this.captureDestination = null; if (this.context && this.context.state !== 'closed') await this.context.close(); this.buses = null; this.musicDuck = null; this.limiter = null; }
}
export const createGameAudio = () => new GameAudio();

export type AudioGameFrame = { scene: AudioScene; tick: number; paused: boolean; hp: number; bossHp: number; maxBossHp: number; dodgeCount?: number; heavyChargeLevel?: number; enemyTelegraph?: { id: string; time: number; parryable: boolean } | null; combatLog: readonly { tick: number; kind: string; moveId?: string; hit?: boolean; damage?: number; enemyHitId?: string }[]; protocolEvents: readonly { id: number; tick: number; kind: string }[] };
const adapters = new WeakMap<GameAudio, { tick: number; paused: boolean; seen: Set<string>; dodgeCount: number; chargeLevel: number }>();
/** Optional adapter: deduplicates game events and never changes combat state. */
export function syncGameAudio(audio: GameAudio, frame: AudioGameFrame) {
  let state = adapters.get(audio);
  if (!state || frame.tick < state.tick) { state = { tick: frame.tick, paused: frame.paused, seen: new Set(), dodgeCount: frame.dodgeCount ?? 0, chargeLevel: 0 }; adapters.set(audio, state); audio.restart(frame.scene); void audio.setPaused(frame.paused).catch(() => {}); }
  if (state.paused !== frame.paused) { state.paused = frame.paused; void audio.setPaused(frame.paused).catch(() => {}); }
  audio.setScene(frame.scene); audio.setIntensity(Math.max(1 - frame.bossHp / Math.max(1, frame.maxBossHp), 1 - frame.hp / 120)); state.tick = frame.tick;
  if (frame.paused) return;
  const warning = frame.enemyTelegraph;
  if (warning && warning.time > frame.tick && !state.seen.has(`warning:${warning.id}`)) { state.seen.add(`warning:${warning.id}`); audio.play(warning.parryable ? 'warning' : 'danger'); }
  if ((frame.heavyChargeLevel ?? 0) >= 1 && state.chargeLevel < 1) audio.play('charge-ready');
  state.chargeLevel = frame.heavyChargeLevel ?? 0;
  if (frame.dodgeCount !== undefined && frame.dodgeCount > state.dodgeCount) audio.play('dodge');
  state.dodgeCount = frame.dodgeCount ?? state.dodgeCount;
  for (const event of frame.combatLog.slice(-80)) {
    const key = `combat:${event.tick}:${event.kind}:${event.moveId ?? ''}:${event.enemyHitId ?? ''}`; if (state.seen.has(key)) continue; state.seen.add(key);
    if (event.kind === 'impact') audio.play(!event.hit ? 'miss' : event.moveId === 'ultimate' || event.moveId === 'field-ultimate' ? 'ultimate-hit' : ['heavy', 'charged-heavy', 'sweep', 'guard-heavy', 'frost-shatter', 'stagger-punish', 'light3'].includes(event.moveId ?? '') ? event.moveId === 'light3' ? 'light3-hit' : 'heavy-hit' : event.moveId === 'light2' ? 'light2-hit' : 'hit');
    else if (event.kind === 'perfect-dodge') audio.play('dodge');
    else if (event.kind === 'parry' || event.kind === 'guard' || event.kind === 'stagger') audio.play(event.kind);
    else if (event.kind === 'hit') audio.play('hurt');
  }
  for (const event of frame.protocolEvents.slice(-40)) { const key = `protocol:${event.id}:${event.tick}`; if (state.seen.has(key)) continue; state.seen.add(key); if (event.kind === 'proof') audio.play('proof'); else if (event.kind === 'verdict') audio.play('verdict'); else if (event.kind === 'record') audio.play('record'); else if (event.kind === 'veil') audio.play('veil'); }
  if (state.seen.size > 512) state.seen = new Set([...state.seen].slice(-256));
}

/** Uses the same production instruments for an inspectable offline, headless-browser audio render. */
export async function renderAudioPreview(scene: AudioScene = 'combat', seconds = 8): Promise<AudioBuffer> {
  const duration = Math.max(2, Math.min(30, seconds)), context = new OfflineAudioContext(2, Math.ceil(44100 * duration), 44100), mix = context.createGain();
  mix.gain.value = .55; mix.connect(context.destination);
  let start = .02, bar = 0;
  while (start < duration) start += scheduleMusicBar(context, mix, scene, start, .9, bar++);
  for (const [i, cue] of (['hit', 'miss', 'dodge', 'parry', 'guard', 'proof', 'verdict', 'hurt'] as AudioCue[]).entries()) if (.4 + i * .7 < duration) scheduleAudioCue(context, mix, cue, .4 + i * .7, i);
  return context.startRendering();
}
