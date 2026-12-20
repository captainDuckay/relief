import { defineMain } from '@storybook/angular-vite/node';
import remarkGfm from 'remark-gfm';

export default defineMain({
  stories: [
    { directory: '../src/brand', titlePrefix: 'Brand', files: '**/*.@(mdx|stories.ts)' },
    { directory: '../src/app', titlePrefix: 'Pages', files: '**/*.stories.ts' },
    { directory: '../src/lib/relief', titlePrefix: 'Components', files: '**/*.stories.ts' },
  ],
  addons: [
    '@chromatic-com/storybook',
    '@storybook/addon-vitest',
    '@storybook/addon-a11y',
    {
      // Tables in the brand guide need GitHub-flavoured Markdown.
      name: '@storybook/addon-docs',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
  framework: '@storybook/angular-vite',
});
