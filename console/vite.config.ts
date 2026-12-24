import { defineConfig } from 'vite';

/** The console preview builds on its own, so the live page in the folder above doesn't change until it's approved. */
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0, emptyOutDir: true, modulePreload: { polyfill: false } } });
