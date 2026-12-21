import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { AuthSessionStore } from "../../core/auth/auth-session.store";
import { API_CONFIG } from "../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../core/i18n/supported-language.type";
import { OnboardingService } from "../../core/onboarding/onboarding.service";
import { ThemeService } from "../../core/theme/theme.service";
import { ProfileComponent } from "./profile.component";

class ProfileTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { loading: "Carregando..." },
      auth: {
        name: "Nome",
        namePlaceholder: "Seu nome",
        email: "E-mail",
        passwordHint: "Mínimo 8 caracteres.",
        logoutAllSuccess: "Todas as sessões foram encerradas.",
      },
      language: {
        label: "Idioma",
        ariaLabel: "Selecionar idioma",
        ptBR: "Português",
        enUS: "Inglês",
        syncError: "Erro idioma",
      },
      theme: {
        label: "Tema",
        ariaLabel: "Selecionar tema",
        NOCTURNE: "Nocturne",
        LIMINAR: "Liminar",
        PERGAMINHO: "Pergaminho",
        AUTO: "Automático",
        syncError: "Erro tema",
      },
      ui: {
        showPassword: "Mostrar senha",
        hidePassword: "Ocultar senha",
        passwordStrength: {
          label: "Força",
          weak: "Fraca",
          fair: "Regular",
          good: "Boa",
          strong: "Forte",
        },
      },
      profile: {
        title: "Perfil e preferências",
        subtitle: "Gerencie seus dados.",
        accountSection: "Dados da conta",
        preferencesSection: "Aparência e idioma",
        themeHint: "No modo Automático, alterna por horário.",
        passwordSection: "Alterar senha",
        passwordSubtitle: "Opcional.",
        currentPassword: "Senha atual",
        currentPasswordPlaceholder: "Senha atual",
        newPassword: "Nova senha",
        newPasswordPlaceholder: "Nova senha",
        saveAccount: "Salvar dados",
        savePassword: "Atualizar senha",
        updated: "Perfil atualizado com sucesso.",
        passwordUpdated: "Senha atualizada com sucesso.",
        themeUpdated: "Tema preferido atualizado.",
        sessionsSection: "Sessões ativas",
        sessionsSubtitle: "Encerre sessões.",
        logoutCurrent: "Encerrar sessão atual",
        logoutAll: "Encerrar todas as sessões",
        guideSection: "Guia inicial do Oneiros",
        guideSubtitle: "Reveja o guia quando quiser.",
        replayOnboarding: "Rever guia de boas vindas",
      },
      validation: { required: "Obrigatório." },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("ProfileComponent", () => {
  let httpMock: HttpTestingController;
  let themeService: ThemeService;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: ProfileTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    themeService = TestBed.inject(ThemeService);
    router = TestBed.inject(Router);
    TestBed.inject(AuthSessionStore).setSession("profile-session-token", {
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
      preferredTheme: "NOCTURNE",
    });
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve carregar perfil, atualizar preferredTheme via ThemeService e PATCH /api/users/me e permitir encerrar todas as sessões", async () => {
    const navigateSpy = vi.spyOn(router, "navigate").mockResolvedValue(true);
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();

    const getReq = httpMock.expectOne("http://localhost:8080/api/users/me");
    expect(getReq.request.method).toBe("GET");
    getReq.flush({
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
      preferredTheme: "NOCTURNE",
      createdAt: "2026-12-21T00:00:00Z",
      updatedAt: "2026-12-21T00:00:00Z",
    });
    await fixture.whenStable();

    const component = fixture.componentInstance;
    component.onSelectTheme("PERGAMINHO");

    const patchThemeReq = httpMock.expectOne("http://localhost:8080/api/users/me");
    expect(patchThemeReq.request.method).toBe("PATCH");
    expect(patchThemeReq.request.body).toEqual({ preferredTheme: "PERGAMINHO" });
    expect(patchThemeReq.request.headers.get("Authorization")).toBe("Bearer profile-session-token");
    patchThemeReq.flush({
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
      preferredTheme: "PERGAMINHO",
      createdAt: "2026-12-21T00:00:00Z",
      updatedAt: "2026-12-21T00:00:00Z",
    });

    expect(themeService.preference()).toBe("PERGAMINHO");
    expect(themeService.resolvedTheme()).toBe("pergaminho");

    const onboardingService = TestBed.inject(OnboardingService);
    const replaySpy = vi.spyOn(onboardingService, "openReplay");
    const compiled = fixture.nativeElement as HTMLElement;

    (compiled.querySelector('[data-testid="profile-replay-onboarding"]') as HTMLButtonElement).click();
    expect(replaySpy).toHaveBeenCalledWith("user-1");
    expect(onboardingService.isOpen()).toBe(true);
    expect(onboardingService.currentStep()).toBe(0);

    (compiled.querySelector('[data-testid="profile-logout-all-button"]') as HTMLButtonElement).click();

    const logoutAllReq = httpMock.expectOne("http://localhost:8080/api/auth/logout-all");
    expect(logoutAllReq.request.method).toBe("POST");
    expect(logoutAllReq.request.withCredentials).toBe(true);
    logoutAllReq.flush(null);

    expect(navigateSpy).toHaveBeenCalledWith(["/login"]);
  });
});
