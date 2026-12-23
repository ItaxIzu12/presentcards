// Card links also work on the address of the app. Recipients get the card page
// there as well, before the app starts.
if (location.hash.startsWith("#c/"))
  location.replace("/card.html" + location.hash);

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
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", "#17171b");
  }
} catch {}
