/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_MAP_STYLE_URL?: string;
  /** Production break-glass to keep OpenFreeMap when VITE_MAP_STYLE_URL is unset. */
  readonly VITE_ALLOW_DEFAULT_MAP_TILES?: string;
  /** Customer-facing help/docs URL (not the engineering roadmap). */
  readonly VITE_HELP_URL?: string;
  readonly VITE_API_BASE?: string;
  readonly VITE_API_BASE_URL?: string;
  /** Optional Sentry DSN; unset = monitoring no-op. */
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_ENVIRONMENT?: string;
  readonly VITE_SENTRY_TRACES_SAMPLE_RATE?: string;
  /** Comma-separated extra SSO IdP hostnames allowed for authorize redirects. */
  readonly VITE_SSO_ALLOWED_HOSTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
