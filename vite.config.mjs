import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import linkPreview from './lib/link-preview.js';

// On static hosts (Vercel) there is no server to fill in the link preview, so do it while building
// when the site's address is known: PUBLIC_URL, or the address Vercel gives the build.
// Otherwise the placeholders stay and server.js fills them in for each request.
function linkPreviewAtBuild() {
  return {
    name: 'link-preview-at-build',
    apply: 'build',
    transformIndexHtml(html) {
      const origin = linkPreview.originFromEnv();
      return origin ? linkPreview.fillPreview(html, { origin }) : html;
    },
  };
}

export default defineConfig({
  plugins: [react(), linkPreviewAtBuild()],
  build: { outDir: 'dist', emptyOutDir: true },
});
