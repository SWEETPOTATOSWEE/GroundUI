(() => {
  try {
    [
      "colors-light",
      "colors-dark",
      "colors-default-light",
      "colors-default-dark",
    ].forEach((key) => window.localStorage.removeItem(key));

    const stored = window.localStorage.getItem("app-theme-mode");
    const mode = stored === "light" ? "light" : "dark";
    const isDark = mode === "dark";
    const root = document.documentElement;
    root.classList.toggle("dark", isDark);
    if (document.body) document.body.classList.remove("dark");
    root.style.colorScheme = isDark ? "dark" : "light";
  } catch {}
})();
