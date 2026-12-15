import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { AuthService } from "../../../core/auth/auth.service";
import { LanguageService } from "../../../core/i18n/language.service";
import { BaseComponent } from "../../../shared/base.component";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import { CustomValidators } from "../../../shared/utils/custom-validators.util";
import { IRegisterForm } from "../models/register-form";

@Component({
  selector: "oneiros-register",
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, RouterLink, TranslocoPipe],
  template: `
    <section
      class="mx-auto flex w-full max-w-md flex-col gap-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-8">
      <div class="flex flex-col gap-1.5 text-center">
        <h1 class="text-2xl font-semibold tracking-tight text-slate-100">
          {{ "auth.registerTitle" | transloco }}
        </h1>
        <p class="text-sm text-slate-400">
          {{ "auth.registerSubtitle" | transloco }}
        </p>
      </div>

      <form class="grid gap-4" [formGroup]="registerFg" (ngSubmit)="onSubmit()">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-200" for="register-name">
            {{ "auth.name" | transloco }}
          </label>
          <input
            id="register-name"
            type="text"
            autocomplete="name"
            formControlName="name"
            class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [ngClass]="{
              'border-rose-500': !!errorHandler.showErrorMessageForKey(registerFg, 'name'),
              'border-slate-700': !errorHandler.showErrorMessageForKey(registerFg, 'name'),
            }"
            [placeholder]="'auth.namePlaceholder' | transloco" />
          @if (errorHandler.showErrorMessageForKey(registerFg, "name"); as nameError) {
            <span class="text-xs text-rose-400" role="alert">{{ nameError }}</span>
          }
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-200" for="register-email">
            {{ "auth.email" | transloco }}
          </label>
          <input
            id="register-email"
            type="email"
            autocomplete="email"
            formControlName="email"
            class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [ngClass]="{
              'border-rose-500': !!errorHandler.showErrorMessageForKey(registerFg, 'email'),
              'border-slate-700': !errorHandler.showErrorMessageForKey(registerFg, 'email'),
            }"
            [placeholder]="'auth.emailPlaceholder' | transloco" />
          @if (errorHandler.showErrorMessageForKey(registerFg, "email"); as emailError) {
            <span class="text-xs text-rose-400" role="alert">{{ emailError }}</span>
          }
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-200" for="register-password">
            {{ "auth.password" | transloco }}
          </label>
          <input
            id="register-password"
            type="password"
            autocomplete="new-password"
            formControlName="password"
            class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [ngClass]="{
              'border-rose-500': !!errorHandler.showErrorMessageForKey(registerFg, 'password'),
              'border-slate-700': !errorHandler.showErrorMessageForKey(registerFg, 'password'),
            }"
            [placeholder]="'auth.passwordPlaceholder' | transloco" />
          <span class="text-xs text-slate-400">{{ "auth.passwordHint" | transloco }}</span>
          @if (errorHandler.showErrorMessageForKey(registerFg, "password"); as passwordError) {
            <span class="text-xs text-rose-400" role="alert">{{ passwordError }}</span>
          }
        </div>

        <button
          type="submit"
          class="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="loading()">
          @if (loading()) {
            {{ "common.loading" | transloco }}
          } @else {
            {{ "auth.submitRegister" | transloco }}
          }
        </button>
      </form>

      <p class="text-center text-sm text-slate-400">
        {{ "auth.hasAccount" | transloco }}
        <a class="font-medium text-indigo-400 hover:text-indigo-300" routerLink="/login">
          {{ "auth.goToLogin" | transloco }}
        </a>
      </p>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class RegisterComponent extends BaseComponent {
  loading = signal<boolean>(false);

  readonly #authService = inject(AuthService);
  readonly #languageService = inject(LanguageService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  registerFg = this.fb.group<FormGroupOf<IRegisterForm>>({
    name: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(120)]),
    email: this.fb.control(null, [Validators.required, Validators.email, Validators.maxLength(180)]),
    password: this.fb.control(null, [
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(100),
      CustomValidators.strongPassword,
    ]),
  });

  onSubmit(): void {
    if (this.registerFg.invalid) return this.registerFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);
    this.messageService.clear();

    const formValue = this.registerFg.getRawValue() as IRegisterForm;

    this.#authService
      .register$({
        name: formValue.name.trim(),
        email: formValue.email.trim(),
        password: formValue.password,
        preferredLanguage: this.#languageService.currentLanguage(),
      })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("auth.registerSuccess"));
          this.router.navigateByUrl("/entries");
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
