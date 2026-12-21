import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { AuthService } from "../../../core/auth/auth.service";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { RegisterComponent } from "./register.component";

class RegisterTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      auth: {
        registerTitle: "Criar nova conta",
        registerSubtitle: "Configure seu espaço privado.",
        name: "Nome",
        email: "E-mail",
        password: "Senha",
        namePlaceholder: "Seu nome",
        emailPlaceholder: "voce@exemplo.com",
        passwordPlaceholder: "Digite sua senha",
        passwordHint: "Mínimo de 8 caracteres.",
        submitRegister: "Criar conta",
        hasAccount: "Já possui conta?",
        goToLogin: "Entrar",
        registerSuccess: "Conta criada com sucesso.",
      },
      theme: {
        label: "Tema",
        ariaLabel: "Selecionar tema",
        NOCTURNE: "Nocturne",
        LIMINAR: "Liminar",
        PERGAMINHO: "Pergaminho",
        AUTO: "Automático",
      },
      ui: {
        showPassword: "Mostrar senha",
        hidePassword: "Ocultar senha",
        passwordStrength: {
          label: "Força da senha",
          weak: "Fraca",
          fair: "Regular",
          good: "Boa",
          strong: "Forte",
        },
      },
      common: { loading: "Carregando..." },
      validation: {
        required: "Este campo é obrigatório.",
        invalidEmail: "Informe um e-mail válido.",
        minLength: "Informe no mínimo {{requiredLength}} caracteres.",
        weakPassword: "Senha fraca.",
      },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("RegisterComponent", () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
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
          loader: RegisterTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve validar senha forte antes de enviar cadastro", async () => {
    const fixture = TestBed.createComponent(RegisterComponent);
    await fixture.whenStable();

    fixture.componentInstance.registerFg.setValue({
      name: "Mateus",
      email: "mateus@oneiros.dev",
      password: "senhafraca",
    });

    fixture.componentInstance.onSubmit();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain("Senha fraca.");
    httpMock.expectNone("http://localhost:8080/api/auth/register");
  });

  it("deve enviar POST /api/auth/register com idioma ativo, manter token em memória e redirecionar", async () => {
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(RegisterComponent);
    await fixture.whenStable();

    fixture.componentInstance.registerFg.setValue({
      name: "  Mateus Silva  ",
      email: "mateus@oneiros.dev",
      password: "Password1",
    });

    fixture.componentInstance.onSubmit();

    const req = httpMock.expectOne("http://localhost:8080/api/auth/register");
    expect(req.request.method).toBe("POST");
    expect(req.request.withCredentials).toBe(true);
    expect(req.request.body).toEqual({
      name: "Mateus Silva",
      email: "mateus@oneiros.dev",
      password: "Password1",
      preferredLanguage: "pt-BR",
    });

    req.flush({
      token: "jwt-register-token",
      tokenType: "Bearer",
      expiresIn: 900,
      user: {
        id: "user-1",
        name: "Mateus Silva",
        email: "mateus@oneiros.dev",
        preferredLanguage: "pt-BR",
      },
    });

    await fixture.whenStable();

    expect(authService.token()).toBe("jwt-register-token");
    expect(localStorage.getItem("oneiros.auth.token")).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });
});
