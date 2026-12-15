/// <reference types="electron-vite/node" />

// Build-time variables from .env. electron-vite inlines every variable
// matching main.envPrefix (electron.vite.config.ts) into the main-process
// bundle at build time; they are NOT read at runtime, so changing .env
// requires a rebuild.
interface ImportMetaEnv {
  readonly INTERVIEW_COPILOT_AUTH_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
