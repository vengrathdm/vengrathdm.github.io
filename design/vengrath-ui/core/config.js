const cfg = {
  themeBase: SCRIPT_URL ? SCRIPT_URL.replace(/[^/]*$/, '') + 'themes/' : 'themes/',
  defaultTheme: THEMES.length ? THEMES[0].id : null,
  fonts: true,          // inject the Google Fonts <link> each theme needs into <head>
  hashLinks: 'block',   // 'block': in-specimen href="#…" links never change the host page URL; 'allow': leave them alone
};
