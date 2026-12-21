import { NgClass } from "@angular/common";
import { Component, input } from "@angular/core";
import { IllustrationName } from "../models/domain-ui.types";

@Component({
  selector: "oneiros-illustration",
  standalone: true,
  imports: [NgClass],
  template: `
    <svg
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="shrink-0"
      [ngClass]="{
        'h-10 w-10': size() === 'sm',
        'h-16 w-16': size() === 'md',
        'h-24 w-24': size() === 'lg',
        'h-32 w-32': size() === 'xl',
      }"
      [attr.data-illustration]="name()"
      [attr.role]="ariaLabel() ? 'img' : null"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-hidden]="ariaLabel() ? null : 'true'">
      @switch (name()) {
        @case ("crescent-moon") {
          <path d="M58 18a30 30 0 1 0 20 52 24 24 0 1 1-20-52Z" />
          <path d="M35 30c-7 9-7 25 2 35" stroke-width="1.3" opacity="0.6" />
          <path d="M68 24v6M65 27h6M76 38v4M74 40h4" stroke-width="1.6" />
        }
        @case ("moon-phases") {
          <circle cx="20" cy="48" r="10" />
          <path d="M20 38a10 10 0 0 1 0 20Z" fill="currentColor" opacity="0.35" />
          <circle cx="48" cy="48" r="14" />
          <circle cx="48" cy="48" r="9" stroke-width="1.2" opacity="0.55" />
          <circle cx="76" cy="48" r="10" />
          <path d="M76 38a10 10 0 0 0 0 20Z" fill="currentColor" opacity="0.35" />
          <path d="M12 72h72" stroke-width="1.2" opacity="0.45" />
        }
        @case ("key") {
          <circle cx="32" cy="48" r="14" />
          <circle cx="32" cy="48" r="6" stroke-width="1.5" />
          <path d="M46 48h34M72 48v10M62 48v7" />
          <path d="M24 38l-4-4M24 58l-4 4" stroke-width="1.3" opacity="0.6" />
        }
        @case ("water-waves") {
          <path d="M10 34c8-7 16-7 24 0s16 7 24 0 16-7 28 0" />
          <path d="M10 49c8-7 16-7 24 0s16 7 24 0 16-7 28 0" />
          <path d="M10 64c8-7 16-7 24 0s16 7 24 0 16-7 28 0" />
          <path d="M18 76h60" stroke-width="1.2" opacity="0.45" />
        }
        @case ("stairs") {
          <path d="M16 78h64" />
          <path d="M22 78V64h14V50h14V36h14V22h14" />
          <path d="M22 68h14M36 54h14M50 40h14M64 26h14" stroke-width="1.2" opacity="0.5" />
        }
        @case ("doorway") {
          <path d="M24 80V40a24 24 0 0 1 48 0v40" />
          <path d="M32 80V42a16 16 0 0 1 32 0v38" stroke-width="1.5" />
          <path d="M16 80h64" />
          <circle cx="56" cy="56" r="2" fill="currentColor" stroke="none" />
          <path d="M48 26v8M40 34l4 4M56 34l-4 4" stroke-width="1.2" opacity="0.55" />
        }
        @case ("eye") {
          <path d="M12 48c10-16 22-22 36-22s26 6 36 22c-10 16-22 22-36 22S22 64 12 48Z" />
          <circle cx="48" cy="48" r="12" />
          <circle cx="48" cy="48" r="4.5" fill="currentColor" stroke="none" />
          <path d="M48 16v5M32 20l2 4M64 20l-2 4M48 75v5" stroke-width="1.4" opacity="0.65" />
        }
        @case ("bird") {
          <path d="M16 56c12-16 24-20 34-12 8-12 20-16 32-10-10 6-14 14-14 24-14 4-28 2-40-4l-12 2Z" />
          <path d="M46 44c-6 4-10 8-14 12" stroke-width="1.4" opacity="0.6" />
          <circle cx="66" cy="42" r="1.8" fill="currentColor" stroke="none" />
        }
        @case ("labyrinth") {
          <circle cx="48" cy="48" r="34" />
          <path d="M48 14v10M24 48a24 24 0 1 1 24 24" />
          <path d="M48 32a16 16 0 1 0 16 16" />
          <circle cx="48" cy="48" r="6" />
          <path d="M48 72v10" />
        }
        @case ("lantern") {
          <path d="M40 20h16M48 14v6M34 26h28l4 10H30l4-10Z" />
          <path d="M32 36h32l-4 32H36l-4-32Z" />
          <path d="M34 68h28l2 6H32l2-6Z" />
          <path d="M48 44c4 4 4 10 0 14-4-4-4-10 0-14Z" fill="currentColor" opacity="0.45" />
          <path d="M20 48h6M70 48h6M24 36l4 2M72 36l-4 2" stroke-width="1.3" opacity="0.6" />
        }
        @case ("open-book") {
          <path d="M14 28c12-4 24-2 34 6 10-8 22-10 34-6v42c-12-4-24-2-34 6-10-8-22-10-34-6V28Z" />
          <path d="M48 34v42" />
          <path d="M22 40h18M22 49h16M22 58h14M56 40h18M58 49h16M60 58h14" stroke-width="1.3" opacity="0.55" />
        }
        @case ("constellation") {
          <path d="M20 66 36 38 56 46 76 24M36 38 52 22 76 24M56 46 68 70" stroke-width="1.4" opacity="0.7" />
          <circle cx="20" cy="66" r="3" fill="currentColor" stroke="none" />
          <circle cx="36" cy="38" r="3.5" fill="currentColor" stroke="none" />
          <circle cx="52" cy="22" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="56" cy="46" r="3" fill="currentColor" stroke="none" />
          <circle cx="76" cy="24" r="4" fill="currentColor" stroke="none" />
          <circle cx="68" cy="70" r="2.8" fill="currentColor" stroke="none" />
        }
        @case ("hourglass") {
          <path d="M26 16h44M26 80h44" />
          <path d="M32 16v12c0 10 16 14 16 20s-16 10-16 20v12" />
          <path d="M64 16v12c0 10-16 14-16 20s16 10 16 20v12" />
          <path d="M38 26h20l-10 12-10-12Z" fill="currentColor" opacity="0.3" />
          <path d="M38 74h20l-10-10-10 10Z" fill="currentColor" opacity="0.45" />
        }
        @case ("botanical-leaf") {
          <path d="M74 18C44 18 22 34 18 68c-.6 5 2 9 7 10 34-4 50-26 49-60Z" />
          <path d="M18 78 60 36" />
          <path d="M34 62 32 48M46 50 44 38M38 58l14 2M48 48l12 2" stroke-width="1.3" opacity="0.6" />
        }
      }
    </svg>
  `,
  host: {
    class: "inline-flex items-center justify-center",
  },
})
export class OneirosIllustrationComponent {
  name = input.required<IllustrationName>();
  size = input<"sm" | "md" | "lg" | "xl">("lg");
  ariaLabel = input<string | null>(null);
}
