const fs = require("node:fs");
const catalog = {
  card: ["Card Table", 83, 0.76, 740, 0.28, 390],
  smoky: ["Smoky Jazz", 94, 0.53, 1350, 0.09, 365],
  bop: ["Fast Bop", 174, 0.63, 980, 0.13, 245],
  block: ["Blocky", 68, 0.37, 1700, 0.055, 410],
};
const sr = 24000,
  tau = 2 * Math.PI;
const frequency = (n) => 440 * 2 ** ((n - 69) / 12);
function pcm(samples, rate) {
  const out = Buffer.alloc(44 + 2 * samples.length);
  out.write("RIFF");
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(2 * rate, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(out.length - 44, 40);
  for (let i = 0; i < samples.length; i++)
    out.writeInt16LE(Math.round(Math.tanh(samples[i]) * 29800), 44 + i * 2);
  return out;
}
function track(id, bpm, variation) {
  const count = id === "bop" ? 32 : 16;
  const length = Math.round(((sr * 60) / bpm) * count),
    beat = length / count;
  const data = new Float32Array(length);
  let seed = variation + 93;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  function note(at, len, midi, amp, type) {
    const start = Math.round(at * beat),
      freq = frequency(midi),
      n = Math.floor(beat * len);
    let prev = 0,
      phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr,
        x = i / n,
        index = (start + i) % length;
      phase +=
        ((tau * freq) / sr) *
        (id === "card"
          ? 1 +
            0.005 * Math.sin((6 * tau * index) / length) +
            0.002 * Math.sin((37 * tau * index) / length)
          : 1);
      const envelope =
        Math.min(1, t * (type === "pad" ? 5 : 230)) * Math.min(1, (1 - x) * 10);
      let s = 0;
      if (type === "ride" || type === "brush") {
        const noise = random();
        s =
          (noise - prev) * 0.46 +
          (type === "ride" ? 0.23 * Math.sin(phase * 7.3) : 0);
        prev = noise;
      } else if (type === "kick")
        s = Math.sin(340 * t + 5 * (1 - Math.exp(-90 * t)));
      else if (type === "bass")
        s =
          Math.sin(phase) +
          0.27 * Math.sin(phase * 2) +
          0.12 * Math.sin(phase * 3);
      else
        s =
          Math.sin(phase) +
          0.33 * Math.sin(phase * 2.002) +
          0.18 * Math.sin(phase * 3.009) * Math.exp(-6 * t) +
          0.08 * Math.sin(phase * 5.012) * Math.exp(-12 * t);
      data[index] +=
        s *
        amp *
        envelope *
        Math.exp(-(type === "pad" ? 1.4 : type === "bass" ? 2 : 4) * x);
    }
  }
  const voicings = [
    [38, 53, 60, 64, 69],
    [43, 53, 59, 64, 69],
    [36, 52, 59, 62, 67],
    [45, 55, 60, 64, 71],
    [41, 52, 57, 60, 67],
    [40, 50, 56, 59, 65],
    [45, 55, 60, 64, 71],
    [43, 53, 59, 62, 69],
  ];
  const offset = variation ? 4 : 0;
  const shift = id === "card" ? -2 : id === "smoky" ? 3 : id === "bop" ? 1 : 5;
  for (let bar = 0; bar < count / 4; bar++) {
    const chord = voicings[(bar + offset) % 8].map((n) => n + shift),
      at = bar * 4;
    if (id === "block") {
      chord
        .slice(0, 4)
        .forEach((m, i) => note(at + i * 0.09, 6, m, 0.069, "pad"));
      note(at + 0.3, 4, chord[4], 0.14, "piano");
      if (bar % 2 === 0) note(at + 2.5, 3.8, chord[3] + 12, 0.113, "piano");
      continue;
    }
    const fast = id === "bop";
    for (let i = 0; i < 4; i++) {
      const root = chord[0];
      note(
        at + i,
        0.97,
        [
          root,
          root + (bar % 2 ? 4 : 3),
          root + 7,
          voicings[(bar + offset + 1) % 8][0] + shift + 1,
        ][i],
        fast ? 0.22 : i % 2 ? 0.095 : 0.18,
        "bass",
      );
      note(at + i, 0.68, 87, fast ? 0.089 : 0.039, "ride");
      if (i % 2) note(at + i + 0.657, 0.35, 82, fast ? 0.075 : 0.043, "ride");
      if (i % 2) note(at + i, 0.75, 61, id === "smoky" ? 0.14 : 0.081, "brush");
      else note(at + i, 0.52, 36, 0.145, "kick");
    }
    for (const t of [0, 2.66])
      chord
        .slice(1)
        .forEach((m, i) =>
          note(at + t + i * 0.018, t ? 1.15 : 2.3, m, 0.068, "keys"),
        );
    const melody = variation ? [3, 4, 2, 1, 2, 4] : [4, 3, 2, 3, 1, 2];
    [0.66, 1, 1.66, 2, 3, 3.66].forEach((t, i) => {
      if (!fast && (i === 2 || i === 4 || (bar % 2 && i === 0))) return;
      note(
        at + t,
        fast ? 0.72 : 1.45,
        chord[melody[(i + bar) % 6]] + 12,
        fast ? 0.103 : 0.086,
        "lead",
      );
    });
  }
  const mix = data.map(
    (v, i) =>
      v +
      0.19 * data[(i + length - Math.floor(sr * 0.129)) % length] +
      0.11 * data[(i + length - Math.floor(sr * 0.233)) % length],
  );
  return pcm(mix, sr);
}
const index = {};
const events = require("../assets/audio/clean/manifest.json").events;
for (const [
  id,
  [name, bpm, depth, cutoff, distortion, releaseMs],
] of Object.entries(catalog)) {
  const root = "assets/audio/" + id;
  fs.mkdirSync(root + "/generated", { recursive: true });
  const resources = {};
  const pick = (stem, generated) => {
    const file = [stem + ".ogg", stem + ".wav", generated].find(
      (x) => x && fs.existsSync(root + "/" + x),
    );
    if (file) resources[stem] = "../" + root + "/" + file;
    return file;
  };
  const map = {};
  for (const [event, file] of Object.entries(events)) {
    const original = fs.readFileSync("assets/audio/clean/" + file);
    const scale = { card: 0.72, smoky: 0.84, bop: 1.28, block: 0.62 }[id];
    const s = new Float32Array(Math.floor((original.length - 44) / 2 / scale));
    for (let i = 0; i < s.length; i++) {
      const dry = original.readInt16LE(44 + 2 * Math.floor(i * scale)) / 32768;
      const transient =
        Math.sin(i * (id === "card" ? 0.4 : 0.15)) * Math.exp(-i / 160) * 0.18;
      s[i] =
        id === "block"
          ? Math.round(dry * 12) / 12
          : id === "card"
            ? dry + transient
            : id === "bop"
              ? dry * 1.3 + transient * 0.52
              : dry * 0.65;
    }
    fs.writeFileSync(root + "/generated/" + file, pcm(s, 44100));
    map[event] = pick(event, "generated/" + file);
  }
  const tracks = [];
  for (let i = 0; i < 2; i++) {
    const stem = "track" + (i + 1),
      generated = "generated/" + stem + ".wav";
    fs.writeFileSync(root + "/" + generated, track(id, bpm, i));
    tracks.push(pick(stem, generated));
  }
  for (let i = 3; i <= 10; i++) {
    const file = pick("track" + i);
    if (file) tracks.push(file);
  }
  const manifest = {
    name,
    bpm,
    events: map,
    tracks,
    loopPoints: tracks.map(() => [0, "end"]),
    ducking: { depth, cutoff, distortion, releaseMs },
  };
  fs.writeFileSync(
    root + "/manifest.json",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  index[id] = resources;
}
const definitions = Object.entries(index).map(
  ([id, files]) =>
    id +
    ":{" +
    Object.entries(files)
      .map(([k, v]) => k + ":require(" + JSON.stringify(v) + ")")
      .join(",\n") +
    "}",
);
fs.writeFileSync(
  "audio/musicFiles.ts",
  "// Generated by scripts/music.cjs\nexport const musicFiles={" +
    definitions.join(",\n") +
    "}\n",
);
