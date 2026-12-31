(() => {
  let saved;
  try { saved = localStorage.getItem("pi-ui-theme"); } catch {}
  const osTheme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = saved === "dark" || saved === "light" ? saved : osTheme;
})();
