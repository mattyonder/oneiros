import { AbstractControl, ValidationErrors } from "@angular/forms";

const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/;
const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export class CustomValidators {
  static notBlank(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (typeof value !== "string" || value.trim().length === 0) {
      return { required: true };
    }

    return null;
  }

  static strongPassword(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value || typeof value !== "string") return null;

    return STRONG_PASSWORD_PATTERN.test(value) ? null : { weakPassword: true };
  }

  static hexColor(control: AbstractControl): ValidationErrors | null {
    const value = control.value;
    if (!value || typeof value !== "string") return null;

    return HEX_COLOR_PATTERN.test(value.trim()) ? null : { invalidHexColor: true };
  }
}
