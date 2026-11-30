import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

export default defineConfig({
  site: 'https://ontoui.com',
  markdown: {
    rehypePlugins: [rehypeSlug, [rehypeAutolinkHeadings, { behavior: 'wrap' }]],
  },
  integrations: [
    react(),
    starlight({
      title: 'OntoUI',
      favicon: '/icon.svg',
      sidebar: [
        {
          label: 'Overview',
          items: [
            { label: 'Getting Started', slug: 'overview/getting-started' },
            { label: 'AI Skills', slug: 'overview/ai-skills' },
            {
              label: 'LLMs.txt',
              link: '/llms.txt',
              attrs: { target: '_blank', rel: 'noopener' },
            },
          ],
        },
        {
          label: 'Text Editor',
          items: [{ label: 'Overview', slug: 'text-editor/overview' }],
        },
        {
          label: 'Components',
          items: [
            { label: 'Accordion', slug: 'components/accordion' },
            { label: 'Button', slug: 'components/button' },
            { label: 'Callout', slug: 'components/callout' },
            { label: 'Checkbox', slug: 'components/checkbox' },
            { label: 'Chip', slug: 'components/chip' },
            { label: 'Circular Progress', slug: 'components/circularprogress' },
            { label: 'CommandMenu', slug: 'components/commandmenu' },
            { label: 'DataGrid', slug: 'components/datagrid' },
            { label: 'DatePicker', slug: 'components/datepicker' },
            { label: 'Dropdown', slug: 'components/dropdown' },
            { label: 'Kbd', slug: 'components/kbd' },
            { label: 'Modal', slug: 'components/modal' },
            { label: 'NumberField', slug: 'components/numberfield' },
            { label: 'OTP Field', slug: 'components/otpfield' },
            { label: 'Popover', slug: 'components/popover' },
            { label: 'Progress', slug: 'components/progress' },
            { label: 'Radio Group', slug: 'components/radiogroup' },
            { label: 'Select', slug: 'components/select' },
            { label: 'Slider', slug: 'components/slider' },
            { label: 'Sparkline', slug: 'components/sparkline' },
            { label: 'Switch', slug: 'components/switch' },
            { label: 'Tabs', slug: 'components/tabs' },
            { label: 'TextArea', slug: 'components/textarea' },
            { label: 'TextField', slug: 'components/textfield' },
            { label: 'Toast', slug: 'components/toast' },
            { label: 'Tooltip', slug: 'components/tooltip' },
            { label: 'Truncate', slug: 'components/truncate' },
            { label: 'XY Pad', slug: 'components/xypad' },
          ],
        },
      ],
      components: {
        Header: './src/components/SiteHeader.astro',
        Sidebar: './src/components/SiteSidebar.astro',
        MarkdownContent: './src/components/DocsContent.astro',
        ThemeProvider: './src/components/ForceLightTheme.astro',
        ThemeSelect: './src/components/EmptyComponent.astro',
        Pagination: './src/components/EmptyComponent.astro',
      },
      expressiveCode: {
        themes: ['ayu-light'],
      },
      customCss: [
        '@ontoui/react/styles.css',
        '@ontoui/react-text-editor/styles.css',
        './src/styles/common.css',
        './src/styles/anatomy.css',
      ],
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/ontoui/ontoui',
        },
      ],
    }),
  ],
  devToolbar: {
    enabled: false,
  },
});
