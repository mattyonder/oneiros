import { provideHttpClient, withInterceptors } from "@angular/common/http";
import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from "@angular/core";
import { provideRouter } from "@angular/router";
import { provideTransloco } from "@jsverse/transloco";
import { routes } from "./app.routes";
import { authInterceptor } from "./core/auth/auth.interceptor";
import { AuthService } from "./core/auth/auth.service";
import { languageInterceptor } from "./core/i18n/language.interceptor";
import { LanguageService } from "./core/i18n/language.service";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./core/i18n/supported-language.type";
import { TranslocoHttpLoader } from "./core/i18n/transloco-http.loader";
import { ThemeService } from "./core/theme/theme.service";

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([languageInterceptor, authInterceptor])),
    provideTransloco({
      config: {
        availableLangs: [...SUPPORTED_LANGUAGES],
        defaultLang: DEFAULT_LANGUAGE,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
    provideAppInitializer(() => inject(LanguageService).init$()),
    provideAppInitializer(() => inject(ThemeService).init$()),
    provideAppInitializer(() => inject(AuthService).bootstrapSession$()),
  ],
};
