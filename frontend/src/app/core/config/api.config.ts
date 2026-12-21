import { InjectionToken } from "@angular/core";

export interface IApiConfig {
  apiUrl: string;
}

export const LANGUAGE_STORAGE_KEY = "oneiros.language";
export const THEME_STORAGE_KEY = "oneiros.theme";
export const LIMINAR_DRAFT_STORAGE_KEY = "oneiros.liminar.draft";
export const ONBOARDING_COMPLETED_STORAGE_PREFIX = "oneiros_onboarding_completed_";

export const API_CONFIG = new InjectionToken<IApiConfig>("API_CONFIG", {
  providedIn: "root",
  factory: () => ({
    apiUrl: "http://localhost:8080/api",
  }),
});
