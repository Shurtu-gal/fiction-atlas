import { fileURLToPath } from 'node:url';
import { defineConfig, normalizePath } from 'vite';

// Local originals and temporary contact sheets are both private.
const privateFolders = [
  './research',
  './.review',
  './.comparison',
  './references/images',
  './.superpowers',
].flatMap((path) => {
  const folder = normalizePath(fileURLToPath(new URL(path, import.meta.url)));
  return [folder, folder + '/**'];
});

export default defineConfig({
  server: {
    fs: {
      // Keep Vite's default exclusions when adding the private root archive.
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
        ...privateFolders,
      ],
    },
    watch: { ignored: privateFolders },
  },
});
