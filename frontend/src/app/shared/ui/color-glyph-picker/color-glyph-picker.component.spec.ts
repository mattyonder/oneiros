import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { IColorGlyphValue } from "../models/domain-ui.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { ColorGlyphPickerComponent } from "./color-glyph-picker.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, ColorGlyphPickerComponent],
  template: ` <oneiros-color-glyph-picker previewName="Serenidade" [formControl]="control" /> `,
})
class ColorGlyphPickerHostComponent {
  control = new FormControl<IColorGlyphValue>({
    quadrant: null,
    colorHex: "#64748B",
    glyph: null,
  });
}

describe("ColorGlyphPickerComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColorGlyphPickerHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();
  });

  it("deve sugerir cor e glifo ao escolher quadrante e permitir customização por swatch, hex livre e glifo", async () => {
    const fixture = TestBed.createComponent(ColorGlyphPickerHostComponent);
    await fixture.whenStable();

    const q4Button = Array.from(fixture.nativeElement.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Baixa energia · Positiva")
    ) as HTMLButtonElement;
    q4Button.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual({
      quadrant: "LOW_ENERGY_POSITIVE",
      colorHex: "#67C9B1",
      glyph: "circle",
    });

    const leafButton = Array.from(fixture.nativeElement.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Folha")
    ) as HTMLButtonElement;
    leafButton.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value?.glyph).toBe("leaf");

    const hexInput = fixture.nativeElement.querySelector("input[type='text']") as HTMLInputElement;
    hexInput.value = "invalido";
    hexInput.dispatchEvent(new Event("input"));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector("[role='alert']")?.textContent).toContain("#RRGGBB");

    hexInput.value = "#9aca90";
    hexInput.dispatchEvent(new Event("input"));
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual({
      quadrant: "LOW_ENERGY_POSITIVE",
      colorHex: "#9ACA90",
      glyph: "leaf",
    });
    expect(fixture.nativeElement.textContent).toContain("Serenidade");
  });
});
