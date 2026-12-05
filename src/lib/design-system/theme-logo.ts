/** Keep the wordmark in sync with the theme selected on the document. */
export function themeLogo(node: HTMLImageElement) {
  const root = document.documentElement;
  const lightLogo = node.getAttribute('src') ?? '/logo.png';

  // The brand-pack wordmark has a reversed (white letters) variant; legacy PNGs keep their dark PNG.
  const darkLogo = lightLogo.endsWith('/logo-wordmark.svg') ? '/logo-wordmark-reversed.svg' : '/logo-dark.png';
  const darkThemes = ['dark', 'monokai'];
  function updateLogo() {
    const theme = root.dataset.theme;
    node.setAttribute('src', darkThemes.includes(theme ?? '') ? darkLogo : lightLogo);
  }

  updateLogo();
  const observer = new MutationObserver(updateLogo);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    destroy() {
      observer.disconnect();
    },
  };
}
