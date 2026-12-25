import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';

const archive = normalizePath(fileURLToPath(new URL('./research', import.meta.url)));

export default defineConfig({
  server: {
    fs: {
      // Keep Vite's default exclusions when adding the private root archive.
      deny: [
        '.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml',
        '**/.git/**', archive, archive + '/**',
      ],
    },
    watch: { ignored: [archive + '/**'] },
  },
});
