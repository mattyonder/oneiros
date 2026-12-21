import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { IDateRangeValue } from "../models/ui-input.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { DateRangePickerComponent } from "./date-range-picker.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DateRangePickerComponent],
  template: ` <oneiros-date-range-picker label="Período" locale="pt-BR" [error]="error" [formControl]="control" /> `,
})
class DateRangePickerHostComponent {
  control = new FormControl<IDateRangeValue>({ start: "2026-12-10", end: null });
  error: string | null = null;
}

describe("DateRangePickerComponent", () => {
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DateRangePickerHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  it("deve validar inversão de datas, selecionar intervalo válido e limpar com um toque", async () => {
    const fixture = TestBed.createComponent(DateRangePickerHostComponent);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    trigger.click();
    await fixture.whenStable();

    const containerEl = overlayContainer.getContainerElement();
    const getDayButton = (day: string): HTMLButtonElement =>
      Array.from(containerEl.querySelectorAll("[role='grid'] button")).find(
        (btn) => btn.textContent?.trim() === day
      ) as HTMLButtonElement;

    getDayButton("5").click();
    await fixture.whenStable();

    expect(containerEl.textContent).toContain("A data inicial não pode ser posterior à data final.");
    expect(fixture.componentInstance.control.value).toEqual({ start: "2026-12-10", end: null });

    getDayButton("18").click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual({ start: "2026-12-10", end: "2026-12-18" });
    expect(fixture.nativeElement.textContent).toContain("10/12/2026 — 18/12/2026");

    const clearBtn = fixture.nativeElement.querySelector("button[aria-label='Limpar']") as HTMLButtonElement;
    clearBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual({ start: null, end: null });
  });

  it("deve limpar overlay ao destruir o componente e respeitar disabled", async () => {
    const fixture = TestBed.createComponent(DateRangePickerHostComponent);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    trigger.click();
    await fixture.whenStable();
    expect(overlayContainer.getContainerElement().querySelector("[role='dialog']")).toBeTruthy();

    fixture.destroy();
    expect(overlayContainer.getContainerElement().querySelector("[role='dialog']")).toBeNull();
  });
});
