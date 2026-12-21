import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { DOCUMENT, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { AuthSessionStore } from "../auth/auth-session.store";
import { API_CONFIG, THEME_STORAGE_KEY } from "../config/api.config";
import { ThemeService } from "./theme.service";
import { resolveCircadianTheme, resolveThemePreference, THEME_META_COLORS } from "./theme.type";

function criarDataComHora(hora: number, minuto = 0): Date {
  return new Date(2026, 11, 21, hora, minuto, 0, 0);
}

describe("ThemeService", () => {
  let service: ThemeService;
  let httpMock: HttpTestingController;
  let doc: Document;
  let metaThemeColor: HTMLMetaElement;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
      ],
    });

    service = TestBed.inject(ThemeService);
    httpMock = TestBed.inject(HttpTestingController);
    doc = TestBed.inject(DOCUMENT);

    doc.documentElement.removeAttribute("data-theme");
    doc.documentElement.removeAttribute("data-theme-ready");

    metaThemeColor = doc.querySelector('meta[name="theme-color"]') as HTMLMetaElement;
    if (!metaThemeColor) {
      metaThemeColor = doc.createElement("meta");
      metaThemeColor.setAttribute("name", "theme-color");
      doc.head.appendChild(metaThemeColor);
    }
    metaThemeColor.setAttribute("content", THEME_META_COLORS.nocturne);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    doc.documentElement.removeAttribute("data-theme");
    doc.documentElement.removeAttribute("data-theme-ready");
  });

  it("deve aplicar os temas explícitos NOCTURNE, LIMINAR e PERGAMINHO no documento e no meta theme-color", () => {
    service.setPreference$("LIMINAR").subscribe();
    expect(service.preference()).toBe("LIMINAR");
    expect(service.resolvedTheme()).toBe("liminar");
    expect(service.isAuto()).toBe(false);
    expect(doc.documentElement.getAttribute("data-theme")).toBe("liminar");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.liminar);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("LIMINAR");

    service.setPreference$("PERGAMINHO").subscribe();
    expect(service.preference()).toBe("PERGAMINHO");
    expect(service.resolvedTheme()).toBe("pergaminho");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.pergaminho);

    service.setPreference$("NOCTURNE").subscribe();
    expect(service.preference()).toBe("NOCTURNE");
    expect(service.resolvedTheme()).toBe("nocturne");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("nocturne");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.nocturne);

    httpMock.expectNone("http://localhost:8080/api/users/me");
  });

  it("deve resolver o modo AUTO de forma determinística por faixa circadiana", () => {
    expect(resolveCircadianTheme(criarDataComHora(0, 0))).toBe("liminar");
    expect(resolveCircadianTheme(criarDataComHora(3, 15))).toBe("liminar");
    expect(resolveCircadianTheme(criarDataComHora(5, 59))).toBe("liminar");

    expect(resolveCircadianTheme(criarDataComHora(6, 0))).toBe("pergaminho");
    expect(resolveCircadianTheme(criarDataComHora(12, 30))).toBe("pergaminho");
    expect(resolveCircadianTheme(criarDataComHora(17, 59))).toBe("pergaminho");

    expect(resolveCircadianTheme(criarDataComHora(18, 0))).toBe("nocturne");
    expect(resolveCircadianTheme(criarDataComHora(21, 45))).toBe("nocturne");
    expect(resolveCircadianTheme(criarDataComHora(23, 59))).toBe("nocturne");

    expect(resolveThemePreference("AUTO", criarDataComHora(3, 0))).toBe("liminar");
    expect(resolveThemePreference("AUTO", criarDataComHora(10, 0))).toBe("pergaminho");
    expect(resolveThemePreference("AUTO", criarDataComHora(20, 0))).toBe("nocturne");

    service.setPreference$("AUTO").subscribe();
    expect(service.isAuto()).toBe(true);

    service.refreshCircadianClock(criarDataComHora(3, 0));
    expect(service.resolvedTheme()).toBe("liminar");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("liminar");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.liminar);

    service.refreshCircadianClock(criarDataComHora(10, 0));
    expect(service.resolvedTheme()).toBe("pergaminho");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.pergaminho);

    service.refreshCircadianClock(criarDataComHora(20, 0));
    expect(service.resolvedTheme()).toBe("nocturne");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("nocturne");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.nocturne);
  });

  it("deve persistir localmente sem chamar a API quando o usuário estiver deslogado", () => {
    let completed = false;

    service.setPreference$("PERGAMINHO").subscribe({
      next: () => {
        completed = true;
      },
    });

    expect(completed).toBe(true);
    expect(service.syncing()).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("PERGAMINHO");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    httpMock.expectNone("http://localhost:8080/api/users/me");
  });

  it("deve sincronizar o tema preferido via PATCH /api/users/me quando autenticado", () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-theme", null);
    let completed = false;

    service.setPreference$("LIMINAR").subscribe({
      next: () => {
        completed = true;
      },
    });

    expect(service.syncing()).toBe(true);

    const req = httpMock.expectOne("http://localhost:8080/api/users/me");
    expect(req.request.method).toBe("PATCH");
    expect(req.request.body).toEqual({ preferredTheme: "LIMINAR" });
    expect(req.request.headers.get("Authorization")).toBe("Bearer jwt-token-theme");

    req.flush({
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
      preferredTheme: "LIMINAR",
      createdAt: "2026-12-21T00:00:00Z",
      updatedAt: "2026-12-21T00:00:00Z",
    });

    expect(completed).toBe(true);
    expect(service.syncing()).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("LIMINAR");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("liminar");
  });

  it("deve restaurar preferência salva no storage ao inicializar deslogado", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "PERGAMINHO");

    service.init$().subscribe();

    expect(service.preference()).toBe("PERGAMINHO");
    expect(service.resolvedTheme()).toBe("pergaminho");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    httpMock.expectNone("http://localhost:8080/api/users/me");
  });

  it("deve hidratar a preferência recebida do GET /api/users/me durante a inicialização autenticada", () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-bootstrap", null);
    localStorage.setItem(THEME_STORAGE_KEY, "NOCTURNE");

    service.init$().subscribe();

    const req = httpMock.expectOne("http://localhost:8080/api/users/me");
    expect(req.request.method).toBe("GET");
    expect(req.request.headers.get("Authorization")).toBe("Bearer jwt-token-bootstrap");

    req.flush({
      id: "user-1",
      name: "Mateus",
      email: "mateus@oneiros.dev",
      preferredLanguage: "pt-BR",
      preferredTheme: "LIMINAR",
      createdAt: "2026-12-21T00:00:00Z",
      updatedAt: "2026-12-21T00:00:00Z",
    });

    expect(service.preference()).toBe("LIMINAR");
    expect(service.resolvedTheme()).toBe("liminar");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("LIMINAR");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("liminar");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.liminar);
  });

  it("deve aplicar preferência recebida do perfil sem disparar requisição PATCH", () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-hydrate", null);

    service.hydrateFromProfile("PERGAMINHO");

    expect(service.preference()).toBe("PERGAMINHO");
    expect(service.resolvedTheme()).toBe("pergaminho");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("PERGAMINHO");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    httpMock.expectNone("http://localhost:8080/api/users/me");
  });

  it("deve aplicar tema temporário sem sobrescrever preferência salva e restaurar ao limpar", () => {
    TestBed.inject(AuthSessionStore).setSession("jwt-token-temp", null);
    service.hydrateFromProfile("PERGAMINHO");

    service.setTemporaryTheme("liminar");

    expect(service.temporaryOverride()).toBe("liminar");
    expect(service.preference()).toBe("PERGAMINHO");
    expect(service.resolvedTheme()).toBe("liminar");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("liminar");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.liminar);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("PERGAMINHO");

    service.clearTemporaryTheme();

    expect(service.temporaryOverride()).toBeNull();
    expect(service.preference()).toBe("PERGAMINHO");
    expect(service.resolvedTheme()).toBe("pergaminho");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    expect(metaThemeColor.getAttribute("content")).toBe(THEME_META_COLORS.pergaminho);
    httpMock.expectNone("http://localhost:8080/api/users/me");
  });
});
