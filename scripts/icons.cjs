const fs = require("node:fs"),
  z = require("node:zlib");
function word(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(name, data) {
  const payload = Buffer.concat([Buffer.from(name), data]);
  return Buffer.concat([word(data.length), payload, word(z.crc32(payload))]);
}
function render(name, n, layer = false, round = false) {
  const pixels = Buffer.alloc(n * (4 * n + 1));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n - 0.5,
        v = (y + 0.5) / n - 0.5,
        s = layer ? 0.78 : 1;
      const r = Math.hypot(u / 0.21, v / 0.316) / s;
      const line = Math.max(
        Math.abs(u + 0.65 * v) / 1.19 - 0.024 * s,
        Math.hypot(u, v) - 0.359 * s,
      );
      const edge = Math.min(Math.max(r - 1, 0.765 - r) * 0.24 * s, line);
      const coverage = (t) => Math.min(1, Math.max(0, 0.5 - n * t));
      const f = coverage(edge),
        i = y * (4 * n + 1) + 4 * x + 1;
      const a = coverage(
        Math.hypot(
          Math.max(0, Math.abs(u) - 0.28),
          Math.max(0, Math.abs(v) - 0.28),
        ) - 0.22,
      );
      [41, 42, 46].forEach(
        (c, k) => (pixels[i + k] = Math.round(layer ? 245 : c + (245 - c) * f)),
      );
      pixels[i + 3] = Math.round(255 * (layer ? f : round ? a : 1));
    }
  fs.writeFileSync(
    "assets/" + name + ".png",
    Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      chunk(
        "IHDR",
        Buffer.concat([word(n), word(n), Buffer.from([8, 6, 0, 0, 0])]),
      ),
      chunk("IDAT", z.deflateSync(pixels)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
// OS masks the full-bleed master. Native builds derive launcher density variants.
render("icon", 1024);
render("foreground", 1024, true);
render("mono", 1024, true);
for (const n of [48, 72, 96, 144, 192, 512])
  render("rounded-" + n, n, false, true);
