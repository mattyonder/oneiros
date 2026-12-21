import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ISelectOption } from "../models/ui-input.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { MultiSelectChipsComponent } from "./multi-select-chips.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, MultiSelectChipsComponent],
  template: `
    <oneiros-multi-select-chips
      label="Emoções"
      [options]="options"
      [allowCreate]="true"
      [error]="error"
      [formControl]="control"
      (createOption)="createdTerms.push($event)" />
  `,
})
class MultiSelectChipsHostComponent {
  control = new FormControl<string[]>(["e1"]);
  error: string | null = null;
  createdTerms: string[] = [];
  options: ISelectOption<string>[] = [
    { value: "e1", label: "Serenidade", colorHex: "#67C9B1", glyph: "circle" },
    { value: "e2", label: "Assombro", colorHex: "#ECBC5E", glyph: "star" },
    { value: "e3", label: "Nostalgia", colorHex: "#ADA4E6", glyph: "wave" },
  ];
}

describe("MultiSelectChipsComponent", () => {
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiSelectChipsHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  it("deve selecionar múltiplos itens, remover chip e emitir evento de criação inline", async () => {
    const fixture = TestBed.createComponent(MultiSelectChipsHostComponent);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain("Serenidade");

    const trigger = fixture.nativeElement.querySelector("button[role='combobox']") as HTMLButtonElement;
    trigger.click();
    await fixture.whenStable();

    const containerEl = overlayContainer.getContainerElement();
    const options = containerEl.querySelectorAll("li[role='option']") as NodeListOf<HTMLLIElement>;
    options[1].click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual(["e1", "e2"]);

    const searchInput = containerEl.querySelector("input[type='search']") as HTMLInputElement;
    searchInput.value = "Silêncio";
    searchInput.dispatchEvent(new Event("input"));
    await fixture.whenStable();

    const createBtn = containerEl.querySelector("li button") as HTMLButtonElement;
    expect(createBtn.textContent).toContain('Criar "Silêncio"');
    createBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.createdTerms).toEqual(["Silêncio"]);

    const removeBtn = fixture.nativeElement.querySelector(
      "button[aria-label='Remover Serenidade']"
    ) as HTMLButtonElement;
    removeBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toEqual(["e2"]);
  });

  it("deve limpar overlay ao destruir o componente e propagar erro e disabled", async () => {
    const fixture = TestBed.createComponent(MultiSelectChipsHostComponent);
    fixture.componentInstance.error = "Selecione ao menos um item.";
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector("button[role='combobox']") as HTMLButtonElement;
    expect(trigger.getAttribute("aria-invalid")).toBe("true");

    trigger.click();
    await fixture.whenStable();
    expect(overlayContainer.getContainerElement().querySelector("[role='listbox']")).toBeTruthy();

    fixture.destroy();
    expect(overlayContainer.getContainerElement().querySelector("[role='listbox']")).toBeNull();
  });
});
