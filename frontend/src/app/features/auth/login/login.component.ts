import { Component, computed, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { AuthService } from "../../../core/auth/auth.service";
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
import { ILoginForm } from "../models/login-form";

@Component({
  selector: "oneiros-login",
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
          <oneiros-illustration name="crescent-moon" size="sm" />
        </div>

        <div class="flex flex-col gap-1">
          <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
            {{ "auth.loginTitle" | transloco }}
          </h1>
          <p class="text-sm text-secondary">
            {{ "auth.loginSubtitle" | transloco }}
          </p>
        </div>
      </div>

      <form class="grid gap-4" [formGroup]="loginFg" (ngSubmit)="onSubmit()">
        <oneiros-input-text
          inputId="login-email"
          type="email"
          leadingIcon="mail"
          autocomplete="email"
          formControlName="email"
          [label]="'auth.email' | transloco"
          [placeholder]="'auth.emailPlaceholder' | transloco"
          [error]="errorHandler.showErrorMessageForKey(loginFg, 'email')"
          [required]="true" />

        <oneiros-input-password
          inputId="login-password"
          autocomplete="current-password"
          formControlName="password"
          [label]="'auth.password' | transloco"
          [placeholder]="'auth.passwordPlaceholder' | transloco"
          [error]="errorHandler.showErrorMessageForKey(loginFg, 'password')"
          [required]="true" />

        <button
          type="submit"
          class="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-organic-md bg-accent-primary px-5 py-3 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="loading()">
          @if (loading()) {
            {{ "common.loading" | transloco }}
          } @else {
            {{ "auth.submitLogin" | transloco }}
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
          {{ "auth.noAccount" | transloco }}
          <a
            class="inline-flex min-h-11 items-center font-medium text-accent-primary underline-offset-2 hover:underline"
            routerLink="/register">
            {{ "auth.goToRegister" | transloco }}
          </a>
        </p>
      </div>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class LoginComponent extends BaseComponent {
  loading = signal<boolean>(false);

  readonly #authService = inject(AuthService);
  readonly #themeService = inject(ThemeService);
  readonly #transloco = inject(TranslocoService);
  readonly #route = inject(ActivatedRoute);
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

  loginFg = this.fb.group<FormGroupOf<ILoginForm>>({
    email: this.fb.control(null, [Validators.required, Validators.email, Validators.maxLength(180)]),
    password: this.fb.control(null, Validators.required),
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
    if (this.loginFg.invalid) return this.loginFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);
    this.messageService.clear();

    const formValue = this.loginFg.getRawValue() as ILoginForm;

    this.#authService
      .login$({
        email: formValue.email.trim(),
        password: formValue.password,
      })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("auth.loginSuccess"));
          const redirectTo = this.#route.snapshot.queryParamMap.get("redirectTo");
          const targetUrl = redirectTo && redirectTo.startsWith("/") ? redirectTo : "/entries";
          this.router.navigateByUrl(targetUrl);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
