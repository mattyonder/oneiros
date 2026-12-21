import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { TranslocoPipe } from "@jsverse/transloco";
import { AuthService } from "./core/auth/auth.service";
import { ThemeService } from "./core/theme/theme.service";
import { THEME_PREFERENCES, ThemePreference } from "./core/theme/theme.type";
import { LanguageSelectorComponent } from "./shared/components/language-selector/language-selector.component";
import { MessageService } from "./shared/services/message.service";

interface INavItem {
  key: "entries" | "taxonomy" | "analytics";
  labelKey: string;
  route: string;
}

@Component({
  selector: "oneiros-root",
  standalone: true,
  imports: [NgClass, RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe, LanguageSelectorComponent],
  template: `
    <div class="oneiros-canvas-texture flex min-h-screen flex-col bg-canvas text-primary oneiros-theme-transition">
      <header
        class="sticky top-0 z-30 border-b border-border-subtle/75 oneiros-glass-bar safe-top oneiros-theme-transition">
        <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div class="flex min-w-0 items-center gap-5">
            <a
              class="oneiros-prose-title inline-flex min-h-11 items-center text-lg font-semibold tracking-tight text-primary transition-colors hover:text-accent-primary"
              routerLink="/entries">
              {{ "app.name" | transloco }}
            </a>

            @if (isAuthenticated()) {
              <nav
                class="hidden items-center gap-1.5 text-sm md:flex"
                data-testid="desktop-main-nav"
                [attr.aria-label]="'nav.mainNavigation' | transloco">
                @for (item of navItems; track item.key) {
                  <a
                    class="inline-flex min-h-11 items-center rounded-organic-sm px-3.5 py-2 font-medium text-secondary transition-colors hover:bg-elevated/70 hover:text-primary"
                    routerLinkActive="bg-elevated text-primary"
                    [routerLink]="item.route">
                    {{ item.labelKey | transloco }}
                  </a>
                }
              </nav>
            }
          </div>

          <div class="flex items-center gap-2 sm:gap-3">
            @if (isAuthenticated()) {
              <a
                data-testid="desktop-liminar-cta"
                class="hidden min-h-11 items-center gap-2 rounded-organic-pill border border-accent-warm/50 bg-accent-warm/15 px-4 py-2 text-xs font-semibold text-accent-warm transition-colors hover:bg-accent-warm/25 md:inline-flex"
                routerLinkActive="bg-accent-warm text-canvas border-accent-warm hover:bg-accent-warm"
                routerLink="/liminar">
                <svg
                  class="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.9"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true">
                  <path d="M18 14.5A6.5 6.5 0 0 1 9.5 6a6.5 6.5 0 1 0 8.5 8.5Z" />
                </svg>
                <span>{{ "nav.quickCapture" | transloco }}</span>
              </a>

              @if (currentUser(); as user) {
                <button
                  type="button"
                  data-testid="desktop-profile-trigger"
                  class="hidden min-h-11 items-center gap-2 rounded-organic-sm px-3 py-2 text-sm text-secondary transition-colors hover:bg-elevated/70 hover:text-primary md:inline-flex"
                  [attr.aria-expanded]="accountSheetOpen()"
                  [attr.aria-label]="'nav.accountMenu' | transloco"
                  (click)="onToggleAccountSheet()">
                  <span class="max-w-36 truncate font-medium">{{ user.name }}</span>
                </button>
              }

              <button
                type="button"
                data-testid="desktop-logout-button"
                class="hidden min-h-11 items-center rounded-organic-sm border border-border-subtle px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary md:inline-flex"
                (click)="onLogout()">
                {{ "auth.logout" | transloco }}
              </button>
            } @else {
              <a
                class="inline-flex min-h-11 items-center rounded-organic-sm px-3 py-2 text-xs font-medium text-secondary transition-colors hover:text-primary"
                routerLink="/login">
                {{ "auth.login" | transloco }}
              </a>
              <a
                class="inline-flex min-h-11 items-center rounded-organic-sm bg-accent-primary px-3.5 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                routerLink="/register">
                {{ "auth.register" | transloco }}
              </a>
            }

            <oneiros-language-selector />
          </div>
        </div>
      </header>

      @if (feedback(); as message) {
        <div class="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-6">
          <div
            class="flex items-center justify-between gap-4 rounded-organic-md border px-4 py-3 text-sm"
            role="status"
            [ngClass]="{
              'border-status-success/50 bg-status-success-bg text-status-success': message.type === 'success',
              'border-status-error/50 bg-status-error-bg text-status-error': message.type === 'error',
            }">
            <span>{{ message.text }}</span>
            <button
              type="button"
              class="inline-flex min-h-11 shrink-0 items-center px-2 text-xs font-medium underline opacity-85 hover:opacity-100"
              (click)="onDismissFeedback()">
              {{ "common.close" | transloco }}
            </button>
          </div>
        </div>
      }

      <main
        class="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-6 sm:py-8"
        [ngClass]="{
          'pb-28 md:pb-8': isAuthenticated(),
        }">
        <router-outlet />
      </main>

      @if (isAuthenticated()) {
        <nav
          data-testid="mobile-bottom-nav"
          class="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle/75 oneiros-glass-bar safe-bottom oneiros-theme-transition md:hidden"
          [attr.aria-label]="'nav.bottomNavigation' | transloco">
          <div class="mx-auto grid max-w-lg grid-cols-5 items-end gap-1 px-2 pt-1.5 pb-2">
            <a
              data-testid="mobile-nav-entries"
              class="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-organic-sm px-1 py-1.5 text-[11px] font-medium text-secondary transition-colors hover:text-primary"
              routerLinkActive="text-accent-primary"
              routerLink="/entries">
              <svg
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v18H7.5A2.5 2.5 0 0 0 5 22V4.5Z" />
                <path d="M5 19.5A2.5 2.5 0 0 1 7.5 17H19" />
              </svg>
              <span class="truncate">{{ "nav.entries" | transloco }}</span>
            </a>

            <a
              data-testid="mobile-nav-taxonomy"
              class="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-organic-sm px-1 py-1.5 text-[11px] font-medium text-secondary transition-colors hover:text-primary"
              routerLinkActive="text-accent-primary"
              routerLink="/taxonomy">
              <svg
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M4 7h16M4 12h10M4 17h13" />
                <circle cx="18" cy="12" r="2" />
              </svg>
              <span class="truncate">{{ "nav.taxonomy" | transloco }}</span>
            </a>

            <a
              data-testid="mobile-liminar-cta"
              class="flex min-h-11 flex-col items-center justify-center gap-1 rounded-organic-md px-1 py-1 text-[11px] font-semibold text-accent-warm transition-colors"
              routerLinkActive="text-accent-warm"
              routerLink="/liminar">
              <span
                class="flex h-12 w-12 -mt-4 items-center justify-center rounded-full border border-accent-warm/70 bg-accent-warm text-canvas shadow-md">
                <svg
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true">
                  <path d="M18 14.5A6.5 6.5 0 0 1 9.5 6a6.5 6.5 0 1 0 8.5 8.5Z" />
                </svg>
              </span>
              <span class="truncate">{{ "nav.liminar" | transloco }}</span>
            </a>

            <a
              data-testid="mobile-nav-analytics"
              class="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-organic-sm px-1 py-1.5 text-[11px] font-medium text-secondary transition-colors hover:text-primary"
              routerLinkActive="text-accent-primary"
              routerLink="/analytics">
              <svg
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <circle cx="6" cy="17" r="2.2" />
                <circle cx="12" cy="7" r="2.2" />
                <circle cx="18" cy="14" r="2.2" />
                <path d="M7.6 15.3 10.6 9M13.6 8.7 16.5 12.2" />
              </svg>
              <span class="truncate">{{ "nav.analytics" | transloco }}</span>
            </a>

            <button
              type="button"
              data-testid="mobile-profile-trigger"
              class="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-organic-sm px-1 py-1.5 text-[11px] font-medium transition-colors"
              [ngClass]="{
                'text-accent-primary': accountSheetOpen(),
                'text-secondary hover:text-primary': !accountSheetOpen(),
              }"
              [attr.aria-expanded]="accountSheetOpen()"
              [attr.aria-label]="'nav.accountMenu' | transloco"
              (click)="onToggleAccountSheet()">
              <svg
                class="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
              </svg>
              <span class="truncate">{{ "nav.profile" | transloco }}</span>
            </button>
          </div>
        </nav>

        @if (accountSheetOpen()) {
          <div
            class="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 md:items-start md:justify-end md:p-6"
            data-testid="account-sheet-backdrop"
            (click)="onCloseAccountSheet()">
            <section
              role="dialog"
              aria-modal="true"
              data-testid="account-sheet"
              class="w-full max-w-md rounded-t-organic-lg border border-border-subtle bg-surface p-5 shadow-2xl safe-bottom md:mt-14 md:rounded-organic-lg"
              [attr.aria-label]="'nav.accountMenu' | transloco"
              (click)="$event.stopPropagation()">
              <div class="flex items-start justify-between gap-3 border-b border-border-subtle/70 pb-4">
                <div class="min-w-0">
                  <h2 class="oneiros-prose-title text-base font-semibold text-primary">
                    {{ "nav.profile" | transloco }}
                  </h2>
                  @if (currentUser(); as user) {
                    <p class="mt-0.5 truncate text-sm font-medium text-primary">{{ user.name }}</p>
                    <p class="truncate text-xs text-secondary">{{ user.email }}</p>
                  }
                </div>

                <button
                  type="button"
                  class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm border border-border-subtle text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
                  [attr.aria-label]="'common.close' | transloco"
                  (click)="onCloseAccountSheet()">
                  {{ "common.close" | transloco }}
                </button>
              </div>

              <div class="mt-4 flex flex-col gap-4">
                <div class="flex flex-col gap-2">
                  <span class="text-xs font-medium text-secondary">{{ "theme.label" | transloco }}</span>
                  <div class="grid grid-cols-2 gap-2" role="group" [attr.aria-label]="'theme.ariaLabel' | transloco">
                    @for (pref of themePreferences; track pref) {
                      <button
                        type="button"
                        class="min-h-11 rounded-organic-sm border px-3 py-2 text-xs font-medium transition-colors"
                        [ngClass]="{
                          'border-accent-primary bg-accent-primary/15 text-primary': themePreference() === pref,
                          'border-border-subtle bg-elevated/60 text-secondary hover:text-primary':
                            themePreference() !== pref,
                        }"
                        [attr.aria-pressed]="themePreference() === pref"
                        (click)="onSelectTheme(pref)">
                        {{ "theme." + pref | transloco }}
                      </button>
                    }
                  </div>
                </div>

                <div class="flex items-center justify-between gap-3 border-t border-border-subtle/70 pt-4">
                  <span class="text-xs font-medium text-secondary">{{ "language.label" | transloco }}</span>
                  <oneiros-language-selector />
                </div>

                <button
                  type="button"
                  data-testid="sheet-logout-button"
                  class="min-h-11 w-full rounded-organic-sm border border-status-error/50 bg-status-error-bg px-4 py-2.5 text-sm font-medium text-status-error transition-opacity hover:opacity-90"
                  (click)="onLogout()">
                  {{ "auth.logout" | transloco }}
                </button>
              </div>
            </section>
          </div>
        }
      }
    </div>
  `,
  host: {
    class: "block",
  },
})
export class AppComponent {
  readonly navItems: readonly INavItem[] = [
    { key: "entries", labelKey: "nav.entries", route: "/entries" },
    { key: "taxonomy", labelKey: "nav.taxonomy", route: "/taxonomy" },
    { key: "analytics", labelKey: "nav.analytics", route: "/analytics" },
  ];

  readonly themePreferences = THEME_PREFERENCES;

  accountSheetOpen = signal<boolean>(false);

  readonly #authService = inject(AuthService);
  readonly #messageService = inject(MessageService);
  readonly #themeService = inject(ThemeService);
  readonly #destroyRef = inject(DestroyRef);

  isAuthenticated = this.#authService.isAuthenticated;
  currentUser = this.#authService.currentUser;
  feedback = this.#messageService.feedback;
  themePreference = this.#themeService.preference;

  onToggleAccountSheet(): void {
    this.accountSheetOpen.update((open) => !open);
  }

  onCloseAccountSheet(): void {
    this.accountSheetOpen.set(false);
  }

  onSelectTheme(preference: ThemePreference): void {
    if (this.themePreference() === preference) return;

    this.#themeService
      .setPreference$(preference)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        error: () => {},
      });
  }

  onLogout(): void {
    this.accountSheetOpen.set(false);
    this.#messageService.clear();
    this.#authService.logout();
  }

  onDismissFeedback(): void {
    this.#messageService.clear();
  }
}
