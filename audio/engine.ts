import {
  AudioContext,
  AudioManager,
  type AudioParam,
  type AudioBuffer,
  type AudioBufferSourceNode,
} from "react-native-audio-api";
import { files } from "./files";
import clean from "../assets/audio/clean/manifest.json";
import silent from "../assets/audio/silent/manifest.json";
import type { Settings } from "../core/game";
import card from "../assets/audio/card/manifest.json";
import smoky from "../assets/audio/smoky/manifest.json";
import bop from "../assets/audio/bop/manifest.json";
import block from "../assets/audio/block/manifest.json";
import { musicFiles } from "./musicFiles";
export const packs = { clean, silent, card, smoky, bop, block };
type Pack = keyof typeof packs;
type MusicPack = keyof typeof musicFiles;
function musical(pack: Pack): pack is MusicPack {
  return pack in musicFiles;
}
export function trackNames(pack: Pack) {
  return musical(pack)
    ? Object.keys(musicFiles[pack]).filter((k) => k.startsWith("track"))
    : [];
}
export type Cue = Exclude<keyof typeof files, "demo">;
type Pref = Settings["audio"];
const strengths: Partial<Record<Cue, number>> = {
  tap: 0.1,
  correct: 1,
  wrong: 1.28,
  streak: 1.18,
  best: 1.45,
  level: 1.45,
  unlock: 1.25,
  tick: 0.12,
  finalTick: 0.28,
};
function ramp(
  param: AudioParam,
  value: number,
  time: number,
  duration: number,
) {
  if (typeof param.cancelAndHoldAtTime === "function")
    param.cancelAndHoldAtTime(time);
  else {
    const held = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(held, time);
  }
  param.linearRampToValueAtTime(value, time + duration);
}
function graph(ctx: AudioContext) {
  const master = ctx.createGain(),
    fx = ctx.createGain(),
    music = ctx.createGain(),
    duck = ctx.createGain();
  master.connect(ctx.destination);
  fx.connect(master);
  music.connect(duck);
  const filter = ctx.createBiquadFilter(),
    dry = ctx.createGain(),
    wet = ctx.createGain(),
    shape = ctx.createWaveShaper();
  filter.type = "lowpass";
  filter.frequency.value = 18000;
  wet.gain.value = 0;
  shape.curve = Float32Array.from({ length: 1025 }, (_, i) =>
    Math.tanh((i / 512 - 1) * 3),
  );
  duck.connect(filter);
  filter.connect(dry);
  filter.connect(shape);
  shape.connect(wet);
  dry.connect(master);
  wet.connect(master);
  return { ctx, master, fx, music, duck, filter, dry, wet, shape };
}
type Graph = ReturnType<typeof graph>;
class Engine {
  private g?: Graph;
  private buffers = new Map<string, AudioBuffer>();
  private pref?: Pref;
  private muted = true;
  private quiet = false;
  private background = false;
  private combo = 0;
  private last = -1;
  private lastStrength = 0;
  private session = false;
  private serial = 0;
  private lastTrack = "";
  private previewTimer?: ReturnType<typeof setTimeout>;
  private pressureAmount = 0;
  private previewPack?: Pack;
  private loop?: AudioBufferSourceNode;
  private revision = 0;
  private active = new Set<AudioBufferSourceNode>();
  private fade?: ReturnType<typeof setTimeout>;
  private init() {
    if (this.g) return;
    const ctx = new AudioContext();
    this.g = graph(ctx);
    this.g.master.gain.value = 0;
    const generation = this.revision;
    for (const [key, asset] of Object.entries(files)) {
      const input = asset instanceof Uint8Array ? asset.slice().buffer : asset;
      ctx
        .decodeAudioData(input)
        .then((b) => {
          if (this.revision === generation) this.buffers.set(key, b);
        })
        .catch(() => {});
    }
  }
  private loadEffects(pack: Pack) {
    if (!musical(pack) || !this.g) return;
    const revision = this.revision;
    for (const [name, asset] of Object.entries(musicFiles[pack])) {
      if (name.startsWith("track") || this.buffers.has(pack + name)) continue;
      this.g.ctx
        .decodeAudioData(
          asset instanceof Uint8Array ? asset.slice().buffer : asset,
        )
        .then((b) => {
          if (revision === this.revision) this.buffers.set(pack + name, b);
        })
        .catch(() => {});
    }
  }
  configure(p: Pref, quiet: boolean) {
    const resume =
      this.muted ||
      p.pack !== this.pref?.pack ||
      (!this.pref?.musicOn && p.musicOn);
    if (this.pref?.pack !== p.pack || !p.musicOn) this.stopMusic();
    const changed = this.pref?.mix !== p.mix || this.muted;
    this.quiet = quiet;
    this.pref = p;
    this.muted = quiet || p.pack === "silent" || !p.master;
    try {
      if (this.muted || this.background) {
        this.silence();
        return;
      }
      if (changed || !this.g) {
        AudioManager.setSystemOptions({
          ios: {
            category: "playback",
            options: p.mix ? ["mixWithOthers"] : [],
          },
        });
        AudioManager.observeAudioInterruptions(!p.mix);
      }
      this.init();
      this.loadEffects(p.pack);
      if (this.session && resume) void this.startTrack(p.pack, false);
      const g = this.g!,
        t = g.ctx.currentTime;
      clearTimeout(this.fade);
      if (g.ctx.state === "suspended") void g.ctx.resume().catch(() => {});
      ramp(g.master.gain, p.master / 100, t, 0.025);
      ramp(g.fx.gain, p.effectsOn ? p.effects / 100 : 0, t, 0.018);
      ramp(g.music.gain, p.musicOn ? p.music / 100 : 0, t, 0.03);
    } catch {
      this.silence();
    }
  }
  private silence() {
    const g = this.g;
    if (!g) return;
    try {
      AudioManager.observeAudioInterruptions(false);
    } catch {}
    try {
      const t = g.ctx.currentTime;
      ramp(g.master.gain, 0, t, 0.012);
      this.stopMusic();
      for (const a of this.active) a.stop(t + 0.014);
      this.active.clear();
      clearTimeout(this.fade);
      this.fade = setTimeout(() => {
        if (this.muted || this.background) void g.ctx.suspend().catch(() => {});
      }, 30);
    } catch {}
  }
  foreground(on: boolean) {
    this.background = !on;
    if (!on) this.muted = true;
    if (!on) this.silence();
    else if (this.pref) this.configure(this.pref, this.quiet);
  }
  begin() {
    this.session = true;
    if (this.pref) void this.startTrack(this.pref.pack, false);
  }
  private async startTrack(pack: Pack, preview: boolean, which?: string) {
    const g = this.g,
      p = this.pref;
    if (
      !musical(pack) ||
      !g ||
      !p ||
      !p.musicOn ||
      !p.music ||
      this.muted ||
      this.background
    )
      return;
    this.stopMusic();
    const token = this.serial;
    const tracks = trackNames(pack);
    if (!tracks.length) return;
    const picks = tracks.filter((k) => pack + k !== this.lastTrack);
    const key =
      which ??
      (p.shuffle && picks.length
        ? picks[Math.floor(Math.random() * picks.length)]
        : (tracks[p.track ?? 0] ?? tracks[0]));
    const assets: Record<string, any> = musicFiles[pack];
    for (const candidate of [key, ...tracks.filter((k) => k !== key)]) {
      try {
        if (token !== this.serial) return;
        const asset = assets[candidate];
        const buffer = await g.ctx.decodeAudioData(
          asset instanceof Uint8Array ? asset.slice().buffer : asset,
        );
        if (
          token !== this.serial ||
          this.muted ||
          this.background ||
          (!preview && !this.session)
        )
          return;
        const t = g.ctx.currentTime,
          src = g.ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.connect(g.music);
        const points = packs[pack].loopPoints[tracks.indexOf(candidate)];
        if (
          points &&
          typeof points[0] === "number" &&
          typeof points[1] === "number" &&
          points[1] > points[0] &&
          points[1] <= buffer.duration
        ) {
          src.loopStart = points[0];
          src.loopEnd = points[1];
        }
        g.music.gain.cancelScheduledValues(t);
        g.music.gain.setValueAtTime(0, t);
        g.music.gain.linearRampToValueAtTime(p.music / 100, t + 0.18);
        src.start(t);
        this.loop = src;
        this.last = -1;
        if (preview) {
          this.previewPack = pack;
          this.previewTimer = setTimeout(() => this.stopMusic(), 6000);
        } else this.lastTrack = pack + candidate;
        return;
      } catch {}
    }
  }
  preview(pack: Pack, index = 0) {
    void this.startTrack(pack, true, trackNames(pack)[index]);
  }
  pressure(seconds: number) {
    const g = this.g,
      loop = this.loop;
    this.pressureAmount =
      this.pref?.pressure && this.pref?.intensity
        ? (Math.max(0, Math.min(1, (11 - seconds) / 10)) *
            this.pref.intensity) /
          100
        : 0;
    if (!loop || !g || this.background || this.muted) return;
    const t = g.ctx.currentTime;
    ramp(g.filter.frequency, 18000 - 9000 * this.pressureAmount, t, 0.18);
    ramp(loop.playbackRate, 1 + 0.045 * this.pressureAmount, t, 0.18);
  }
  end() {
    this.session = false;
    this.stopMusic();
    this.pressureAmount = 0;
  }
  reset() {
    this.combo = 0;
    this.stopMusic();
  }
  stopMusic() {
    this.serial++;
    this.previewPack = undefined;
    clearTimeout(this.previewTimer);
    const loop = this.loop;
    this.loop = undefined;
    if (!loop || !this.g) return;
    const t = this.g.ctx.currentTime;
    ramp(this.g.music.gain, 0, t, 0.04);
    loop.stop(t + 0.045);
  }
  demo() {
    const g = this.g,
      p = this.pref,
      b = this.buffers.get("demo");
    if (!g || !b || !p || !p.musicOn || this.background || this.muted)
      return false;
    try {
      if (this.loop) {
        this.stopMusic();
        return false;
      }
      void g.ctx.resume().catch(() => {});
      const src = g.ctx.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.connect(g.music);
      const t = g.ctx.currentTime;
      g.music.gain.cancelScheduledValues(t);
      g.music.gain.setValueAtTime(0, t);
      g.music.gain.linearRampToValueAtTime(p.music / 100, t + 0.09);
      src.start(t);
      this.loop = src;
      this.last = -1;
      return true;
    } catch {
      return false;
    }
  }
  private react(cue: Cue, g: Graph, p: Pref) {
    const loop = this.loop;
    if (!loop) return;
    const t = g.ctx.currentTime,
      k = ((strengths[cue] ?? 0.5) * p.intensity) / 100;
    if (!k || (t - this.last < 0.085 && k <= this.lastStrength)) return;
    this.last = t;
    this.lastStrength = k;
    const d = packs[this.previewPack ?? p.pack].ducking;
    const release = t + 0.03 + (d.releaseMs / 1000) * (k > 1.3 ? 1.75 : 1);
    const pulse = (param: AudioParam, low: number, base: number) => {
      ramp(param, low, t, 0.03);
      param.linearRampToValueAtTime(base, release);
    };
    pulse(g.duck.gain, Math.max(0.08, 1 - d.depth * k), 1);
    pulse(
      g.filter.frequency,
      18000 * Math.pow(d.cutoff / 18000, k),
      18000 - 9000 * this.pressureAmount,
    );
    pulse(g.wet.gain, d.distortion * k, 0);
    pulse(g.dry.gain, 1 - d.distortion * k, 1);
    if (cue === "wrong")
      pulse(loop.playbackRate, 1 - 0.085 * k, 1 + 0.045 * this.pressureAmount);
  }
  play(cue: Cue, preview = false) {
    if (cue === "wrong") this.combo = 0;
    const step = cue === "correct" && !preview ? Math.min(7, this.combo++) : 0;
    const g = this.g,
      p = this.pref,
      b =
        this.buffers.get((this.previewPack ?? p?.pack) + cue) ??
        this.buffers.get(cue);
    if (
      !g ||
      !p ||
      this.muted ||
      this.background ||
      !p.effectsOn ||
      !p.effects ||
      !b
    )
      return;
    try {
      if (g.ctx.state !== "running") void g.ctx.resume().catch(() => {});
      const src = g.ctx.createBufferSource();
      src.buffer = b;
      src.playbackRate.value =
        cue === "tap"
          ? 0.955 + Math.random() * 0.09
          : 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][step] / 12);
      src.connect(g.fx);
      this.active.add(src);
      src.onended = () => {
        this.active.delete(src);
        src.disconnect();
      };

      src.start();
      this.react(cue, g, p);
      if (!preview && cue === "correct" && this.combo % 10 === 0)
        this.play("streak");
    } catch {}
  }
  dispose() {
    this.end();
    clearTimeout(this.fade);
    this.revision++;
    void this.g?.ctx.close().catch(() => {});
    this.g = undefined;
    this.loop = undefined;
    this.active.clear();
    this.buffers.clear();
  }
}
export const sound = new Engine();
