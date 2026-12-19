import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    {
      name: 'copy-static-pwa-assets',
      apply: 'build',
      closeBundle() {
        const outputDirectory = resolve(process.cwd(), 'dist');
        mkdirSync(outputDirectory, { recursive: true });

        for (const file of [
          'service-worker.js',
          'manifest.json',
          'icon-192.svg',
          'icon-512.svg',
          'script.js',
          'style.css'
        ]) {
          copyFileSync(resolve(process.cwd(), file), resolve(outputDirectory, file));
        }
      }
    }
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node'
  }
});
