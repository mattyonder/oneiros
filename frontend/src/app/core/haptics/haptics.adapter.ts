import { DOCUMENT, inject, Injectable, InjectionToken } from "@angular/core";

export type HapticFeedbackKind = "light" | "medium" | "success" | "warning";

export interface IHapticsAdapter {
  impact(kind?: HapticFeedbackKind): void;
}

export const HAPTICS_ADAPTER = new InjectionToken<IHapticsAdapter>("HAPTICS_ADAPTER");

const HAPTIC_PATTERNS: Record<HapticFeedbackKind, number | number[]> = {
  light: 10,
  medium: 18,
  success: [12, 40, 18],
  warning: [20, 40, 20],
};

@Injectable({
  providedIn: "root",
})
export class WebHapticsAdapter implements IHapticsAdapter {
  readonly #document = inject(DOCUMENT);

  impact(kind: HapticFeedbackKind = "light"): void {
    const win = this.#document.defaultView;
    const nav = win?.navigator;
    if (!nav || typeof nav.vibrate !== "function") return;

    try {
      nav.vibrate(HAPTIC_PATTERNS[kind]);
    } catch {
      return;
    }
  }
}
