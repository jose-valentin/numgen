// Generate the WebView entry page without nested APK asset paths.
const fs = require("node:fs"),
  path = require("node:path");
const fonts = path.resolve(__dirname, "../../assets/fonts");
const css = fs
  .readdirSync(fonts)
  .filter((name) => name.endsWith(".ttf"))
  .map((name) => {
    const data = fs.readFileSync(path.join(fonts, name)).toString("base64");
    return `@font-face{font-family:"${name.slice(0, -4)}";src:url(data:font/ttf;base64,${data}) format("truetype");font-display:swap}`;
  })
  .join("");
fs.writeFileSync(
  process.argv[2],
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${css}html,body,#root{margin:0;height:100%;display:flex;flex-direction:column;background:#111315}*{touch-action:manipulation}</style><div id="root"></div><script src="main.js"></script>`,
);
