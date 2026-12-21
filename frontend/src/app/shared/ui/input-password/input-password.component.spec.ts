import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { InputPasswordComponent } from "./input-password.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, InputPasswordComponent],
  template: ` <oneiros-input-password label="Senha" [showStrength]="true" [error]="error" [formControl]="control" /> `,
})
class InputPasswordHostComponent {
  control = new FormControl<string>("");
  error: string | null = null;
}

describe("InputPasswordComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputPasswordHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();
  });

  it("deve alternar visibilidade da senha e atualizar aria-pressed e aria-label", async () => {
    const fixture = TestBed.createComponent(InputPasswordHostComponent);
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;
    const toggleBtn = fixture.nativeElement.querySelector("button") as HTMLButtonElement;

    expect(input.type).toBe("password");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("false");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Mostrar senha");

    toggleBtn.click();
    await fixture.whenStable();

    expect(input.type).toBe("text");
    expect(toggleBtn.getAttribute("aria-pressed")).toBe("true");
    expect(toggleBtn.getAttribute("aria-label")).toBe("Ocultar senha");
  });

  it("deve avaliar e exibir força textual da senha e propagar disabled e erro", async () => {
    const fixture = TestBed.createComponent(InputPasswordHostComponent);
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector("input") as HTMLInputElement;

    input.value = "abc";
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain("Fraca");

    input.value = "Oneiros#2026Strong";
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe("Oneiros#2026Strong");
    expect(fixture.nativeElement.textContent).toContain("Forte");

    fixture.componentInstance.error = "Senha obrigatória.";
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    expect(input.disabled).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });
});
