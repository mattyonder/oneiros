import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { AuthService } from "../../../core/auth/auth.service";
import { LanguageService } from "../../../core/i18n/language.service";
import { ThemeService } from "../../../core/theme/theme.service";
import { THEME_PREFERENCES, ThemePreference } from "../../../core/theme/theme.type";
import { BaseComponent } from "../../../shared/base.component";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import {
  InputPasswordComponent,
  InputTextComponent,
  ISegmentedOption,
  OneirosIllustrationComponent,
  SegmentedControlComponent,
} from "../../../shared/ui";
import { CustomValidators } from "../../../shared/utils/custom-validators.util";
import { IRegisterForm } from "../models/register-form";

@Component({
  selector: "oneiros-register",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    InputPasswordComponent,
    InputTextComponent,
    OneirosIllustrationComponent,
    SegmentedControlComponent,
  ],
  template: `
    <section
      class="mx-auto flex w-full max-w-md flex-col gap-6 rounded-organic-lg border border-border-subtle bg-surface p-6 shadow-sm sm:p-8">
      <div class="flex flex-col items-center gap-3 text-center">
        <div
          class="flex h-14 w-14 items-center justify-center rounded-organic-md border border-accent-primary/30 bg-elevated text-accent-primary">
          <oneiros-illustration name="moon-phases" size="sm" />
        </div>

        <div class="flex flex-col gap-1">
          <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
            {{ "auth.registerTitle" | transloco }}
          </h1>
          <p class="text-sm text-secondary">
            {{ "auth.registerSubtitle" | transloco }}
          </p>
        </div>
      </div>

      <form class="grid gap-4" [formGroup]="registerFg" (ngSubmit)="onSubmit()">
        <oneiros-input-text
          inputId="register-name"
          type="text"
          leadingIcon="user"
          autocomplete="name"
          formControlName="name"
          [label]="'auth.name' | transloco"
          [placeholder]="'auth.namePlaceholder' | transloco"
          [error]="errorHandler.showErrorMessageForKey(registerFg, 'name')"
          [required]="true" />

        <oneiros-input-text
          inputId="register-email"
          type="email"
          leadingIcon="mail"
          autocomplete="email"
          formControlName="email"
          [label]="'auth.email' | transloco"
          [placeholder]="'auth.emailPlaceholder' | transloco"
          [error]="errorHandler.showErrorMessageForKey(registerFg, 'email')"
          [required]="true" />

        <oneiros-input-password
          inputId="register-password"
          autocomplete="new-password"
          formControlName="password"
          [showStrength]="true"
          [label]="'auth.password' | transloco"
          [placeholder]="'auth.passwordPlaceholder' | transloco"
          [hint]="'auth.passwordHint' | transloco"
          [error]="errorHandler.showErrorMessageForKey(registerFg, 'password')"
          [required]="true" />

        <button
          type="submit"
          class="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-organic-md bg-accent-primary px-5 py-3 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="loading()">
          @if (loading()) {
            {{ "common.loading" | transloco }}
          } @else {
            {{ "auth.submitRegister" | transloco }}
          }
        </button>
      </form>

      <div class="flex flex-col gap-3 border-t border-border-subtle/70 pt-4">
        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-medium text-secondary">{{ "theme.label" | transloco }}</span>
          <oneiros-segmented-control
            [options]="themeOptions()"
            [value]="themePreference()"
            [ariaLabel]="'theme.ariaLabel' | transloco"
            (valueChange)="onSelectTheme($event)" />
        </div>

        <p class="pt-1 text-center text-sm text-secondary">
          {{ "auth.hasAccount" | transloco }}
          <a
            class="inline-flex min-h-11 items-center font-medium text-accent-primary underline-offset-2 hover:underline"
            routerLink="/login">
            {{ "auth.goToLogin" | transloco }}
          </a>
        </p>
      </div>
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
  readonly #themeService = inject(ThemeService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  themePreference = this.#themeService.preference;

  themeOptions = computed<ISegmentedOption<ThemePreference>[]>(() => {
    this.#activeLang();

    return THEME_PREFERENCES.map((pref) => ({
      value: pref,
      label: this.#transloco.translate(`theme.${pref}`),
    }));
  });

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

  onSelectTheme(preference: ThemePreference): void {
    this.#themeService
      .setPreference$(preference)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        error: () => {},
      });
  }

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
