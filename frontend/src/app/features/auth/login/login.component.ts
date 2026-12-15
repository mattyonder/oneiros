import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { AuthService } from "../../../core/auth/auth.service";
import { BaseComponent } from "../../../shared/base.component";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import { ILoginForm } from "../models/login-form";

@Component({
  selector: "oneiros-login",
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, RouterLink, TranslocoPipe],
  template: `
    <section
      class="mx-auto flex w-full max-w-md flex-col gap-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-8">
      <div class="flex flex-col gap-1.5 text-center">
        <h1 class="text-2xl font-semibold tracking-tight text-slate-100">
          {{ "auth.loginTitle" | transloco }}
        </h1>
        <p class="text-sm text-slate-400">
          {{ "auth.loginSubtitle" | transloco }}
        </p>
      </div>

      <form class="grid gap-4" [formGroup]="loginFg" (ngSubmit)="onSubmit()">
        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-200" for="login-email">
            {{ "auth.email" | transloco }}
          </label>
          <input
            id="login-email"
            type="email"
            autocomplete="email"
            formControlName="email"
            class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [ngClass]="{
              'border-rose-500': !!errorHandler.showErrorMessageForKey(loginFg, 'email'),
              'border-slate-700': !errorHandler.showErrorMessageForKey(loginFg, 'email'),
            }"
            [placeholder]="'auth.emailPlaceholder' | transloco" />
          @if (errorHandler.showErrorMessageForKey(loginFg, "email"); as emailError) {
            <span class="text-xs text-rose-400" role="alert">{{ emailError }}</span>
          }
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-sm font-medium text-slate-200" for="login-password">
            {{ "auth.password" | transloco }}
          </label>
          <input
            id="login-password"
            type="password"
            autocomplete="current-password"
            formControlName="password"
            class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [ngClass]="{
              'border-rose-500': !!errorHandler.showErrorMessageForKey(loginFg, 'password'),
              'border-slate-700': !errorHandler.showErrorMessageForKey(loginFg, 'password'),
            }"
            [placeholder]="'auth.passwordPlaceholder' | transloco" />
          @if (errorHandler.showErrorMessageForKey(loginFg, "password"); as passwordError) {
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
            {{ "auth.submitLogin" | transloco }}
          }
        </button>
      </form>

      <p class="text-center text-sm text-slate-400">
        {{ "auth.noAccount" | transloco }}
        <a class="font-medium text-indigo-400 hover:text-indigo-300" routerLink="/register">
          {{ "auth.goToRegister" | transloco }}
        </a>
      </p>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class LoginComponent extends BaseComponent {
  loading = signal<boolean>(false);

  readonly #authService = inject(AuthService);
  readonly #transloco = inject(TranslocoService);
  readonly #route = inject(ActivatedRoute);
  readonly #destroyRef = inject(DestroyRef);

  loginFg = this.fb.group<FormGroupOf<ILoginForm>>({
    email: this.fb.control(null, [Validators.required, Validators.email, Validators.maxLength(180)]),
    password: this.fb.control(null, Validators.required),
  });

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
