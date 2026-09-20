import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        /**
         * Split the vendor code so a waiter's tablet is not re-downloading two
         * UI kits on every deploy. The app code changes constantly; these do
         * not, so they stay in the browser cache between releases.
         */
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
          mantine: [
            '@mantine/core',
            '@mantine/hooks',
            '@mantine/form',
            '@mantine/modals',
            '@mantine/notifications',
            '@tabler/icons-react',
          ],
          data: ['@tanstack/react-query', 'axios', 'zustand', 'socket.io-client'],
          i18n: ['i18next', 'react-i18next'],
        },
      },
    },
  },
})
