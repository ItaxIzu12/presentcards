import { build } from "esbuild";
import { transformFileAsync } from "@babel/core";
import linker from "@angular/compiler-cli/linker/babel";
await build({
  entryPoints: ["out/main.js"],
  bundle: true,
  minify: true,
  outfile: "dist/app.js",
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
import { copyFileSync as copy } from "node:fs";
for (const [pkg, font] of [
  ["@fontsource-variable", "fraunces"],
  ["@fontsource-variable", "dm-sans"],
  ["@fontsource", "great-vibes"],
]) {
  const base = "node_modules/" + pkg + "/" + font + "/";
  copy(
    base +
      "files/" +
      font +
      "-latin-" +
      (font === "great-vibes" ? "400" : "wght") +
      "-normal.woff2",
    "dist/" + font + ".woff2",
  );
  copy(base + "LICENSE", "dist/" + font + "-license.txt");
}
copy("node_modules/lucide-static/LICENSE", "dist/lucide-license.txt");
for (const icon of "users-round user-round download house calendar-days bell mail-open moon sun send eye pencil log-out plus search cake check chevron-left chevron-right x bell-off chevron-down refresh-cw trash-2 circle-check circle-alert".split(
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
