import { HttpHeaders, provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { AuthSessionStore } from "../../core/auth/auth-session.store";
import { API_CONFIG } from "../../core/config/api.config";
import { FILE_DOWNLOAD_ADAPTER, IFileDownloadAdapter } from "../../core/export/file-download.adapter";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../core/i18n/supported-language.type";
import { OnboardingService } from "../../core/onboarding/onboarding.service";
import { ThemeService } from "../../core/theme/theme.service";
import { ProfileComponent } from "./profile.component";

class ProfileTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: { loading: "Carregando...", cancel: "Cancelar", close: "Fechar" },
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
        clear: "Limpar",
        close: "Fechar",
        today: "Hoje",
        date: {
          rangePlaceholder: "Selecionar período",
          selectStart: "Data inicial",
          selectEnd: "Data final",
          invalidRange: "Intervalo inválido.",
          previousMonth: "Mês anterior",
          nextMonth: "Próximo mês",
          previousYear: "Ano anterior",
          nextYear: "Próximo ano",
        },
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
      entry: {
        allTypes: "Todos os tipos",
        dream: "Sonho",
        reflection: "Reflexão",
      },
      export: {
        sovereigntySection: "Soberania de dados",
        sovereigntySubtitle: "Seus sonhos pertencem a você.",
        downloadMarkdownVault: "Baixar cofre Markdown (.zip)",
        downloadJsonBackup: "Baixar backup completo (JSON)",
        exporting: "Preparando arquivo...",
        markdownZipSuccess: "Cofre exportado.",
        jsonBackupSuccess: "Backup JSON exportado.",
        downloadError: "Erro ao exportar.",
        dossier: {
          openAction: "Gerar dossiê terapêutico (PDF)",
          modalTitle: "Dossiê terapêutico em PDF",
          modalDescription: "Monte um documento editorial.",
          quickPeriod: "Atalhos de período",
          last30Days: "Últimos 30 dias",
          last90Days: "Últimos 90 dias",
          allTime: "Todo o período",
          periodLabel: "Recorte temporal",
          periodHint: "Opcional.",
          entryTypeLabel: "Tipos de registro",
          includeAssociationsLabel: "Incluir associações livres",
          includeAssociationsHint: "Separado do relato.",
          includeDraftsLabel: "Incluir rascunhos",
          includeDraftsHint: "Inclui rascunhos.",
          neutralityNote: "Sem interpretações automáticas.",
          generateAction: "Gerar dossiê em PDF",
          success: "Dossiê gerado.",
          error: "Erro no dossiê.",
        },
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
  let downloadAdapter: { download: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    localStorage.clear();
    downloadAdapter = { download: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ProfileComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        { provide: FILE_DOWNLOAD_ADAPTER, useValue: downloadAdapter as unknown as IFileDownloadAdapter },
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

  it("deve acionar download do cofre Markdown (.zip) e do backup completo em JSON na seção Soberania de Dados", async () => {
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/users/me").flush({
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
      preferredTheme: "NOCTURNE",
      createdAt: "2026-12-21T00:00:00Z",
      updatedAt: "2026-12-21T00:00:00Z",
    });
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="profile-data-sovereignty-section"]')).not.toBeNull();

    (compiled.querySelector('[data-testid="profile-export-markdown-button"]') as HTMLButtonElement).click();
    const zipReq = httpMock.expectOne("http://localhost:8080/api/exports/entries/markdown");
    expect(zipReq.request.method).toBe("GET");
    expect(zipReq.request.responseType).toBe("blob");
    const zipBlob = new Blob(["zip"], { type: "application/zip" });
    zipReq.flush(zipBlob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-obsidian-2026-12-21.zip"',
      }),
    });

    (compiled.querySelector('[data-testid="profile-export-json-button"]') as HTMLButtonElement).click();
    const jsonReq = httpMock.expectOne("http://localhost:8080/api/exports/backup/json");
    expect(jsonReq.request.method).toBe("GET");
    expect(jsonReq.request.responseType).toBe("blob");
    const jsonBlob = new Blob(['{"schemaVersion":"2.0"}'], { type: "application/json" });
    jsonReq.flush(jsonBlob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-backup-2026-12-21.json"',
      }),
    });
    await fixture.whenStable();

    expect(downloadAdapter.download).toHaveBeenCalledWith(zipBlob, "oneiros-obsidian-2026-12-21.zip");
    expect(downloadAdapter.download).toHaveBeenCalledWith(jsonBlob, "oneiros-backup-2026-12-21.json");

    (compiled.querySelector('[data-testid="profile-export-dossier-button"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.dossierModalOpen()).toBe(true);
    expect(compiled.querySelector('[data-testid="dossier-export-form"]')).not.toBeNull();
  });
});
