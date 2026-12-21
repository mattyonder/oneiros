import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ISegmentedOption } from "../models/ui-input.types";
import { SegmentedControlComponent } from "./segmented-control.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SegmentedControlComponent],
  template: `
    <oneiros-segmented-control label="Tipo de entrada" [options]="options" [error]="error" [formControl]="control" />
  `,
})
class SegmentedControlHostComponent {
  control = new FormControl<string>("DREAM");
  error: string | null = null;
  options: ISegmentedOption<string>[] = [
    { value: "DREAM", label: "Sonho" },
    { value: "DISABLED", label: "Bloqueado", disabled: true },
    { value: "REFLECTION", label: "Reflexão" },
  ];
}

describe("SegmentedControlComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SegmentedControlHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve alternar opções via clique e setas do teclado pulando opções desabilitadas", async () => {
    const fixture = TestBed.createComponent(SegmentedControlHostComponent);
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector("[role='radiogroup']") as HTMLElement;
    const buttons = fixture.nativeElement.querySelectorAll("button[role='radio']") as NodeListOf<HTMLButtonElement>;

    expect(buttons[0].getAttribute("aria-checked")).toBe("true");
    expect(buttons[1].disabled).toBe(true);

    group.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe("REFLECTION");
    expect(buttons[2].getAttribute("aria-checked")).toBe("true");

    buttons[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe("DREAM");
  });

  it("deve propagar disabled e erro acessível", async () => {
    const fixture = TestBed.createComponent(SegmentedControlHostComponent);
    fixture.componentInstance.error = "Selecione uma opção.";
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector("[role='radiogroup']") as HTMLElement;
    const firstBtn = fixture.nativeElement.querySelector("button[role='radio']") as HTMLButtonElement;

    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(firstBtn.disabled).toBe(true);
  });
});
