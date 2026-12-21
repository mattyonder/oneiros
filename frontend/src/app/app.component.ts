import { NgClass } from "@angular/common";
import { Component, inject } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { TranslocoPipe } from "@jsverse/transloco";
import { AuthService } from "./core/auth/auth.service";
import { LanguageSelectorComponent } from "./shared/components/language-selector/language-selector.component";
import { MessageService } from "./shared/services/message.service";

interface INavItem {
  key: string;
  labelKey: string;
  route: string;
}

@Component({
  selector: "oneiros-root",
  standalone: true,
  imports: [NgClass, RouterLink, RouterLinkActive, RouterOutlet, TranslocoPipe, LanguageSelectorComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-canvas text-primary oneiros-theme-transition">
      <header class="border-b border-border-subtle/80 bg-surface/90 oneiros-theme-transition">
        <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div class="flex items-center gap-6 min-w-0">
            <a class="text-lg font-semibold tracking-tight text-slate-100" routerLink="/entries">
              {{ "app.name" | transloco }}
            </a>

            @if (isAuthenticated()) {
              <nav class="hidden sm:flex items-center gap-4 text-sm text-slate-300">
                @for (item of navItems; track item.key) {
                  <a
                    class="rounded-md px-2 py-1 text-slate-300 transition-colors hover:text-white"
                    routerLinkActive="bg-slate-800 text-white"
                    [routerLink]="item.route">
                    {{ item.labelKey | transloco }}
                  </a>
                }
              </nav>
            }
          </div>

          <div class="flex items-center gap-3">
            @if (isAuthenticated()) {
              @if (currentUser(); as user) {
                <span class="hidden md:inline text-sm text-slate-300">{{ user.name }}</span>
              }
              <button
                type="button"
                class="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
                (click)="onLogout()">
                {{ "auth.logout" | transloco }}
              </button>
            } @else {
              <a
                class="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
                routerLink="/login">
                {{ "auth.login" | transloco }}
              </a>
              <a
                class="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-500"
                routerLink="/register">
                {{ "auth.register" | transloco }}
              </a>
            }

            <oneiros-language-selector />
          </div>
        </div>
      </header>

      @if (feedback(); as message) {
        <div class="mx-auto mt-4 w-full max-w-6xl px-6">
          <div
            class="flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-sm"
            role="status"
            [ngClass]="{
              'border-emerald-700 bg-emerald-950/70 text-emerald-200': message.type === 'success',
              'border-rose-700 bg-rose-950/70 text-rose-200': message.type === 'error',
            }">
            <span>{{ message.text }}</span>
            <button
              type="button"
              class="text-xs font-medium underline opacity-80 hover:opacity-100"
              (click)="onDismissFeedback()">
              {{ "common.close" | transloco }}
            </button>
          </div>
        </div>
      }

      <main class="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-8">
        <router-outlet />
      </main>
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

  isAuthenticated = this.#authService.isAuthenticated;
  currentUser = this.#authService.currentUser;
  feedback = this.#messageService.feedback;

  onLogout(): void {
    this.#messageService.clear();
    this.#authService.logout();
  }

  onDismissFeedback(): void {
    this.#messageService.clear();
  }
}
