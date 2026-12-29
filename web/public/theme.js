// Card links also work on the address of the app. Recipients get the card page
// there as well, before the app starts.
if (location.hash.startsWith("#c/"))
  location.replace("/card.html" + location.hash);

// The start page is for visitors. Where someone has signed in before, or the
// address leads somewhere else, only the app is shown. The same rule is in
// main.ts, which takes over once it runs.
try {
  const parts = ["#start", "#demo", "#ablauf", "#anlaesse", "#funktionen", "#fragen", "#konto"];
  if (location.hash ? !parts.includes(location.hash) : localStorage.getItem("known") || localStorage.getItem("push"))
    document.documentElement.classList.add("pc-app");
} catch {}

// Loaded before the stylesheet and app.js: sets the saved light/dark mode
// on <html> before the first paint, so the page does not flash white
// while the app starts. External file because the CSP allows no inline script.
try {
  const mode = localStorage.getItem("pc-mode");
  if (
    mode === "dark" ||
    (!mode && matchMedia("(prefers-color-scheme: dark)").matches)
  ) {
    document.documentElement.classList.add("pc-dark");
  }
  // The browser's own bar continues the top of the page, see paintBar() in main.ts.
  const root = document.documentElement.classList;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      root.contains("pc-app")
        ? root.contains("pc-dark") ? "#17171b" : "#f5f5f3"
        : root.contains("pc-dark") ? "#4a1f2c" : "#f2c9c3",
    );
} catch {}
