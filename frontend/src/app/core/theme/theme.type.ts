export type ThemePreference = "NOCTURNE" | "LIMINAR" | "PERGAMINHO" | "AUTO";

export type ResolvedTheme = "nocturne" | "liminar" | "pergaminho";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["NOCTURNE", "LIMINAR", "PERGAMINHO", "AUTO"];

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "NOCTURNE";

export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  nocturne: "#0D0F19",
  liminar: "#0E0705",
  pergaminho: "#F5F1E9",
};

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && THEME_PREFERENCES.includes(value as ThemePreference);
}

export function resolveCircadianTheme(date: Date = new Date()): ResolvedTheme {
  const hour = date.getHours();
  if (hour >= 0 && hour < 6) return "liminar";
  if (hour >= 6 && hour < 18) return "pergaminho";

  return "nocturne";
}

export function resolveThemePreference(preference: ThemePreference, date: Date = new Date()): ResolvedTheme {
  if (preference === "LIMINAR") return "liminar";
  if (preference === "PERGAMINHO") return "pergaminho";
  if (preference === "AUTO") return resolveCircadianTheme(date);

  return "nocturne";
}
