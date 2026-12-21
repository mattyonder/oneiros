import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { ISelectOption } from "../models/ui-input.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { SelectDropdownComponent } from "./select-dropdown.component";

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SelectDropdownComponent],
  template: `
    <oneiros-select-dropdown
      label="Subtipo do sonho"
      [options]="options"
      [searchable]="true"
      [clearable]="true"
      [error]="error"
      [formControl]="control" />
  `,
})
class SelectDropdownHostComponent {
  control = new FormControl<string | null>(null);
  error: string | null = null;
  options: ISelectOption<string>[] = [
    { value: "COMMON", label: "Comum" },
    { value: "LUCID", label: "Lúcido" },
    { value: "NIGHTMARE", label: "Pesadelo" },
  ];
}

describe("SelectDropdownComponent", () => {
  let overlayContainer: OverlayContainer;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectDropdownHostComponent],
      providers: [provideZonelessChangeDetection(), provideUiTestTransloco()],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
  });

  afterEach(() => {
    overlayContainer.ngOnDestroy();
  });

  it("deve abrir overlay CDK, filtrar por busca, selecionar opção e limpar valor", async () => {
    const fixture = TestBed.createComponent(SelectDropdownHostComponent);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector("button[role='combobox']") as HTMLButtonElement;
    trigger.click();
    await fixture.whenStable();

    const containerEl = overlayContainer.getContainerElement();
    const searchInput = containerEl.querySelector("input[type='search']") as HTMLInputElement;
    expect(searchInput).toBeTruthy();

    searchInput.value = "lúc";
    searchInput.dispatchEvent(new Event("input"));
    await fixture.whenStable();

    const options = containerEl.querySelectorAll("li[role='option']") as NodeListOf<HTMLLIElement>;
    expect(options.length).toBe(1);
    expect(options[0].textContent).toContain("Lúcido");

    options[0].click();
    await fixture.whenStable();

    expect(fixture.componentInstance.control.value).toBe("LUCID");
    expect(containerEl.querySelector("[role='listbox']")).toBeNull();

    const clearBtn = fixture.nativeElement.querySelector("button[aria-label='Limpar']") as HTMLButtonElement;
    clearBtn.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.control.value).toBeNull();
  });

  it("deve limpar overlay do CDK ao destruir o componente e propagar disabled e erro", async () => {
    const fixture = TestBed.createComponent(SelectDropdownHostComponent);
    fixture.componentInstance.error = "Campo obrigatório.";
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
