import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG, AUTH_TOKEN_STORAGE_KEY } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { MessageService } from "../../../shared/services/message.service";
import { LoginComponent } from "./login.component";

class LoginTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      auth: {
        loginTitle: "Acessar sua conta",
        loginSubtitle: "Entre para registrar.",
        email: "E-mail",
        password: "Senha",
        emailPlaceholder: "voce@exemplo.com",
        passwordPlaceholder: "Digite sua senha",
        submitLogin: "Entrar",
        noAccount: "Ainda não possui conta?",
        goToRegister: "Cadastre-se",
        loginSuccess: "Sessão iniciada com sucesso.",
      },
      common: { loading: "Carregando..." },
      validation: {
        required: "Este campo é obrigatório.",
        invalidEmail: "Informe um e-mail válido.",
      },
      error: { unexpected: "Erro inesperado." },
    });
  }
}

describe("LoginComponent", () => {
  let httpMock: HttpTestingController;
  let router: Router;
  let messageService: MessageService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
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
          loader: LoginTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    messageService = TestBed.inject(MessageService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("deve exibir erros de validação e bloquear envio quando o formulário for inválido", async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    await fixture.whenStable();

    fixture.componentInstance.onSubmit();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll("[role='alert']").length).toBe(2);
    httpMock.expectNone("http://localhost:8080/api/auth/login");
  });

  it("deve autenticar e redirecionar para /entries com credenciais válidas", async () => {
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginComponent);
    await fixture.whenStable();

    fixture.componentInstance.loginFg.setValue({
      email: "mateus@oneiros.dev",
      password: "Password1",
    });

    fixture.componentInstance.onSubmit();

    const req = httpMock.expectOne("http://localhost:8080/api/auth/login");
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual({
      email: "mateus@oneiros.dev",
      password: "Password1",
    });

    req.flush({
      token: "jwt-login-token",
      tokenType: "Bearer",
      expiresIn: 86400,
      user: {
        id: "user-1",
        name: "Mateus",
        email: "mateus@oneiros.dev",
        preferredLanguage: "pt-BR",
      },
    });

    await fixture.whenStable();

    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe("jwt-login-token");
    expect(messageService.feedback()?.type).toBe("success");
    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });

  it("deve exibir erro da API quando credenciais forem inválidas", async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    await fixture.whenStable();

    fixture.componentInstance.loginFg.setValue({
      email: "mateus@oneiros.dev",
      password: "WrongPassword1",
    });

    fixture.componentInstance.onSubmit();

    const req = httpMock.expectOne("http://localhost:8080/api/auth/login");
    req.flush({ message: "E-mail ou senha inválidos." }, { status: 401, statusText: "Unauthorized" });

    expect(messageService.feedback()).toEqual({
      type: "error",
      text: "E-mail ou senha inválidos.",
    });
  });
});
