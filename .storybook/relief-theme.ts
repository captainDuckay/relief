import { create } from 'storybook/theming';

/** Storybook's own chrome, in the Relief palette. */
export const reliefTheme = create({
  base: 'light',
  brandTitle: 'Relief · every pixel is a place',
  brandTarget: '_self',
  colorPrimary: '#5b4f9c',
  colorSecondary: '#6a5bb5',
  appBg: '#eeebf6',
  appContentBg: '#f7f5fb',
  appPreviewBg: '#6c62a6',
  appBorderColor: '#d3cde6',
  appBorderRadius: 6,
  textColor: '#2b2546',
  textMutedColor: '#6b6488',
  textInverseColor: '#f7f5fb',
  barBg: '#f7f5fb',
  barTextColor: '#5f5784',
  barSelectedColor: '#5b4f9c',
  barHoverColor: '#5b4f9c',
  inputBg: '#ffffff',
  inputBorder: '#d3cde6',
  inputTextColor: '#2b2546',
  inputBorderRadius: 4,
  fontBase: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  fontCode: 'ui-monospace, "SF Mono", Menlo, monospace',
});
