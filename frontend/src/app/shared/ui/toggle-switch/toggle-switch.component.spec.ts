import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ToggleSwitchComponent } from "./toggle-switch.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, ToggleSwitchComponent],
  template: `
    <oneiros-toggle-switch
      label="Tema circadiano automático"
      description="Alterna entre Liminar, Pergaminho e Nocturne conforme o horário"
      [error]="error"
      [formControl]="control" />
  `,
})
class ToggleSwitchHostComponent {
  control = new FormControl<boolean>(false);
  error: string | null = null;
}

describe("ToggleSwitchComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToggleSwitchHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve alternar role=switch e aria-checked sincronizando com FormControl", async () => {
    const fixture = TestBed.createComponent(ToggleSwitchHostComponent);
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector("button[role='switch']") as HTMLButtonElement;
    expect(button.getAttribute("aria-checked")).toBe("false");

    button.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe(true);
    expect(button.getAttribute("aria-checked")).toBe("true");
  });

  it("deve bloquear alternância quando desabilitado e expor erro acessível", async () => {
    const fixture = TestBed.createComponent(ToggleSwitchHostComponent);
    fixture.componentInstance.error = "Preferência indisponível.";
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector("button[role='switch']") as HTMLButtonElement;
    button.click();
    await fixture.whenStable();

    expect(button.disabled).toBe(true);
    expect(fixture.componentInstance.control.value).toBe(false);
    expect(button.getAttribute("aria-invalid")).toBe("true");
  });
});
