import { computed, inject, Injectable, signal } from "@angular/core";
import { ONBOARDING_COMPLETED_STORAGE_PREFIX } from "../config/api.config";
import { PreferenceStorageService } from "../storage/preference-storage.service";

export const ONBOARDING_TOTAL_STEPS = 4;

@Injectable({
  providedIn: "root",
})
export class OnboardingService {
  readonly #storage = inject(PreferenceStorageService);

  #isOpen = signal<boolean>(false);
  isOpen = this.#isOpen.asReadonly();

  #currentStep = signal<number>(0);
  currentStep = this.#currentStep.asReadonly();

  #totalSteps = signal<number>(ONBOARDING_TOTAL_STEPS);
  totalSteps = this.#totalSteps.asReadonly();

  #hasCompleted = signal<boolean>(false);
  hasCompleted = this.#hasCompleted.asReadonly();

  #activeUserId = signal<string | null>(null);

  isFirstStep = computed<boolean>(() => this.#currentStep() === 0);
  isLastStep = computed<boolean>(() => this.#currentStep() >= this.#totalSteps() - 1);

  isCompletedForUser(userId: string): boolean {
    const cleanId = userId.trim();
    if (!cleanId) return false;

    return this.#storage.get(this.#storageKey(cleanId)) === "true";
  }

  triggerIfFirstAccess(userId: string): void {
    const cleanId = userId.trim();
    if (!cleanId) return;

    this.#activeUserId.set(cleanId);
    const completed = this.isCompletedForUser(cleanId);
    this.#hasCompleted.set(completed);

    if (completed || this.#isOpen()) return;

    this.#currentStep.set(0);
    this.#isOpen.set(true);
  }

  openReplay(userId?: string | null): void {
    const cleanId = userId?.trim();
    if (cleanId) {
      this.#activeUserId.set(cleanId);
      this.#hasCompleted.set(this.isCompletedForUser(cleanId));
    }

    this.#currentStep.set(0);
    this.#isOpen.set(true);
  }

  next(): void {
    const lastIndex = this.#totalSteps() - 1;
    if (this.#currentStep() >= lastIndex) return;

    this.#currentStep.update((step) => step + 1);
  }

  previous(): void {
    if (this.#currentStep() <= 0) return;

    this.#currentStep.update((step) => step - 1);
  }

  goTo(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.#totalSteps()) return;

    this.#currentStep.set(index);
  }

  complete(): void {
    this.#markCompletedAndClose();
  }

  skip(): void {
    this.#markCompletedAndClose();
  }

  resetSessionState(): void {
    this.#isOpen.set(false);
    this.#currentStep.set(0);
    this.#activeUserId.set(null);
    this.#hasCompleted.set(false);
  }

  #markCompletedAndClose(): void {
    const userId = this.#activeUserId();
    if (userId) {
      this.#storage.set(this.#storageKey(userId), "true");
    }

    this.#hasCompleted.set(true);
    this.#isOpen.set(false);
  }

  #storageKey(userId: string): string {
    return `${ONBOARDING_COMPLETED_STORAGE_PREFIX}${userId}`;
  }
}
