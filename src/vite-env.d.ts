/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_WS_URL: string;
  /** "1" in the build for the cafe's own computer (.env.cafe). */
  readonly VITE_LOCAL_SERVER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
