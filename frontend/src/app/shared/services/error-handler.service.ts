import { HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { FormGroup } from "@angular/forms";
import { TranslocoService } from "@jsverse/transloco";
import { MessageService } from "./message.service";

interface IApiErrorPayload {
  message?: string;
  fieldErrors?: Record<string, string>;
}

@Injectable({
  providedIn: "root",
})
export class ErrorHandlerService {
  readonly #messageService = inject(MessageService);
  readonly #transloco = inject(TranslocoService);

  handleError(error: any): void {
    const apiMessage = this.#extractApiErrorMessage(error);
    if (apiMessage) {
      this.#messageService.showErrorMessage(apiMessage);
      return;
    }

    this.#messageService.showErrorMessage(this.#transloco.translate("error.unexpected"));
  }

  showErrorMessageForKey(fg: FormGroup, controlName: string): string | null {
    const control = fg.get(controlName);
    if (!control || !control.invalid || (!control.touched && !control.dirty)) return null;

    const errors = control.errors;
    if (!errors) return null;

    if (errors["required"]) return this.#transloco.translate("validation.required");
    if (errors["email"]) return this.#transloco.translate("validation.invalidEmail");
    if (errors["minlength"]) {
      return this.#transloco.translate("validation.minLength", {
        requiredLength: errors["minlength"].requiredLength,
      });
    }
    if (errors["maxlength"]) {
      return this.#transloco.translate("validation.maxLength", {
        requiredLength: errors["maxlength"].requiredLength,
      });
    }
    if (errors["weakPassword"]) return this.#transloco.translate("validation.weakPassword");
    if (errors["invalidHexColor"]) return this.#transloco.translate("validation.invalidHexColor");
    if (errors["min"]) return this.#transloco.translate("validation.min", { min: errors["min"].min });
    if (errors["max"]) return this.#transloco.translate("validation.max", { max: errors["max"].max });

    return this.#transloco.translate("error.unexpected");
  }

  #extractApiErrorMessage(error: any): string | null {
    if (!(error instanceof HttpErrorResponse)) return null;

    const body = error.error as IApiErrorPayload | null | undefined;
    if (!body || typeof body !== "object") return null;

    const fieldErrors = body.fieldErrors ? Object.values(body.fieldErrors).filter(Boolean) : [];
    if (fieldErrors.length > 0) return fieldErrors[0];

    return body.message ?? null;
  }
}
