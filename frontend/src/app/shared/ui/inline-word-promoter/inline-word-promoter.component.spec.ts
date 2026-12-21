import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ISymbolItem } from "../models/domain-ui.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { InlineWordPromoterComponent } from "./inline-word-promoter.component";

@Component({
  standalone: true,
  imports: [InlineWordPromoterComponent],
  template: `
    <oneiros-inline-word-promoter
      [rawNarrative]="narrative"
      [linkedSymbols]="linkedSymbols"
      [availableSymbols]="availableSymbols"
      (linkSymbol)="linked.push($event)"
      (createSymbol)="created.push($event)" />
  `,
})
class InlineWordPromoterHostComponent {
  narrative = "Atravessava a ponte antiga, silenciosa.\n\nNo horizonte brilhava um farol de vidro.";
  linkedSymbols: ISymbolItem[] = [{ id: "s1", name: "Ponte", categoryName: "Lugares" }];
  availableSymbols: ISymbolItem[] = [
    { id: "s1", name: "Ponte", categoryName: "Lugares" },
    { id: "s2", name: "Farol", categoryName: "Objetos" },
  ];
  linked: ISymbolItem[] = [];
  created: string[] = [];
}

describe("InlineWordPromoterComponent", () => {
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InlineWordPromoterHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  it("deve preservar parágrafos e pontuação, destacar símbolos vinculados e vincular símbolo existente via overlay", async () => {
    const fixture = TestBed.createComponent(InlineWordPromoterHostComponent);
    await fixture.whenStable();

    const paragraphs = fixture.nativeElement.querySelectorAll("p") as NodeListOf<HTMLParagraphElement>;
    expect(paragraphs.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain("antiga, silenciosa.");

    const linkedWordBtn = fixture.nativeElement.querySelector("button[data-linked-symbol='s1']") as HTMLButtonElement;
    expect(linkedWordBtn).toBeTruthy();
    expect(linkedWordBtn.textContent?.trim()).toBe("ponte");

    const farolBtn = Array.from(fixture.nativeElement.querySelectorAll("article button")).find(
      (btn) => (btn as HTMLButtonElement).textContent?.trim() === "farol"
    ) as HTMLButtonElement;
    farolBtn.click();
    await fixture.whenStable();

    const containerEl = overlayContainer.getContainerElement();
    const linkBtn = Array.from(containerEl.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes('Vincular "Farol"')
    ) as HTMLButtonElement;
    expect(linkBtn).toBeTruthy();

    linkBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.linked).toEqual([{ id: "s2", name: "Farol", categoryName: "Objetos" }]);
    expect(containerEl.querySelector("[role='dialog']")).toBeNull();
  });

  it("deve expandir seleção de palavras consecutivas, emitir criação de novo símbolo e limpar overlay ao destruir", async () => {
    const fixture = TestBed.createComponent(InlineWordPromoterHostComponent);
    await fixture.whenStable();

    const farolBtn = Array.from(fixture.nativeElement.querySelectorAll("article button")).find(
      (btn) => (btn as HTMLButtonElement).textContent?.trim() === "farol"
    ) as HTMLButtonElement;
    farolBtn.click();
    await fixture.whenStable();

    const containerEl = overlayContainer.getContainerElement();
    const expandBtn = Array.from(containerEl.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes("Incluir próxima palavra")
    ) as HTMLButtonElement;
    expandBtn.click();
    expandBtn.click();
    await fixture.whenStable();

    expect(containerEl.textContent).toContain("farol de vidro");

    const createBtn = Array.from(containerEl.querySelectorAll("button")).find((btn) =>
      (btn as HTMLButtonElement).textContent?.includes('Criar novo símbolo "farol de vidro"')
    ) as HTMLButtonElement;
    createBtn.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.created).toEqual(["farol de vidro"]);

    farolBtn.click();
    await fixture.whenStable();
    expect(containerEl.querySelector("[role='dialog']")).toBeTruthy();

    fixture.destroy();
    expect(containerEl.querySelector("[role='dialog']")).toBeNull();
  });
});
