import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Strip legacy .woff and .ttf fallbacks from katex.min.css so only compact .woff2
 * font files are base64-inlined into the offline single-file HTML bundle.
 */
function katexWoff2Only(): Plugin {
  return {
    name: 'katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (id.includes('katex') && id.endsWith('.css')) {
        const cleaned = code.replace(
          /,url\(fonts\/[^)]+\.(woff|ttf)\) format\("(woff|truetype)"\)/g,
          ''
        );
        return { code: cleaned, map: null };
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [katexWoff2Only(), react(), tailwindcss(), viteSingleFile()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    outDir: 'dist',
    emptyOutDir: true,
  },
});
