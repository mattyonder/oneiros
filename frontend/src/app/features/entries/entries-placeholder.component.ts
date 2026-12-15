import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TranslocoPipe } from "@jsverse/transloco";

@Component({
  selector: "oneiros-entries-placeholder",
  standalone: true,
  imports: [RouterLink, TranslocoPipe],
  template: `
    <section class="mx-auto flex w-full max-w-4xl flex-col items-center gap-4 text-center">
      <h1 class="text-3xl font-semibold tracking-tight text-slate-100">
        {{ "nav.entries" | transloco }}
      </h1>
      <p class="max-w-xl text-base text-slate-300">
        {{ "app.tagline" | transloco }}
      </p>
      <p class="max-w-2xl text-sm text-slate-400">
        {{ "app.subtitle" | transloco }}
      </p>
      <a
        class="mt-2 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
        routerLink="/entries/new">
        {{ "entry.newEntry" | transloco }}
      </a>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class EntriesPlaceholderComponent {}
