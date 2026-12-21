import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { CheckboxComponent } from "./checkbox.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CheckboxComponent],
  template: `
    <oneiros-checkbox
      label="Incluir associações livres"
      description="Separa relato bruto e notas na exportação"
      [indeterminate]="indeterminate()"
      [error]="error()"
      [formControl]="control" />
  `,
})
class CheckboxHostComponent {
  control = new FormControl<boolean>(false);
  indeterminate = signal<boolean>(false);
  error = signal<string | null>(null);
}

describe("CheckboxComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckboxHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve alternar valor booleano no FormControl e suportar estado indeterminado", async () => {
    const fixture = TestBed.createComponent(CheckboxHostComponent);
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input[type='checkbox']") as HTMLInputElement;
    expect(input.checked).toBe(false);

    input.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe(true);

    fixture.componentInstance.indeterminate.set(true);
    await fixture.whenStable();
    expect(input.indeterminate).toBe(true);
  });

  it("deve propagar disabled e erro acessível", async () => {
    const fixture = TestBed.createComponent(CheckboxHostComponent);
    fixture.componentInstance.error.set("Confirmação obrigatória.");
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input[type='checkbox']") as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(fixture.nativeElement.querySelector("[role='alert']")?.textContent).toContain("Confirmação obrigatória.");
  });
});
