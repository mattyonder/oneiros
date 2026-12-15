import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { TranslocoPipe } from "@jsverse/transloco";
import { LanguageSelectorComponent } from "./shared/components/language-selector/language-selector.component";

interface INavItem {
  key: string;
  labelKey: string;
}

@Component({
  selector: "oneiros-root",
  standalone: true,
  imports: [RouterOutlet, TranslocoPipe, LanguageSelectorComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header class="border-b border-slate-800/80 bg-slate-950/90">
        <div class="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div class="flex items-center gap-6 min-w-0">
            <span class="text-lg font-semibold tracking-tight text-slate-100">
              {{ "app.name" | transloco }}
            </span>

            <nav class="hidden sm:flex items-center gap-4 text-sm text-slate-300">
              @for (item of navItems; track item.key) {
                <span class="rounded-md px-2 py-1 text-slate-300">
                  {{ item.labelKey | transloco }}
                </span>
              }
            </nav>
          </div>

          <oneiros-language-selector />
        </div>
      </header>

      <main
        class="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
        <h1 class="text-3xl font-semibold tracking-tight text-slate-100">
          {{ "app.name" | transloco }}
        </h1>
        <p class="max-w-xl text-base text-slate-300">
          {{ "app.tagline" | transloco }}
        </p>
        <p class="max-w-2xl text-sm text-slate-400">
          {{ "app.subtitle" | transloco }}
        </p>
      </main>

      <router-outlet />
    </div>
  `,
  host: {
    class: "block",
  },
})
export class AppComponent {
  readonly navItems: readonly INavItem[] = [
    { key: "entries", labelKey: "nav.entries" },
    { key: "taxonomy", labelKey: "nav.taxonomy" },
    { key: "analytics", labelKey: "nav.analytics" },
    { key: "profile", labelKey: "nav.profile" },
  ];
}
