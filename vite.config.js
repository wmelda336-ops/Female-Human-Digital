import { defineConfig } from 'vite';

export default defineConfig({
  // GitHub Pages hosts this project under /Female-Human-Digital/.
  // Keep the normal root path for local development.
  base: process.env.GITHUB_ACTIONS === 'true' ? '/Female-Human-Digital/' : '/',
});
