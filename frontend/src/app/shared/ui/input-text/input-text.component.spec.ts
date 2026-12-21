import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { InputTextComponent } from "./input-text.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, InputTextComponent],
  template: `
    <oneiros-input-text
      label="Título"
      hint="Opcional no modo liminar"
      leadingIcon="search"
      [error]="error"
      [maxLength]="50"
      [showCounter]="true"
      [clearable]="true"
      [formControl]="control" />
  `,
})
class InputTextHostComponent {
  control = new FormControl<string>("Sonho da ponte");
  error: string | null = null;
}

describe("InputTextComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputTextHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();
  });

  it("deve sincronizar valor com FormControl, limpar conteúdo e exibir contador", async () => {
    const fixture = TestBed.createComponent(InputTextHostComponent);
    await fixture.whenStable();

    const host = fixture.componentInstance;
    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("Sonho da ponte");
    expect(fixture.nativeElement.textContent).toContain("14/50");

    input.value = "Farol";
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();

    expect(host.control.value).toBe("Farol");
    expect(fixture.nativeElement.textContent).toContain("5/50");

    const clearButton = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    clearButton.click();
    await fixture.whenStable();

    expect(host.control.value).toBe("");
    expect(input.value).toBe("");
  });

  it("deve propagar disabled, erro e atributos aria-invalid e aria-describedby", async () => {
    const fixture = TestBed.createComponent(InputTextHostComponent);
    fixture.componentInstance.error = "Campo inválido.";
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;
    const alert = fixture.nativeElement.querySelector("[role='alert']") as HTMLElement;

    expect(input.disabled).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toContain(alert.id);
    expect(alert.textContent).toContain("Campo inválido.");
  });
});
