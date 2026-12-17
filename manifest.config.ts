import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'KaamKit',
  description: 'Your everyday developer toolkit.',
  version: '1.0.0',
  options_ui: {
    page: 'src/workspace/index.html',
    open_in_tab: true,
  },
  action: {
    default_popup: 'src/popup/index.html',
    default_title: 'KaamKit',
    default_icon: {
      '16': 'icons/icon16.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png',
    },
  },
  icons: {
    '16': 'icons/icon16.png',
    '48': 'icons/icon48.png',
    '128': 'icons/icon128.png',
  },
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  permissions: [
    'activeTab',
    'scripting',
    'cookies',
    'downloads',
    'storage',
    'tabs',
  ],
  host_permissions: ['<all_urls>'],
})
