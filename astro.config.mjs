import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://wireless-fw.com',
  integrations: [
    starlight({
      title: 'Wireless-FW',
      logo: { light: './src/assets/logo-light.svg', dark: './src/assets/logo-dark.svg', alt: '' },
      head: [{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } }],
      description: '用繁體中文記錄無線韌體的實作與除錯，附上封包、波形和程式碼。',
      locales: { root: { label: '繁體中文', lang: 'zh-TW' } },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/LuciferLove06/wireless-fw.github.io' }],
      customCss: [
        '@fontsource-variable/ibm-plex-sans',
        '@fontsource/ibm-plex-mono/400.css',
        '@fontsource/ibm-plex-mono/600.css',
        './src/styles/site.css',
      ],
      components: { Hero: './src/components/HomeHero.astro' },
      // 新增文章：把 .md 放進對應資料夾，側邊欄會自動出現。
      sidebar: [
        { label: '除錯實錄', items: [{ autogenerate: { directory: 'debug' } }] },
        { label: '專案', items: [{ autogenerate: { directory: 'projects' } }] },
        { label: '工具', items: [{ autogenerate: { directory: 'tools' } }] },
      ],
    }),
  ],
});
