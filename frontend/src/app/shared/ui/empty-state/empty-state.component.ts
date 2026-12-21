import { Component, input, output } from "@angular/core";
import { IllustrationName } from "../models/domain-ui.types";
import { OneirosIllustrationComponent } from "../oneiros-illustration/oneiros-illustration.component";

@Component({
  selector: "oneiros-empty-state",
  standalone: true,
  imports: [OneirosIllustrationComponent],
  template: `
    <section
      class="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-organic-lg border border-border-subtle/80 bg-surface px-6 py-10 text-center">
      <div class="text-accent-warm/85">
        <oneiros-illustration [name]="illustration()" size="lg" />
      </div>

      <div class="flex flex-col gap-2">
        <h2 class="oneiros-prose-title text-xl font-semibold text-primary">
          {{ title() }}
        </h2>
        <p class="font-sans text-sm leading-relaxed text-secondary">
          {{ description() }}
        </p>
      </div>

      @if (actionLabel(); as ctaLabel) {
        <button
          type="button"
          class="mt-1 inline-flex min-h-11 items-center justify-center rounded-organic-pill bg-accent-primary px-5 py-2.5 font-sans text-sm font-medium text-canvas transition-colors hover:opacity-90"
          (click)="actionClick.emit()">
          {{ ctaLabel }}
        </button>
      }

      <ng-content />
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class EmptyStateComponent {
  illustration = input<IllustrationName>("crescent-moon");
  title = input.required<string>();
  description = input.required<string>();
  actionLabel = input<string | null>(null);

  actionClick = output<void>();
}
