// Applies the saved theme before the first paint, so dark mode does not flash light.
try {
  if (localStorage.getItem("ecoShopTheme") === "true") document.documentElement.classList.add("dark-mode");
} catch {
  // Storage blocked: the light theme is used.
}
