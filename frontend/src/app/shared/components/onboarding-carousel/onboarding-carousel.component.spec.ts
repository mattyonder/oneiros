import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { ONBOARDING_COMPLETED_STORAGE_PREFIX } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { OnboardingService } from "../../../core/onboarding/onboarding.service";
import { OnboardingCarouselComponent } from "./onboarding-carousel.component";

class OnboardingTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      onboarding: {
        dialogLabel: "Guia inicial do Oneiros",
        skip: "Pular",
        previous: "Anterior",
        next: "Próximo",
        start: "Começar",
        stepOf: "{{current}} de {{total}}",
        stepAriaLabel: "Ir para o passo {{step}} de {{total}}",
        progressAriaLabel: "Progresso do guia inicial",
        slides: {
          mirror: {
            eyebrow: "Bem vindo ao Oneiros",
            title: "Um espelho objetivo para seus sonhos",
            description: "Caderno pessoal livre de vieses.",
          },
          liminar: {
            eyebrow: "Ao acordar",
            title: "Modo Liminar sem luz azul",
            description: "Captura em um toque sob paleta âmbar.",
          },
          noRecall: {
            eyebrow: "Constância sem culpa",
            title: 'O propósito de "Não lembrei hoje"',
            description: "Mantém seu hábito vivo sem poluir sua busca nem sua constelação.",
          },
          reflective: {
            eyebrow: "Durante o dia",
            title: "Modo Reflexivo e cartografia",
            description: "Relato bruto separado das associações livres.",
          },
        },
      },
    });
  }
}

describe("OnboardingCarouselComponent", () => {
  let onboardingService: OnboardingService;

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [OnboardingCarouselComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: OnboardingTranslocoLoader,
        }),
      ],
    }).compileComponents();

    onboardingService = TestBed.inject(OnboardingService);
  });

  afterEach(() => {
    onboardingService.resetSessionState();
    localStorage.clear();
  });

  it("deve renderizar os 4 slides incluindo o de Não lembrei hoje, atributos ARIA e concluir no último passo", async () => {
    const fixture = TestBed.createComponent(OnboardingCarouselComponent);
    onboardingService.triggerIfFirstAccess("user-carousel");
    await fixture.whenStable();

    const dialog = document.querySelector('[data-testid="onboarding-dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.getAttribute("aria-labelledby")).toBe("oneiros-onboarding-title");
    expect(dialog.getAttribute("aria-describedby")).toBe("oneiros-onboarding-description");

    expect(document.querySelector('[data-testid="onboarding-step-counter"]')?.textContent?.trim()).toBe("1 de 4");
    expect(document.querySelector('[data-testid="onboarding-slide-title"]')?.textContent?.trim()).toBe(
      "Um espelho objetivo para seus sonhos"
    );
    expect(document.querySelector('[data-testid="onboarding-step-dot-0"]')?.getAttribute("aria-current")).toBe("step");

    (document.querySelector('[data-testid="onboarding-next-button"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(document.querySelector('[data-testid="onboarding-slide-title"]')?.textContent?.trim()).toBe(
      "Modo Liminar sem luz azul"
    );

    (document.querySelector('[data-testid="onboarding-next-button"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(document.querySelector('[data-testid="onboarding-step-counter"]')?.textContent?.trim()).toBe("3 de 4");
    expect(document.querySelector('[data-testid="onboarding-slide-title"]')?.textContent?.trim()).toContain(
      "Não lembrei hoje"
    );
    expect(document.querySelector('[data-testid="onboarding-slide-description"]')?.textContent).toContain(
      "constelação"
    );

    (document.querySelector('[data-testid="onboarding-step-dot-3"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(document.querySelector('[data-testid="onboarding-slide-title"]')?.textContent?.trim()).toBe(
      "Modo Reflexivo e cartografia"
    );

    const completeButton = document.querySelector('[data-testid="onboarding-complete-button"]') as HTMLButtonElement;
    expect(completeButton.textContent?.trim()).toBe("Começar");
    completeButton.click();
    await fixture.whenStable();

    expect(document.querySelector('[data-testid="onboarding-dialog"]')).toBeNull();
    expect(onboardingService.isOpen()).toBe(false);
    expect(localStorage.getItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}user-carousel`)).toBe("true");
  });

  it("deve suportar navegação por teclado (ArrowRight, ArrowLeft, Escape) e restaurar foco ao fechar", async () => {
    const triggerButton = document.createElement("button");
    document.body.appendChild(triggerButton);
    triggerButton.focus();

    const fixture = TestBed.createComponent(OnboardingCarouselComponent);
    onboardingService.triggerIfFirstAccess("user-keyboard");
    await fixture.whenStable();

    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await fixture.whenStable();
    expect(onboardingService.currentStep()).toBe(1);

    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await fixture.whenStable();
    expect(onboardingService.currentStep()).toBe(0);

    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await fixture.whenStable();

    expect(onboardingService.isOpen()).toBe(false);
    expect(document.querySelector('[data-testid="onboarding-dialog"]')).toBeNull();
    expect(localStorage.getItem(`${ONBOARDING_COMPLETED_STORAGE_PREFIX}user-keyboard`)).toBe("true");
    expect(document.activeElement).toBe(triggerButton);

    triggerButton.remove();
  });

  it("deve navegar pelos slides com gesto de swipe horizontal ignorando movimentos curtos ou verticais", async () => {
    const fixture = TestBed.createComponent(OnboardingCarouselComponent);
    onboardingService.triggerIfFirstAccess("user-swipe");
    await fixture.whenStable();

    const component = fixture.componentInstance;

    component.onPointerDown({ clientX: 220, clientY: 100 } as PointerEvent);
    component.onPointerUp({ clientX: 200, clientY: 100 } as PointerEvent);
    expect(onboardingService.currentStep()).toBe(0);

    component.onPointerDown({ clientX: 200, clientY: 100 } as PointerEvent);
    component.onPointerUp({ clientX: 140, clientY: 220 } as PointerEvent);
    expect(onboardingService.currentStep()).toBe(0);

    component.onPointerDown({ clientX: 260, clientY: 120 } as PointerEvent);
    component.onPointerUp({ clientX: 160, clientY: 125 } as PointerEvent);
    expect(onboardingService.currentStep()).toBe(1);

    component.onPointerDown({ clientX: 140, clientY: 120 } as PointerEvent);
    component.onPointerUp({ clientX: 240, clientY: 122 } as PointerEvent);
    expect(onboardingService.currentStep()).toBe(0);
  });
});
