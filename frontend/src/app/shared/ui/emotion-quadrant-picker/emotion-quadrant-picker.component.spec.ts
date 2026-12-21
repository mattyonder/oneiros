import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { EmotionQuadrant, IEmotionItem } from "../models/domain-ui.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { EmotionQuadrantPickerComponent } from "./emotion-quadrant-picker.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, EmotionQuadrantPickerComponent],
  template: `
    <oneiros-emotion-quadrant-picker
      [emotions]="emotions"
      [multiple]="multiple()"
      [allowQuickCreate]="true"
      [allowImportPresets]="true"
      [formControl]="control"
      (quickCreate)="quickCreateQuadrants.push($event)" />
  `,
})
class EmotionQuadrantPickerHostComponent {
  control = new FormControl<string[] | string | null>([]);
  multiple = signal<boolean>(true);
  quickCreateQuadrants: EmotionQuadrant[] = [];
  emotions: IEmotionItem[] = [
    { id: "e1", name: "Assombro", colorHex: "#ECBC5E", quadrant: "HIGH_ENERGY_POSITIVE", glyph: "star" },
    { id: "e2", name: "Curiosidade", colorHex: "#F4A16D", quadrant: "HIGH_ENERGY_POSITIVE", glyph: "sun" },
    { id: "e3", name: "Serenidade", colorHex: "#67C9B1", quadrant: "LOW_ENERGY_POSITIVE", glyph: "circle" },
    { id: "e4", name: "Livre", colorHex: "#64748B", quadrant: null, glyph: null },
  ];
}

describe("EmotionQuadrantPickerComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmotionQuadrantPickerHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();
  });

  it("deve revelar emoções do quadrante selecionado e suportar seleção múltipla e sem quadrante", async () => {
    const fixture = TestBed.createComponent(EmotionQuadrantPickerHostComponent);
    await fixture.whenStable();

    const q1Card = Array.from(fixture.nativeElement.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Alta energia · Positiva")
    ) as HTMLButtonElement;

    q1Card.click();
    await fixture.whenStable();

    const options = fixture.nativeElement.querySelectorAll("button[role='option']") as NodeListOf<HTMLButtonElement>;
    expect(options.length).toBe(2);
    expect(options[0].textContent).toContain("Assombro");
    expect(options[1].textContent).toContain("Curiosidade");

    options[0].click();
    options[1].click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual(["e1", "e2"]);

    const quickCreateBtn = Array.from(fixture.nativeElement.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Nova emoção nesta região")
    ) as HTMLButtonElement;
    quickCreateBtn.click();
    expect(fixture.componentInstance.quickCreateQuadrants).toEqual(["HIGH_ENERGY_POSITIVE"]);

    const uncategorizedBtn = Array.from(fixture.nativeElement.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Sem quadrante")
    ) as HTMLButtonElement;
    uncategorizedBtn.click();
    await fixture.whenStable();

    const uncategorizedOptions = fixture.nativeElement.querySelectorAll(
      "button[role='option']"
    ) as NodeListOf<HTMLButtonElement>;
    expect(uncategorizedOptions.length).toBe(1);
    expect(uncategorizedOptions[0].textContent).toContain("Livre");
  });

  it("deve suportar modo de seleção única", async () => {
    const fixture = TestBed.createComponent(EmotionQuadrantPickerHostComponent);
    fixture.componentInstance.multiple.set(false);
    fixture.componentInstance.control.setValue(null);
    await fixture.whenStable();

    const q1Card = Array.from(fixture.nativeElement.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Alta energia · Positiva")
    ) as HTMLButtonElement;
    q1Card.click();
    await fixture.whenStable();

    const options = fixture.nativeElement.querySelectorAll("button[role='option']") as NodeListOf<HTMLButtonElement>;
    options[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe("e1");

    options[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBe("e2");
  });
});
