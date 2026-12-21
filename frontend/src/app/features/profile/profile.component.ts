import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { AuthService } from "../../core/auth/auth.service";
import { ExportService } from "../../core/export/export.service";
import { LanguageService } from "../../core/i18n/language.service";
import { SupportedLanguage } from "../../core/i18n/supported-language.type";
import { OnboardingService } from "../../core/onboarding/onboarding.service";
import { ThemeService } from "../../core/theme/theme.service";
import { THEME_PREFERENCES, ThemePreference } from "../../core/theme/theme.type";
import { IUserProfileDto } from "../../core/user/models/user-profile-dto";
import { UserProfileService } from "../../core/user/user-profile.service";
import { BaseComponent } from "../../shared/base.component";
import { DossierExportModalComponent } from "../../shared/components/dossier-export-modal/dossier-export-modal.component";
import {
  InputPasswordComponent,
  InputTextComponent,
  ISegmentedOption,
  SegmentedControlComponent,
} from "../../shared/ui";
import { CustomValidators } from "../../shared/utils/custom-validators.util";

@Component({
  selector: "oneiros-profile",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    DossierExportModalComponent,
    InputPasswordComponent,
    InputTextComponent,
    SegmentedControlComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-3xl flex-col gap-6" data-testid="profile-screen">
      <header class="flex flex-col gap-1.5">
        <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
          {{ "profile.title" | transloco }}
        </h1>
        <p class="text-sm text-secondary">
          {{ "profile.subtitle" | transloco }}
        </p>
      </header>

      @if (profileLoading()) {
        <p class="py-12 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else {
        <form
          class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="profile-account-form"
          [formGroup]="accountFg"
          (ngSubmit)="onSaveAccount()">
          <h2 class="oneiros-prose-title text-base font-semibold text-primary">
            {{ "profile.accountSection" | transloco }}
          </h2>

          <oneiros-input-text
            inputId="profile-name"
            leadingIcon="user"
            autocomplete="name"
            formControlName="name"
            [label]="'auth.name' | transloco"
            [placeholder]="'auth.namePlaceholder' | transloco"
            [error]="errorHandler.showErrorMessageForKey(accountFg, 'name')"
            [required]="true" />

          <oneiros-input-text
            inputId="profile-email"
            type="email"
            leadingIcon="mail"
            formControlName="email"
            [label]="'auth.email' | transloco"
            [readonly]="true" />

          <div class="flex justify-end pt-1">
            <button
              type="submit"
              data-testid="profile-save-account"
              class="min-h-11 rounded-organic-md bg-accent-primary px-5 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="savingAccount()">
              {{ (savingAccount() ? "common.loading" : "profile.saveAccount") | transloco }}
            </button>
          </div>
        </form>

        <section
          class="flex flex-col gap-5 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="profile-preferences-section">
          <h2 class="oneiros-prose-title text-base font-semibold text-primary">
            {{ "profile.preferencesSection" | transloco }}
          </h2>

          <div class="flex flex-col gap-2">
            <span class="text-sm font-medium text-primary">{{ "language.label" | transloco }}</span>
            <oneiros-segmented-control
              data-testid="profile-language-control"
              [options]="languageOptions()"
              [value]="currentLanguage()"
              [disabled]="languageSyncing()"
              [ariaLabel]="'language.ariaLabel' | transloco"
              (valueChange)="onSelectLanguage($event)" />
          </div>

          <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-4">
            <span class="text-sm font-medium text-primary">{{ "theme.label" | transloco }}</span>
            <oneiros-segmented-control
              data-testid="profile-theme-control"
              [options]="themeOptions()"
              [value]="themePreference()"
              [disabled]="themeSyncing()"
              [ariaLabel]="'theme.ariaLabel' | transloco"
              (valueChange)="onSelectTheme($event)" />
            <p class="text-xs text-secondary">{{ "profile.themeHint" | transloco }}</p>
          </div>
        </section>

        <form
          class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="profile-password-form"
          [formGroup]="passwordFg"
          (ngSubmit)="onSavePassword()">
          <div class="flex flex-col gap-1">
            <h2 class="oneiros-prose-title text-base font-semibold text-primary">
              {{ "profile.passwordSection" | transloco }}
            </h2>
            <p class="text-xs text-secondary">{{ "profile.passwordSubtitle" | transloco }}</p>
          </div>

          <oneiros-input-password
            inputId="profile-current-password"
            autocomplete="current-password"
            formControlName="currentPassword"
            [label]="'profile.currentPassword' | transloco"
            [placeholder]="'profile.currentPasswordPlaceholder' | transloco"
            [error]="errorHandler.showErrorMessageForKey(passwordFg, 'currentPassword')"
            [required]="true" />

          <oneiros-input-password
            inputId="profile-new-password"
            autocomplete="new-password"
            formControlName="newPassword"
            [showStrength]="true"
            [label]="'profile.newPassword' | transloco"
            [placeholder]="'profile.newPasswordPlaceholder' | transloco"
            [hint]="'auth.passwordHint' | transloco"
            [error]="errorHandler.showErrorMessageForKey(passwordFg, 'newPassword')"
            [required]="true" />

          <div class="flex justify-end pt-1">
            <button
              type="submit"
              data-testid="profile-save-password"
              class="min-h-11 rounded-organic-md border border-accent-primary/60 bg-elevated px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-accent-primary disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="savingPassword()">
              {{ (savingPassword() ? "common.loading" : "profile.savePassword") | transloco }}
            </button>
          </div>
        </form>

        <section
          class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="profile-guide-section">
          <div class="flex flex-col gap-1">
            <h2 class="oneiros-prose-title text-base font-semibold text-primary">
              {{ "profile.guideSection" | transloco }}
            </h2>
            <p class="text-xs text-secondary">{{ "profile.guideSubtitle" | transloco }}</p>
          </div>

          <div class="flex justify-start">
            <button
              type="button"
              data-testid="profile-replay-onboarding"
              class="inline-flex min-h-11 items-center justify-center rounded-organic-md border border-accent-warm/50 bg-accent-warm/15 px-5 py-2.5 text-sm font-medium text-accent-warm transition-colors hover:bg-accent-warm/25"
              (click)="onReplayOnboarding()">
              {{ "profile.replayOnboarding" | transloco }}
            </button>
          </div>
        </section>

        <section
          class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="profile-data-sovereignty-section">
          <div class="flex flex-col gap-1">
            <h2 class="oneiros-prose-title text-base font-semibold text-primary">
              {{ "export.sovereigntySection" | transloco }}
            </h2>
            <p class="text-xs text-secondary">{{ "export.sovereigntySubtitle" | transloco }}</p>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              data-testid="profile-export-dossier-button"
              class="min-h-11 flex-1 rounded-organic-md bg-accent-primary px-4 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
              (click)="openDossierModal()">
              {{ "export.dossier.openAction" | transloco }}
            </button>

            <button
              type="button"
              data-testid="profile-export-markdown-button"
              class="min-h-11 flex-1 rounded-organic-md border border-accent-primary/50 bg-accent-primary/15 px-4 py-2.5 text-sm font-medium text-accent-primary transition-colors hover:bg-accent-primary/25 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="exportingMarkdownVault()"
              (click)="onExportMarkdownVault()">
              {{ (exportingMarkdownVault() ? "export.exporting" : "export.downloadMarkdownVault") | transloco }}
            </button>

            <button
              type="button"
              data-testid="profile-export-json-button"
              class="min-h-11 flex-1 rounded-organic-md border border-border-subtle bg-elevated px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:border-accent-primary/60 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="exportingJsonBackup()"
              (click)="onExportJsonBackup()">
              {{ (exportingJsonBackup() ? "export.exporting" : "export.downloadJsonBackup") | transloco }}
            </button>
          </div>
        </section>

        <section
          class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="profile-sessions-section">
          <div class="flex flex-col gap-1">
            <h2 class="oneiros-prose-title text-base font-semibold text-primary">
              {{ "profile.sessionsSection" | transloco }}
            </h2>
            <p class="text-xs text-secondary">{{ "profile.sessionsSubtitle" | transloco }}</p>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              data-testid="profile-logout-button"
              class="min-h-11 flex-1 rounded-organic-md border border-border-subtle bg-elevated px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:border-accent-primary/60 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="sessionActionLoading()"
              (click)="onLogout()">
              {{ "profile.logoutCurrent" | transloco }}
            </button>

            <button
              type="button"
              data-testid="profile-logout-all-button"
              class="min-h-11 flex-1 rounded-organic-md border border-status-error/50 bg-status-error-bg px-4 py-2.5 text-sm font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="sessionActionLoading()"
              (click)="onLogoutAll()">
              {{ "profile.logoutAll" | transloco }}
            </button>
          </div>
        </section>
      }
    </section>

    @if (dossierModalOpen()) {
      <oneiros-dossier-export-modal [(open)]="dossierModalOpen" />
    }
  `,
  host: {
    class: "block w-full",
  },
})
export class ProfileComponent extends BaseComponent implements OnInit {
  profile = signal<IUserProfileDto | null>(null);
  profileLoading = signal<boolean>(false);
  savingAccount = signal<boolean>(false);
  savingPassword = signal<boolean>(false);
  sessionActionLoading = signal<boolean>(false);
  exportingMarkdownVault = signal<boolean>(false);
  exportingJsonBackup = signal<boolean>(false);
  dossierModalOpen = signal<boolean>(false);

  readonly #userProfileService = inject(UserProfileService);
  readonly #authService = inject(AuthService);
  readonly #exportService = inject(ExportService);
  readonly #languageService = inject(LanguageService);
  readonly #themeService = inject(ThemeService);
  readonly #onboardingService = inject(OnboardingService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  currentLanguage = this.#languageService.currentLanguage;
  languageSyncing = this.#languageService.syncing;
  themePreference = this.#themeService.preference;
  themeSyncing = this.#themeService.syncing;

  languageOptions = computed<ISegmentedOption<SupportedLanguage>[]>(() => {
    this.#activeLang();

    return [
      { value: "pt-BR", label: this.#transloco.translate("language.ptBR") },
      { value: "en-US", label: this.#transloco.translate("language.enUS") },
    ];
  });

  themeOptions = computed<ISegmentedOption<ThemePreference>[]>(() => {
    this.#activeLang();

    return THEME_PREFERENCES.map((pref) => ({
      value: pref,
      label: this.#transloco.translate(`theme.${pref}`),
    }));
  });

  accountFg = this.fb.group({
    name: this.fb.control<string | null>(null, [CustomValidators.notBlank, Validators.maxLength(120)]),
    email: this.fb.control<string | null>({ value: null, disabled: true }),
  });

  passwordFg = this.fb.group({
    currentPassword: this.fb.control<string | null>(null, Validators.required),
    newPassword: this.fb.control<string | null>(null, [
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(100),
      CustomValidators.strongPassword,
    ]),
  });

  ngOnInit(): void {
    this.#setupLoadProfile();
  }

  onSaveAccount(): void {
    if (this.accountFg.invalid) return this.accountFg.markAllAsTouched();
    if (this.savingAccount()) return;

    const name = this.accountFg.controls.name.value?.trim();
    if (!name) return;

    this.savingAccount.set(true);

    this.#userProfileService
      .updateProfile$({ name })
      .pipe(
        finalize(() => this.savingAccount.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.profile.set(updated);
          this.#authService.syncFromProfile(updated);
          this.messageService.showSuccessMessage(this.#transloco.translate("profile.updated"));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  onSelectLanguage(language: SupportedLanguage): void {
    if (this.currentLanguage() === language) return;

    this.#languageService
      .changeLanguage$(language)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: () => {
          const current = this.profile();
          if (current) {
            const updated = { ...current, preferredLanguage: language };
            this.profile.set(updated);
            this.#authService.syncFromProfile(updated);
          }
        },
        error: () => this.messageService.showErrorMessage(this.#transloco.translate("language.syncError")),
      });
  }

  onSelectTheme(preference: ThemePreference): void {
    if (this.themePreference() === preference) return;

    this.#themeService
      .setPreference$(preference)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: () => {
          const current = this.profile();
          if (current) {
            const updated = { ...current, preferredTheme: preference };
            this.profile.set(updated);
            this.#authService.syncFromProfile(updated);
          }
          this.messageService.showSuccessMessage(this.#transloco.translate("profile.themeUpdated"));
        },
        error: () => this.messageService.showErrorMessage(this.#transloco.translate("theme.syncError")),
      });
  }

  onSavePassword(): void {
    if (this.passwordFg.invalid) return this.passwordFg.markAllAsTouched();
    if (this.savingPassword()) return;

    const raw = this.passwordFg.getRawValue();
    if (!raw.currentPassword || !raw.newPassword) return;

    this.savingPassword.set(true);

    this.#userProfileService
      .updateProfile$({
        currentPassword: raw.currentPassword,
        newPassword: raw.newPassword,
      })
      .pipe(
        finalize(() => this.savingPassword.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.profile.set(updated);
          this.passwordFg.reset({ currentPassword: null, newPassword: null });
          this.messageService.showSuccessMessage(this.#transloco.translate("profile.passwordUpdated"));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  onReplayOnboarding(): void {
    const userId = this.profile()?.id ?? this.#authService.currentUser()?.id ?? null;
    this.#onboardingService.openReplay(userId);
  }

  openDossierModal(): void {
    this.dossierModalOpen.set(true);
  }

  onExportMarkdownVault(): void {
    if (this.exportingMarkdownVault()) return;

    this.exportingMarkdownVault.set(true);

    this.#exportService
      .exportEntriesMarkdownZip$()
      .pipe(
        finalize(() => this.exportingMarkdownVault.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("export.markdownZipSuccess"));
        },
        error: () => {
          this.messageService.showErrorMessage(this.#transloco.translate("export.downloadError"));
        },
      });
  }

  onExportJsonBackup(): void {
    if (this.exportingJsonBackup()) return;

    this.exportingJsonBackup.set(true);

    this.#exportService
      .exportBackupJson$()
      .pipe(
        finalize(() => this.exportingJsonBackup.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("export.jsonBackupSuccess"));
        },
        error: () => {
          this.messageService.showErrorMessage(this.#transloco.translate("export.downloadError"));
        },
      });
  }

  onLogout(): void {
    if (this.sessionActionLoading()) return;

    this.sessionActionLoading.set(true);
    this.#authService
      .logout$()
      .pipe(
        finalize(() => this.sessionActionLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe();
  }

  onLogoutAll(): void {
    if (this.sessionActionLoading()) return;

    this.sessionActionLoading.set(true);
    this.#authService
      .logoutAll$()
      .pipe(
        finalize(() => this.sessionActionLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("auth.logoutAllSuccess"));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupLoadProfile(): void {
    this.profileLoading.set(true);

    this.#userProfileService
      .getProfile$()
      .pipe(
        finalize(() => this.profileLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (profile) => {
          this.profile.set(profile);
          this.#authService.syncFromProfile(profile);
          this.accountFg.patchValue({
            name: profile.name,
            email: profile.email,
          });
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
