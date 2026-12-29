import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  server: {
    port: 5173,
    open: '/src/portal.html'
  },
  plugins: [
    {
      name: 'giatui-dev-transform',
      transformIndexHtml(html, ctx) {
        if (!ctx.server) return html;
        return html
          .replace('<!-- @BOOTLOADER -->', '<script src="/src/js/bootloader.js"></script>')
          .replace('<!-- @STYLES -->', '<link rel="stylesheet" href="/src/styles/app.css" />')
          .replace('<!-- @MAIN_SCRIPT -->', '<script type="module" src="/src/js/main.js"></script>');
      }
    }
  ]
});
