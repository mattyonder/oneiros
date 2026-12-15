import { HttpErrorResponse } from "@angular/common/http";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, FormGroup, Validators } from "@angular/forms";
import { provideTransloco, Translation, TranslocoLoader, TranslocoService } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../core/i18n/supported-language.type";
import { CustomValidators } from "../utils/custom-validators.util";
import { ErrorHandlerService } from "./error-handler.service";
import { MessageService } from "./message.service";

class ErrorHandlerTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      validation: {
        required: "Este campo é obrigatório.",
        minLength: "Informe no mínimo {{requiredLength}} caracteres.",
        maxLength: "Informe no máximo {{requiredLength}} caracteres.",
        invalidEmail: "Informe um e-mail válido.",
        weakPassword: "Senha fraca.",
        invalidHexColor: "Cor hexadecimal inválida.",
        min: "Mínimo {{min}}.",
        max: "Máximo {{max}}.",
      },
      error: {
        unexpected: "Ocorreu um erro inesperado.",
      },
    });
  }
}

describe("ErrorHandlerService", () => {
  let errorHandler: ErrorHandlerService;
  let messageService: MessageService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: ErrorHandlerTranslocoLoader,
        }),
      ],
    });

    TestBed.inject(TranslocoService).load(DEFAULT_LANGUAGE).subscribe();
    errorHandler = TestBed.inject(ErrorHandlerService);
    messageService = TestBed.inject(MessageService);
  });

  it("deve priorizar fieldErrors, depois message da API e por fim erro genérico traduzido", () => {
    errorHandler.handleError(
      new HttpErrorResponse({
        status: 400,
        error: { message: "Erro de validação", fieldErrors: { name: "Nome já cadastrado." } },
      })
    );
    expect(messageService.feedback()).toEqual({ type: "error", text: "Nome já cadastrado." });

    errorHandler.handleError(
      new HttpErrorResponse({
        status: 409,
        error: { message: "Recurso duplicado." },
      })
    );
    expect(messageService.feedback()).toEqual({ type: "error", text: "Recurso duplicado." });

    errorHandler.handleError(new Error("Falha desconhecida"));
    expect(messageService.feedback()).toEqual({ type: "error", text: "Ocorreu um erro inesperado." });
  });

  it("deve traduzir mensagens de validação apenas quando o campo estiver tocado ou alterado", () => {
    const fg = new FormGroup({
      name: new FormControl("", [CustomValidators.notBlank]),
      email: new FormControl("invalido", [Validators.email]),
      password: new FormControl("abc", [Validators.minLength(8), CustomValidators.strongPassword]),
      color: new FormControl("azul", [CustomValidators.hexColor]),
      clarity: new FormControl(6, [Validators.min(1), Validators.max(5)]),
    });

    expect(errorHandler.showErrorMessageForKey(fg, "name")).toBeNull();

    fg.markAllAsTouched();

    expect(errorHandler.showErrorMessageForKey(fg, "name")).toBe("Este campo é obrigatório.");
    expect(errorHandler.showErrorMessageForKey(fg, "email")).toBe("Informe um e-mail válido.");
    expect(errorHandler.showErrorMessageForKey(fg, "password")).toBe("Informe no mínimo 8 caracteres.");
    expect(errorHandler.showErrorMessageForKey(fg, "color")).toBe("Cor hexadecimal inválida.");
    expect(errorHandler.showErrorMessageForKey(fg, "clarity")).toBe("Máximo 5.");

    fg.controls.password.setValue("abcdefgh");
    expect(errorHandler.showErrorMessageForKey(fg, "password")).toBe("Senha fraca.");

    fg.controls.clarity.setValue(0);
    expect(errorHandler.showErrorMessageForKey(fg, "clarity")).toBe("Mínimo 1.");
  });
});
