import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { IllustrationName } from "../models/domain-ui.types";
import { OneirosIllustrationComponent } from "./oneiros-illustration.component";

const ALL_ILLUSTRATIONS: readonly IllustrationName[] = [
  "crescent-moon",
  "moon-phases",
  "key",
  "water-waves",
  "stairs",
  "doorway",
  "eye",
  "bird",
  "labyrinth",
  "lantern",
  "open-book",
  "constellation",
  "hourglass",
  "botanical-leaf",
];

@Component({
  standalone: true,
  imports: [OneirosIllustrationComponent],
  template: `<oneiros-illustration [name]="name()" [ariaLabel]="ariaLabel()" />`,
})
class IllustrationHostComponent {
  name = signal<IllustrationName>("crescent-moon");
  ariaLabel = signal<string | null>(null);
}

describe("OneirosIllustrationComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IllustrationHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve renderizar todos os 14 arquétipos de xilogravura usando currentColor", async () => {
    const fixture = TestBed.createComponent(IllustrationHostComponent);

    for (const illustration of ALL_ILLUSTRATIONS) {
      fixture.componentInstance.name.set(illustration);
      await fixture.whenStable();

      const svg = fixture.nativeElement.querySelector("svg") as SVGElement;
      expect(svg.getAttribute("data-illustration")).toBe(illustration);
      expect(svg.getAttribute("stroke")).toBe("currentColor");
      expect(svg.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("deve expor role=img e aria-label quando ariaLabel for informado", async () => {
    const fixture = TestBed.createComponent(IllustrationHostComponent);
    fixture.componentInstance.name.set("lantern");
    fixture.componentInstance.ariaLabel.set("Gravura de lanterna");
    await fixture.whenStable();

    const svg = fixture.nativeElement.querySelector("svg") as SVGElement;
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Gravura de lanterna");
    expect(svg.getAttribute("aria-hidden")).toBeNull();
  });
});
