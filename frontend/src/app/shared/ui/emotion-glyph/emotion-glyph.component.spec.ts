import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { EMOTION_GLYPHS } from "../utils/emotion-palette.util";
import { EmotionGlyphComponent } from "./emotion-glyph.component";

@Component({
  standalone: true,
  imports: [EmotionGlyphComponent],
  template: `<oneiros-emotion-glyph [glyph]="glyph()" [ariaLabel]="ariaLabel()" />`,
})
class EmotionGlyphHostComponent {
  glyph = signal<string | null | undefined>("star");
  ariaLabel = signal<string | null>(null);
}

describe("EmotionGlyphComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmotionGlyphHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve renderizar todos os 8 glifos geométricos com currentColor", async () => {
    const fixture = TestBed.createComponent(EmotionGlyphHostComponent);

    for (const glyph of EMOTION_GLYPHS) {
      fixture.componentInstance.glyph.set(glyph);
      await fixture.whenStable();

      const svg = fixture.nativeElement.querySelector("svg") as SVGElement;
      expect(svg.getAttribute("data-glyph")).toBe(glyph);
      expect(svg.getAttribute("stroke")).toBe("currentColor");
      expect(svg.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("deve renderizar fallback geométrico para glifo nulo ou desconhecido e respeitar ariaLabel", async () => {
    const fixture = TestBed.createComponent(EmotionGlyphHostComponent);
    fixture.componentInstance.glyph.set(null);
    await fixture.whenStable();

    let svg = fixture.nativeElement.querySelector("svg") as SVGElement;
    expect(svg.getAttribute("data-glyph")).toBe("fallback");

    fixture.componentInstance.glyph.set("desconhecido");
    fixture.componentInstance.ariaLabel.set("Marcador emocional");
    await fixture.whenStable();

    svg = fixture.nativeElement.querySelector("svg") as SVGElement;
    expect(svg.getAttribute("data-glyph")).toBe("fallback");
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("Marcador emocional");
    expect(svg.getAttribute("aria-hidden")).toBeNull();
  });
});
