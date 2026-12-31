const media = matchMedia('(prefers-color-scheme: dark)');
const key = 'pi-ui-theme';
const paths = {
  dark: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
  light: '<path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a6.6 6.6 0 0 0 10.7 10.7Z"/>',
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
      stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[theme]}</svg>`;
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
  const followSystem = () => { if (preference === 'system') render(); };
  if (media.addEventListener) media.addEventListener('change', followSystem);
  else media.addListener(followSystem);
  button.onclick = () => set(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  render();
  return { get: () => preference, set, refresh: render };
}
