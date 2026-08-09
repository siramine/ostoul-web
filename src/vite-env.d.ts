/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAP_STYLE_URL?: string;
  /** Customer-facing help/docs URL (not the engineering roadmap). */
  readonly VITE_HELP_URL?: string;
  readonly VITE_API_BASE?: string;
  readonly VITE_API_BASE_URL?: string;
  /** Comma-separated extra SSO IdP hostnames allowed for authorize redirects. */
  readonly VITE_SSO_ALLOWED_HOSTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
