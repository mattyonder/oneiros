import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { TextareaEditorialComponent } from "./textarea-editorial.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TextareaEditorialComponent],
  template: `
    <oneiros-textarea-editorial
      label="Relato descritivo"
      [minRows]="3"
      [autoResize]="true"
      [showCounter]="true"
      [error]="error"
      [formControl]="control" />
  `,
})
class TextareaEditorialHostComponent {
  control = new FormControl<string>("Caminhava por um corredor iluminado.");
  error: string | null = null;
}

describe("TextareaEditorialComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TextareaEditorialHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve aplicar tipografia editorial, sincronizar FormControl e ajustar altura automaticamente", async () => {
    const fixture = TestBed.createComponent(TextareaEditorialHostComponent);
    await fixture.whenStable();

    const textarea = fixture.nativeElement.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea.classList.contains("oneiros-prose")).toBe(true);
    expect(textarea.value).toBe("Caminhava por um corredor iluminado.");

    Object.defineProperty(textarea, "scrollHeight", { value: 184, configurable: true });
    textarea.value = "Primeira linha\nSegunda linha\nTerceira linha";
    textarea.dispatchEvent(new Event("input"));
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe("Primeira linha\nSegunda linha\nTerceira linha");
    expect(textarea.style.height).toBe("184px");
    expect(fixture.nativeElement.textContent).toContain("43");
  });

  it("deve propagar disabled e erro acessível", async () => {
    const fixture = TestBed.createComponent(TextareaEditorialHostComponent);
    fixture.componentInstance.error = "O relato é obrigatório.";
    fixture.componentInstance.control.disable();
    await fixture.whenStable();

    const textarea = fixture.nativeElement.querySelector("textarea") as HTMLTextAreaElement;
    expect(textarea.disabled).toBe(true);
    expect(textarea.getAttribute("aria-invalid")).toBe("true");
    expect(fixture.nativeElement.querySelector("[role='alert']")?.textContent).toContain("O relato é obrigatório.");
  });
});
