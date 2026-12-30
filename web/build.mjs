import "./check-texts.mjs";
import "./check-notices.mjs";
import "./check-files.mjs";
import "./check-site.mjs";
import { build } from "esbuild";
import { transformFileAsync } from "@babel/core";
import linker from "@angular/compiler-cli/linker/babel";
const { metafile } = await build({
  // Two pages, two bundles: the app and the card recipients open.
  entryPoints: { app: "out/main.js", card: "out/card.js" },
  bundle: true,
  minify: true,
  // Modules are always UTF-8. Escaped, every Chinese character takes twice the room.
  charset: "utf8",
  outdir: "dist",
  metafile: true,
  define: { ngDevMode: "false" },
  plugins: [
    {
      name: "angular",
      setup(builder) {
        builder.onLoad({ filter: /@angular\/.*\.mjs$/ }, async ({ path }) => {
          const result = await transformFileAsync(path, {
            plugins: [linker],
            configFile: false,
            babelrc: false,
            compact: true,
          });
          return { contents: result.code, loader: "js" };
        });
      },
    },
  ],
});
// Recipients must not load anything of the account side. A new module for the
// card page is added here on purpose or not at all.
const cardModules = ["card", "app/public-card", "app/opening", "app/greeting", "app/birthday-words", "app/ink", "app/scene", "app/effects", "app/artwork/kit", "app/artwork/motion", "app/artwork/birthdays", "app/artwork/festive", "app/artwork/life", "app/artwork/world", "app/artwork/grand", "app/designs", "app/dates", "app/occasion-cards", "app/languages", "app/world-words", "app/page-words"];
const extra = Object.keys(metafile.outputs["dist/card.js"].inputs).filter(
  (path) =>
    path.startsWith("out/")
      ? !cardModules.includes(path.slice(4, -3))
      : path.includes("@angular/forms"),
);
if (extra.length) throw Error("Nicht für die Kartenseite vorgesehen: " + extra.join(", "));
import { copyFileSync as copy } from "node:fs";
for (const [pkg, font] of [
  ["@fontsource-variable", "fraunces"],
  ["@fontsource-variable", "dm-sans"],
  ["@fontsource", "great-vibes"],
  ["@fontsource", "caveat"],
  ["@fontsource", "sacramento"],
]) {
  const base = "node_modules/" + pkg + "/" + font + "/";
  const weight = pkg === "@fontsource" ? "400" : "wght";
  copy(`${base}files/${font}-latin-${weight}-normal.woff2`, `dist/${font}.woff2`);
  // For names such as Šárka, Łukasz or Ayşe. Loaded only where one appears.
  copy(`${base}files/${font}-latin-ext-${weight}-normal.woff2`, `dist/${font}-ext.woff2`);
  copy(base + "LICENSE", "dist/" + font + "-license.txt");
}
copy("node_modules/lucide-static/LICENSE", "dist/lucide-license.txt");
for (const icon of "calendar-heart users-round user-round download house calendar-days bell mail-open moon sun send eye pencil log-out plus search cake check chevron-left chevron-right x bell-off chevron-down refresh-cw trash-2 ellipsis circle-check circle-alert".split(
  " ",
))
  copy(
    "node_modules/lucide-static/icons/" + icon + ".svg",
    "dist/" + icon + ".svg",
  );

// Styles live in styles/ split by area and are joined in file-name order
// into one stylesheet, so the cascade stays exactly as written and the page
// still loads a single file.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
writeFileSync(
  "dist/style.css",
  readdirSync("styles")
    .filter((f) => f.endsWith(".css"))
    .sort()
    .map((f) => readFileSync("styles/" + f, "utf8"))
    .join(""),
);
