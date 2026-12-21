import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { todayIsoDate } from "../utils/calendar.util";
import { InputDateComponent } from "./input-date.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, InputDateComponent],
  template: ` <oneiros-input-date label="Data do ocorrido" locale="pt-BR" [error]="error" [formControl]="control" /> `,
})
class InputDateHostComponent {
  control = new FormControl<string | null>("2026-12-15");
  error: string | null = null;
}

describe("InputDateComponent", () => {
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputDateHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  it("deve exibir data localizada, selecionar data no calendário CDK e acionar botão Hoje", async () => {
    const fixture = TestBed.createComponent(InputDateHostComponent);
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("15/12/2026");

    const calendarBtn = fixture.nativeElement.querySelector(
      "button[aria-label='Abrir calendário']"
    ) as HTMLButtonElement;
    calendarBtn.click();
    await fixture.whenStable();

    const containerEl = overlayContainer.getContainerElement();
    const dayButtons = containerEl.querySelectorAll("[role='grid'] button") as NodeListOf<HTMLButtonElement>;
    const day20 = Array.from(dayButtons).find((btn) => btn.textContent?.trim() === "20") as HTMLButtonElement;
    day20.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe("2026-12-20");
    expect(input.value).toBe("20/12/2026");

    calendarBtn.click();
    await fixture.whenStable();

    const todayBtn = Array.from(containerEl.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Hoje"
    ) as HTMLButtonElement;
    todayBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe(todayIsoDate());
  });

  it("deve aceitar digitação manual, limpar seleção e destruir overlay ao desmontar", async () => {
    const fixture = TestBed.createComponent(InputDateHostComponent);
    fixture.componentInstance.error = "Data inválida.";
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-invalid")).toBe("true");

    input.value = "05/11/2026";
    input.dispatchEvent(new Event("input"));
    input.dispatchEvent(new Event("blur"));
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe("2026-11-05");

    const clearBtn = fixture.nativeElement.querySelector("button[aria-label='Limpar']") as HTMLButtonElement;
    clearBtn.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBeNull();

    const calendarBtn = fixture.nativeElement.querySelector(
      "button[aria-label='Abrir calendário']"
    ) as HTMLButtonElement;
    calendarBtn.click();
    await fixture.whenStable();
    expect(overlayContainer.getContainerElement().querySelector("[role='dialog']")).toBeTruthy();

    fixture.destroy();
    expect(overlayContainer.getContainerElement().querySelector("[role='dialog']")).toBeNull();
  });
});
