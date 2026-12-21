import { InjectionToken } from "@angular/core";

export interface IApiConfig {
  apiUrl: string;
}

export const AUTH_TOKEN_STORAGE_KEY = "oneiros.auth.token";
export const AUTH_USER_STORAGE_KEY = "oneiros.auth.user";
export const LANGUAGE_STORAGE_KEY = "oneiros.language";
export const THEME_STORAGE_KEY = "oneiros.theme";
export const LIMINAR_DRAFT_STORAGE_KEY = "oneiros.liminar.draft";

export const API_CONFIG = new InjectionToken<IApiConfig>("API_CONFIG", {
  providedIn: "root",
  factory: () => ({
    apiUrl: "http://localhost:8080/api",
  }),
});
