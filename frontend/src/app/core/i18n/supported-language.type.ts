export type SupportedLanguage = "pt-BR" | "en-US";

export const SUPPORTED_LANGUAGES: readonly SupportedLanguage[] = ["pt-BR", "en-US"];
export const DEFAULT_LANGUAGE: SupportedLanguage = "pt-BR";

export function isSupportedLanguage(value: string | null | undefined): value is SupportedLanguage {
  return value === "pt-BR" || value === "en-US";
}

export function resolveBrowserLanguage(browserLanguage: string | null | undefined): SupportedLanguage {
  if (!browserLanguage) return DEFAULT_LANGUAGE;
  if (browserLanguage.toLowerCase().startsWith("en")) return "en-US";

  return DEFAULT_LANGUAGE;
}
