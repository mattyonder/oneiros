import { NgClass } from "@angular/common";
import { Component, effect, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { TranslocoPipe } from "@jsverse/transloco";
import { filter, map } from "rxjs";
import { AuthService } from "./core/auth/auth.service";
import { OnboardingService } from "./core/onboarding/onboarding.service";
import { LanguageSelectorComponent } from "./shared/components/language-selector/language-selector.component";
import { OnboardingCarouselComponent } from "./shared/components/onboarding-carousel/onboarding-carousel.component";
import { MessageService } from "./shared/services/message.service";

interface INavItem {
  key: "entries" | "taxonomy" | "analytics";
  labelKey: string;
  route: string;
}

@Component({
  selector: "oneiros-root",
  standalone: true,
  imports: [
    NgClass,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslocoPipe,
    LanguageSelectorComponent,
    OnboardingCarouselComponent,
  ],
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
                <a
                  data-testid="desktop-profile-link"
                  class="hidden min-h-11 items-center gap-2 rounded-organic-sm px-3 py-2 text-sm text-secondary transition-colors hover:bg-elevated/70 hover:text-primary md:inline-flex"
                  routerLinkActive="bg-elevated text-primary"
                  routerLink="/profile">
                  <span class="max-w-36 truncate font-medium">{{ user.name }}</span>
                </a>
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
                class="-mt-4 flex h-12 w-12 items-center justify-center rounded-full border border-accent-warm/70 bg-accent-warm text-canvas shadow-md">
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

            <a
              data-testid="mobile-nav-profile"
              class="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-organic-sm px-1 py-1.5 text-[11px] font-medium text-secondary transition-colors hover:text-primary"
              routerLinkActive="text-accent-primary"
              routerLink="/profile">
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
            </a>
          </div>
        </nav>
      }

      @defer (when onboardingOpen()) {
        <oneiros-onboarding-carousel />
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

  readonly #authService = inject(AuthService);
  readonly #messageService = inject(MessageService);
  readonly #onboardingService = inject(OnboardingService);
  readonly #router = inject(Router);

  isAuthenticated = this.#authService.isAuthenticated;
  currentUser = this.#authService.currentUser;
  feedback = this.#messageService.feedback;
  onboardingOpen = this.#onboardingService.isOpen;

  #currentUrl = toSignal(
    this.#router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects)
    ),
    { initialValue: this.#router.url }
  );

  constructor() {
    effect(() => {
      const authenticated = this.isAuthenticated();
      const user = this.currentUser();
      const url = this.#currentUrl();

      if (!authenticated) {
        this.#onboardingService.resetSessionState();
        return;
      }

      if (!user?.id || this.#isPublicAuthRoute(url)) return;

      this.#onboardingService.triggerIfFirstAccess(user.id);
    });
  }

  onLogout(): void {
    this.#messageService.clear();
    this.#authService.logout();
  }

  onDismissFeedback(): void {
    this.#messageService.clear();
  }

  #isPublicAuthRoute(url: string): boolean {
    const cleanPath = url.split("?")[0];

    return cleanPath === "/login" || cleanPath === "/register";
  }
}
