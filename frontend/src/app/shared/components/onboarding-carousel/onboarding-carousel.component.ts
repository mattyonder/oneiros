import { A11yModule } from "@angular/cdk/a11y";
import { Overlay, OverlayRef } from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import { NgClass } from "@angular/common";
import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";
import { Subscription } from "rxjs";
import { OnboardingService } from "../../../core/onboarding/onboarding.service";
import { IllustrationName } from "../../ui/models/domain-ui.types";
import { OneirosIllustrationComponent } from "../../ui/oneiros-illustration/oneiros-illustration.component";

interface IOnboardingSlide {
  key: "mirror" | "liminar" | "noRecall" | "reflective";
  illustration: IllustrationName;
  eyebrowKey: string;
  titleKey: string;
  descriptionKey: string;
}

const SWIPE_THRESHOLD_PX = 48;

@Component({
  selector: "oneiros-onboarding-carousel",
  standalone: true,
  imports: [A11yModule, NgClass, TranslocoPipe, OneirosIllustrationComponent],
  template: `
    <ng-template #carouselTpl>
      <div class="flex max-h-[92vh] w-full max-w-lg items-center justify-center p-4 safe-top safe-bottom">
        <section
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          role="dialog"
          aria-modal="true"
          data-testid="onboarding-dialog"
          class="flex max-h-[86vh] w-full flex-col overflow-hidden rounded-organic-lg border border-border-subtle bg-surface text-primary shadow-2xl oneiros-theme-transition"
          [attr.aria-labelledby]="titleId"
          [attr.aria-describedby]="descriptionId"
          (pointerdown)="onPointerDown($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onResetSwipe()"
          (touchstart)="onTouchStart($event)"
          (touchend)="onTouchEnd($event)">
          <header class="flex items-center justify-between gap-3 border-b border-border-subtle/75 px-5 py-3.5">
            <span
              data-testid="onboarding-step-counter"
              class="font-sans text-xs font-medium tabular-nums text-secondary"
              aria-live="polite">
              {{ "onboarding.stepOf" | transloco: { current: currentStep() + 1, total: totalSteps() } }}
            </span>

            <button
              type="button"
              data-testid="onboarding-skip-button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm px-3 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
              (click)="onSkip()">
              {{ "onboarding.skip" | transloco }}
            </button>
          </header>

          @if (activeSlide(); as slide) {
            <div
              class="flex flex-1 flex-col items-center gap-5 overflow-y-auto px-6 py-7 text-center sm:px-8"
              data-testid="onboarding-slide-body"
              [attr.data-slide-key]="slide.key">
              <div
                class="flex h-24 w-24 shrink-0 items-center justify-center rounded-organic-lg border border-accent-warm/35 bg-elevated text-accent-warm">
                <oneiros-illustration [name]="slide.illustration" size="lg" />
              </div>

              <div class="flex flex-col items-center gap-2.5">
                <span
                  class="inline-flex items-center rounded-organic-pill border border-accent-primary/35 bg-accent-primary/15 px-3 py-0.5 font-sans text-[11px] font-medium text-accent-primary">
                  {{ slide.eyebrowKey | transloco }}
                </span>

                <h2
                  class="oneiros-prose-title text-2xl font-semibold text-primary"
                  [id]="titleId"
                  data-testid="onboarding-slide-title">
                  {{ slide.titleKey | transloco }}
                </h2>

                <p
                  class="max-w-md font-sans text-sm leading-relaxed text-secondary"
                  [id]="descriptionId"
                  data-testid="onboarding-slide-description">
                  {{ slide.descriptionKey | transloco }}
                </p>
              </div>
            </div>
          }

          <footer class="flex flex-col gap-3 border-t border-border-subtle/75 bg-elevated/45 px-5 py-4">
            <nav
              class="flex items-center justify-center gap-1"
              [attr.aria-label]="'onboarding.progressAriaLabel' | transloco">
              @for (slide of slides; track slide.key; let idx = $index) {
                <button
                  type="button"
                  [attr.data-testid]="'onboarding-step-dot-' + idx"
                  class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-pill transition-colors hover:bg-elevated"
                  [attr.aria-current]="currentStep() === idx ? 'step' : null"
                  [attr.aria-label]="'onboarding.stepAriaLabel' | transloco: { step: idx + 1, total: totalSteps() }"
                  (click)="onGoTo(idx)">
                  <span
                    class="block h-2 rounded-organic-pill transition-all"
                    [ngClass]="{
                      'w-6 bg-accent-primary': currentStep() === idx,
                      'w-2 bg-border-subtle': currentStep() !== idx,
                    }"></span>
                </button>
              }
            </nav>

            <div class="flex items-center justify-between gap-3">
              <button
                type="button"
                data-testid="onboarding-prev-button"
                class="inline-flex min-h-11 flex-1 items-center justify-center rounded-organic-md border border-border-subtle bg-surface px-4 py-2.5 text-sm font-medium text-primary transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
                [disabled]="isFirstStep()"
                (click)="onPrevious()">
                {{ "onboarding.previous" | transloco }}
              </button>

              @if (isLastStep()) {
                <button
                  type="button"
                  data-testid="onboarding-complete-button"
                  class="inline-flex min-h-11 flex-1 items-center justify-center rounded-organic-md bg-accent-primary px-5 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
                  (click)="onComplete()">
                  {{ "onboarding.start" | transloco }}
                </button>
              } @else {
                <button
                  type="button"
                  data-testid="onboarding-next-button"
                  class="inline-flex min-h-11 flex-1 items-center justify-center rounded-organic-md bg-accent-primary px-5 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
                  (click)="onNext()">
                  {{ "onboarding.next" | transloco }}
                </button>
              }
            </div>
          </footer>
        </section>
      </div>
    </ng-template>
  `,
  host: {
    class: "contents",
  },
})
export class OnboardingCarouselComponent {
  readonly titleId = "oneiros-onboarding-title";
  readonly descriptionId = "oneiros-onboarding-description";

  readonly slides: readonly IOnboardingSlide[] = [
    {
      key: "mirror",
      illustration: "open-book",
      eyebrowKey: "onboarding.slides.mirror.eyebrow",
      titleKey: "onboarding.slides.mirror.title",
      descriptionKey: "onboarding.slides.mirror.description",
    },
    {
      key: "liminar",
      illustration: "lantern",
      eyebrowKey: "onboarding.slides.liminar.eyebrow",
      titleKey: "onboarding.slides.liminar.title",
      descriptionKey: "onboarding.slides.liminar.description",
    },
    {
      key: "noRecall",
      illustration: "hourglass",
      eyebrowKey: "onboarding.slides.noRecall.eyebrow",
      titleKey: "onboarding.slides.noRecall.title",
      descriptionKey: "onboarding.slides.noRecall.description",
    },
    {
      key: "reflective",
      illustration: "constellation",
      eyebrowKey: "onboarding.slides.reflective.eyebrow",
      titleKey: "onboarding.slides.reflective.title",
      descriptionKey: "onboarding.slides.reflective.description",
    },
  ];

  carouselTpl = viewChild<TemplateRef<unknown>>("carouselTpl");

  readonly #onboardingService = inject(OnboardingService);
  readonly #overlay = inject(Overlay);
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #document = inject(DOCUMENT);
  readonly #destroyRef = inject(DestroyRef);

  isOpen = this.#onboardingService.isOpen;
  currentStep = this.#onboardingService.currentStep;
  totalSteps = this.#onboardingService.totalSteps;
  isFirstStep = this.#onboardingService.isFirstStep;
  isLastStep = this.#onboardingService.isLastStep;

  activeSlide = computed<IOnboardingSlide>(() => this.slides[this.currentStep()] ?? this.slides[0]);

  #overlayRef: OverlayRef | null = null;
  #keydownSub?: Subscription;
  #previouslyFocusedEl: HTMLElement | null = null;
  #swipeStartX: number | null = null;
  #swipeStartY: number | null = null;

  constructor() {
    this.#destroyRef.onDestroy(() => this.#detachOverlay(false));

    effect(() => {
      const open = this.isOpen();
      const tpl = this.carouselTpl();

      if (open && tpl) {
        this.#attachOverlay(tpl);
        return;
      }

      if (!open) {
        this.#detachOverlay(true);
      }
    });
  }

  onNext(): void {
    this.#onboardingService.next();
  }

  onPrevious(): void {
    this.#onboardingService.previous();
  }

  onGoTo(index: number): void {
    this.#onboardingService.goTo(index);
  }

  onSkip(): void {
    this.#onboardingService.skip();
  }

  onComplete(): void {
    this.#onboardingService.complete();
  }

  onPointerDown(event: PointerEvent): void {
    this.#swipeStartX = event.clientX;
    this.#swipeStartY = event.clientY;
  }

  onPointerUp(event: PointerEvent): void {
    this.#evaluateSwipe(event.clientX, event.clientY);
  }

  onTouchStart(event: TouchEvent): void {
    const touch = event.touches[0];
    if (!touch) return;

    this.#swipeStartX = touch.clientX;
    this.#swipeStartY = touch.clientY;
  }

  onTouchEnd(event: TouchEvent): void {
    const touch = event.changedTouches[0];
    if (!touch) return;

    this.#evaluateSwipe(touch.clientX, touch.clientY);
  }

  onResetSwipe(): void {
    this.#swipeStartX = null;
    this.#swipeStartY = null;
  }

  #evaluateSwipe(endX: number, endY: number): void {
    if (this.#swipeStartX === null || this.#swipeStartY === null) return;

    const deltaX = endX - this.#swipeStartX;
    const deltaY = endY - this.#swipeStartY;
    this.onResetSwipe();

    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
    if (Math.abs(deltaX) <= Math.abs(deltaY)) return;

    if (deltaX < 0) {
      this.#onboardingService.next();
      return;
    }

    this.#onboardingService.previous();
  }

  #attachOverlay(tpl: TemplateRef<unknown>): void {
    if (this.#overlayRef) return;

    const activeEl = this.#document.activeElement;
    this.#previouslyFocusedEl = activeEl instanceof HTMLElement ? activeEl : null;

    const overlayRef = this.#overlay.create({
      hasBackdrop: true,
      backdropClass: "oneiros-overlay-backdrop",
      scrollStrategy: this.#overlay.scrollStrategies.block(),
      positionStrategy: this.#overlay.position().global().centerHorizontally().centerVertically(),
      width: "100%",
      maxWidth: "34rem",
    });

    this.#overlayRef = overlayRef;
    overlayRef.attach(new TemplatePortal(tpl, this.#viewContainerRef));

    this.#keydownSub = overlayRef.keydownEvents().subscribe((event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.#onboardingService.skip();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        this.#onboardingService.next();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        this.#onboardingService.previous();
      }
    });
  }

  #detachOverlay(restoreFocus: boolean): void {
    this.#keydownSub?.unsubscribe();
    this.#keydownSub = undefined;

    if (this.#overlayRef) {
      this.#overlayRef.dispose();
      this.#overlayRef = null;
    }

    if (restoreFocus && this.#previouslyFocusedEl) {
      this.#previouslyFocusedEl.focus();
    }
    this.#previouslyFocusedEl = null;
  }
}
