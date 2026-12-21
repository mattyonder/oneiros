import { NgClass } from "@angular/common";
import { Component, computed, input } from "@angular/core";
import { EmotionGlyphName } from "../models/domain-ui.types";
import { isEmotionGlyphName } from "../utils/emotion-palette.util";

@Component({
  selector: "oneiros-emotion-glyph",
  standalone: true,
  imports: [NgClass],
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.9"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="shrink-0"
      [ngClass]="{
        'h-3.5 w-3.5': size() === 'sm',
        'h-4 w-4': size() === 'md',
        'h-5 w-5': size() === 'lg',
      }"
      [attr.data-glyph]="resolvedGlyph()"
      [attr.role]="ariaLabel() ? 'img' : null"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-hidden]="ariaLabel() ? null : 'true'">
      @switch (resolvedGlyph()) {
        @case ("star") {
          <polygon points="12 3 14.8 8.7 21 9.6 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.6 9.2 8.7 12 3" />
        }
        @case ("sun") {
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
        }
        @case ("triangle") {
          <polygon points="12 3.5 21 19.5 3 19.5" />
        }
        @case ("diamond") {
          <polygon points="12 3 21 12 12 21 3 12" />
        }
        @case ("droplet") {
          <path d="M12 3.2C12 3.2 5.5 10.6 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10.6 12 3.2 12 3.2Z" />
        }
        @case ("wave") {
          <path d="M2.5 9.5c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 7 0" />
          <path d="M2.5 15c2-2.2 4-2.2 6 0s4 2.2 6 0 4-2.2 7 0" />
        }
        @case ("circle") {
          <circle cx="12" cy="12" r="7.5" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        }
        @case ("leaf") {
          <path d="M19.5 4.5C12.5 4.5 6.5 8 5.5 15.5c-.2 1.4.4 2.7 1.5 3.4 7.5-.7 12.5-5.7 12.5-14.4Z" />
          <path d="M5.5 19.5 13 12" />
        }
        @default {
          <rect x="6" y="6" width="12" height="12" rx="3" />
        }
      }
    </svg>
  `,
  host: {
    class: "inline-flex items-center justify-center",
  },
})
export class EmotionGlyphComponent {
  glyph = input<string | null | undefined>(null);
  size = input<"sm" | "md" | "lg">("md");
  ariaLabel = input<string | null>(null);

  resolvedGlyph = computed<EmotionGlyphName | "fallback">(() => {
    const raw = this.glyph()?.trim().toLowerCase();
    if (isEmotionGlyphName(raw)) return raw;

    return "fallback";
  });
}
