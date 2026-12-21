import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ONBOARDING_COMPLETED_STORAGE_PREFIX } from "../config/api.config";
import { ONBOARDING_TOTAL_STEPS, OnboardingService } from "./onboarding.service";

describe("OnboardingService", () => {
  let service: OnboardingService;

  beforeEach(() => {
    localStorage.clear();

    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });

    service = TestBed.inject(OnboardingService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("deve abrir apenas no primeiro acesso de cada usuário e isolar a persistência por userId", () => {
    service.triggerIfFirstAccess("user-a");

    expect(service.isOpen()).toBe(true);
    expect(service.currentStep()).toBe(0);
    expect(service.totalSteps()).toBe(ONBOARDING_TOTAL_STEPS);
    expect(service.hasCompleted()).toBe(false);

    service.complete();

    expect(service.isOpen()).toBe(false);
    expect(service.hasCompleted()).toBe(true);
    expect(localStorage.getItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}user-a`)).toBe("true");
    expect(service.isCompletedForUser("user-a")).toBe(true);
    expect(service.isCompletedForUser("user-b")).toBe(false);

    service.triggerIfFirstAccess("user-a");
    expect(service.isOpen()).toBe(false);

    service.triggerIfFirstAccess("user-b");
    expect(service.isOpen()).toBe(true);
    expect(service.currentStep()).toBe(0);
    expect(service.hasCompleted()).toBe(false);
  });

  it("deve persistir conclusão ao pular e respeitar limites de navegação entre passos", () => {
    service.triggerIfFirstAccess("user-skip");

    service.previous();
    expect(service.currentStep()).toBe(0);

    service.next();
    expect(service.currentStep()).toBe(1);

    service.goTo(3);
    expect(service.currentStep()).toBe(3);
    expect(service.isLastStep()).toBe(true);

    service.next();
    expect(service.currentStep()).toBe(3);

    service.goTo(99);
    expect(service.currentStep()).toBe(3);

    service.skip();

    expect(service.isOpen()).toBe(false);
    expect(service.hasCompleted()).toBe(true);
    expect(localStorage.getItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}user-skip`)).toBe("true");
  });

  it("deve reabrir no slide 0 via openReplay sem perder o estado de conclusão salvo", () => {
    localStorage.setItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}user-1`, "true");
    service.triggerIfFirstAccess("user-1");
    expect(service.isOpen()).toBe(false);
    expect(service.hasCompleted()).toBe(true);

    service.goTo(2);
    service.openReplay("user-1");

    expect(service.isOpen()).toBe(true);
    expect(service.currentStep()).toBe(0);
    expect(service.hasCompleted()).toBe(true);
    expect(localStorage.getItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}user-1`)).toBe("true");
  });
});
