/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __ASSET_BUILD_ID__: string;

interface ImportMetaEnv {
  readonly VITE_SERVER_URL?: string;
  readonly VITE_TELEMETRY_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
