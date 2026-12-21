import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { ScaleSelectorComponent } from "./scale-selector.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, ScaleSelectorComponent],
  template: `
    <oneiros-scale-selector
      label="Clareza do sonho"
      minLabel="Vago"
      maxLabel="Nítido"
      [clearable]="true"
      [error]="error"
      [formControl]="control" />
  `,
})
class ScaleSelectorHostComponent {
  control = new FormControl<number | null>(2);
  error: string | null = null;
}

describe("ScaleSelectorComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScaleSelectorHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();
  });

  it("deve selecionar nível por clique, navegar via setas do teclado e limpar seleção", async () => {
    const fixture = TestBed.createComponent(ScaleSelectorHostComponent);
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector("[role='radiogroup']") as HTMLElement;
    const radios = fixture.nativeElement.querySelectorAll("button[role='radio']") as NodeListOf<HTMLButtonElement>;

    expect(radios.length).toBe(5);
    expect(radios[1].getAttribute("aria-checked")).toBe("true");

    group.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(3);

    group.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(5);

    group.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(1);

    const clearBtn = Array.from(fixture.nativeElement.querySelectorAll("button")).find(
      (btn) => (btn as HTMLButtonElement).textContent?.trim() === "Limpar"
    ) as HTMLButtonElement;
    clearBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBeNull();
  });

  it("deve propagar disabled e erro acessível no radiogroup", async () => {
    const fixture = TestBed.createComponent(ScaleSelectorHostComponent);
    fixture.componentInstance.error = "Informe a clareza.";
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    const group = fixture.nativeElement.querySelector("[role='radiogroup']") as HTMLElement;
    const firstRadio = fixture.nativeElement.querySelector("button[role='radio']") as HTMLButtonElement;

    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(firstRadio.disabled).toBe(true);
  });
});
