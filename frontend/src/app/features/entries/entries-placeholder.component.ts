import { Component } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";

@Component({
  selector: "oneiros-entries-placeholder",
  standalone: true,
  imports: [TranslocoPipe],
  template: `
    <section class="mx-auto flex w-full max-w-4xl flex-col items-center gap-3 text-center">
      <h1 class="text-3xl font-semibold tracking-tight text-slate-100">
        {{ "nav.entries" | transloco }}
      </h1>
      <p class="max-w-xl text-base text-slate-300">
        {{ "app.tagline" | transloco }}
      </p>
      <p class="max-w-2xl text-sm text-slate-400">
        {{ "app.subtitle" | transloco }}
      </p>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class EntriesPlaceholderComponent {}
