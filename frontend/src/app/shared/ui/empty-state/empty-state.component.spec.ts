import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { EmptyStateComponent } from "./empty-state.component";

@Component({
  standalone: true,
  imports: [EmptyStateComponent],
  template: `
    <oneiros-empty-state
      illustration="open-book"
      title="Seu caderno aguarda o primeiro relato"
      description="Registre fragmentos ou sonhos completos assim que acordar, no seu ritmo."
      actionLabel="Registrar primeira entrada"
      (actionClick)="clicks = clicks + 1" />
  `,
})
class EmptyStateHostComponent {
  clicks = 0;
}

describe("EmptyStateComponent", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyStateHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it("deve renderizar gravura, título editorial, microtexto acolhedor e emitir ação principal", async () => {
    const fixture = TestBed.createComponent(EmptyStateHostComponent);
    await fixture.whenStable();

    const svg = fixture.nativeElement.querySelector("svg") as SVGElement;
    const heading = fixture.nativeElement.querySelector("h2") as HTMLHeadingElement;
    const button = fixture.nativeElement.querySelector("button") as HTMLButtonElement;

    expect(svg.getAttribute("data-illustration")).toBe("open-book");
    expect(heading.classList.contains("oneiros-prose-title")).toBe(true);
    expect(heading.textContent).toContain("Seu caderno aguarda o primeiro relato");
    expect(fixture.nativeElement.textContent).toContain("Registre fragmentos ou sonhos completos");
    expect(button.textContent).toContain("Registrar primeira entrada");

    button.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.clicks).toBe(1);
  });
});
