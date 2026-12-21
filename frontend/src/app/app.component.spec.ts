import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { AppComponent } from "./app.component";
import { AuthService } from "./core/auth/auth.service";
import { ONBOARDING_COMPLETED_STORAGE_PREFIX } from "./core/config/api.config";
import { languageInterceptor } from "./core/i18n/language.interceptor";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "./core/i18n/supported-language.type";
import { OnboardingService } from "./core/onboarding/onboarding.service";

class AppTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": {
      app: {
        name: "Oneiros",
      },
      nav: {
        entries: "Entradas",
        taxonomy: "Taxonomia",
        analytics: "Cartografia",
        profile: "Perfil",
        liminar: "Liminar",
        quickCapture: "Captura Liminar",
        mainNavigation: "Navegação principal",
        bottomNavigation: "Navegação inferior",
        accountMenu: "Conta e preferências",
      },
      auth: {
        login: "Entrar",
        register: "Criar conta",
        logout: "Sair",
      },
      common: {
        close: "Fechar",
      },
      language: {
        label: "Idioma",
        ariaLabel: "Selecionar idioma da interface",
        ptBR: "Português",
        enUS: "Inglês",
        shortPt: "PT",
        shortEn: "EN",
      },
      onboarding: {
        dialogLabel: "Guia inicial",
        skip: "Pular",
        previous: "Anterior",
        next: "Próximo",
        start: "Começar",
        stepOf: "{{current}} de {{total}}",
        stepAriaLabel: "Passo {{step}}",
        progressAriaLabel: "Progresso",
        slides: {
          mirror: { eyebrow: "1", title: "Espelho", description: "Desc 1" },
          liminar: { eyebrow: "2", title: "Liminar", description: "Desc 2" },
          noRecall: { eyebrow: "3", title: "Sem lembrança", description: "Desc 3" },
          reflective: { eyebrow: "4", title: "Reflexivo", description: "Desc 4" },
        },
      },
    },
    "en-US": {
      app: {
        name: "Oneiros",
      },
      nav: {
        entries: "Entries",
        taxonomy: "Taxonomy",
        analytics: "Cartography",
        profile: "Profile",
        liminar: "Liminar",
        quickCapture: "Liminar Capture",
        mainNavigation: "Main navigation",
        bottomNavigation: "Bottom navigation",
        accountMenu: "Account and preferences",
      },
      auth: {
        login: "Sign in",
        register: "Create account",
        logout: "Sign out",
      },
      common: {
        close: "Close",
      },
      language: {
        label: "Language",
        ariaLabel: "Select interface language",
        ptBR: "Portuguese",
        enUS: "English",
        shortPt: "PT",
        shortEn: "EN",
      },
    },
  };

  getTranslation(lang: string): Observable<Translation> {
    return of(this.#translations[lang] ?? {});
  }
}

describe("AppComponent", () => {
  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(withInterceptors([languageInterceptor])),
        provideHttpClientTesting(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: AppTranslocoLoader,
        }),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(OnboardingService).resetSessionState();
    localStorage.clear();
  });

  it("deve criar a aplicação", () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    expect(app).toBeTruthy();
  });

  it("deve traduzir cabeçalho de autenticação dinamicamente sem recarregar a página", async () => {
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain("Oneiros");
    expect(compiled.textContent).toContain("Entrar");
    expect(compiled.textContent).toContain("Criar conta");
    expect(compiled.querySelector('[data-testid="mobile-bottom-nav"]')).toBeNull();

    const englishButton = compiled.querySelectorAll("oneiros-language-selector button")[1] as HTMLButtonElement;
    englishButton.click();
    await fixture.whenStable();

    expect(compiled.textContent).toContain("Sign in");
    expect(compiled.textContent).toContain("Create account");
  });

  it("deve exibir navegação adaptável com destaque para o Modo Liminar e atalho para Perfil quando autenticado", async () => {
    localStorage.setItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}u1`, "true");
    TestBed.inject(AuthService).setSessionForTesting("session-token", {
      id: "u1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
    });

    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const desktopNav = compiled.querySelector('[data-testid="desktop-main-nav"]') as HTMLElement;
    const desktopLiminar = compiled.querySelector('[data-testid="desktop-liminar-cta"]') as HTMLAnchorElement;
    const desktopProfile = compiled.querySelector('[data-testid="desktop-profile-link"]') as HTMLAnchorElement;
    const mobileBottomNav = compiled.querySelector('[data-testid="mobile-bottom-nav"]') as HTMLElement;
    const mobileLiminar = compiled.querySelector('[data-testid="mobile-liminar-cta"]') as HTMLAnchorElement;
    const mobileProfile = compiled.querySelector('[data-testid="mobile-nav-profile"]') as HTMLAnchorElement;

    expect(desktopNav.getAttribute("aria-label")).toBe("Navegação principal");
    expect(desktopNav.textContent).toContain("Entradas");
    expect(desktopNav.textContent).toContain("Taxonomia");
    expect(desktopNav.textContent).toContain("Cartografia");
    expect(desktopLiminar.getAttribute("href")).toBe("/liminar");
    expect(desktopProfile.getAttribute("href")).toBe("/profile");

    expect(mobileBottomNav.getAttribute("aria-label")).toBe("Navegação inferior");
    expect(mobileLiminar.getAttribute("href")).toBe("/liminar");
    expect(mobileProfile.getAttribute("href")).toBe("/profile");
    expect(compiled.textContent).toContain("Mateus");
    expect(compiled.textContent).toContain("Sair");
    expect(TestBed.inject(OnboardingService).isOpen()).toBe(false);
  });

  it("deve disparar automaticamente o carrossel de onboarding apenas no primeiro acesso autenticado", async () => {
    TestBed.inject(AuthService).setSessionForTesting("session-token", {
      id: "u-first-time",
      name: "Ana",
      email: "ana@oneiros.dev",
      preferredLanguage: "pt-BR",
    });

    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();

    const onboardingService = TestBed.inject(OnboardingService);
    expect(onboardingService.isOpen()).toBe(true);
    expect(document.querySelector('[data-testid="onboarding-dialog"]')).not.toBeNull();

    onboardingService.complete();
    await fixture.whenStable();

    expect(document.querySelector('[data-testid="onboarding-dialog"]')).toBeNull();
    expect(localStorage.getItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}u-first-time`)).toBe("true");
  });
});
