const media = matchMedia('(prefers-color-scheme: dark)');
const key = 'pi-ui-theme';
const paths = {
  dark: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',
  light: '<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/>',
};

export function themeControl(button, onChange = () => {}) {
  let preference = 'system';
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'dark' || saved === 'light') preference = saved;
  } catch {}
  function render() {
    const theme = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.theme = theme;
    const french = document.documentElement.lang === 'fr';
    button.title = theme === 'dark'
      ? (french ? 'Activer Brume' : 'Switch to Brume')
      : (french ? 'Activer Obsidienne' : 'Switch to Obsidienne');
    button.setAttribute('aria-label', button.title);
    button.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" aria-hidden="true">${paths[theme]}</svg>`;
    onChange(theme);
  }
  function set(value) {
    preference = value;
    try {
      if (value === 'system') localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {}
    render();
  }
  media.addEventListener('change', () => { if (preference === 'system') render(); });
  button.onclick = () => set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  render();
  return { get: () => preference, set, refresh: render };
}
