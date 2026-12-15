import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IPage } from "../../models/page-dto";
import { PaginationComponent } from "./pagination.component";

class PaginationTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        previous: "Anterior",
        next: "Próxima",
        pageOf: "Página {{current}} de {{total}}",
      },
    });
  }
}

function criarPagina(overrides: Partial<IPage<unknown>> = {}): IPage<unknown> {
  return {
    content: [],
    page: 0,
    size: 10,
    totalElements: 25,
    totalPages: 3,
    first: true,
    last: false,
    ...overrides,
  };
}

describe("PaginationComponent", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PaginationComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: PaginationTranslocoLoader,
        }),
      ],
    });
  });

  it("deve ocultar controles quando houver apenas uma página", async () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    fixture.componentRef.setInput("page", criarPagina({ totalPages: 1, totalElements: 4, last: true }));
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll("button").length).toBe(0);
  });

  it("deve exibir página atual e emitir pageChange ao navegar", async () => {
    const fixture = TestBed.createComponent(PaginationComponent);
    const emitted: number[] = [];
    fixture.componentInstance.pageChange.subscribe((nextPage) => emitted.push(nextPage));
    fixture.componentRef.setInput("page", criarPagina({ page: 1, first: false, last: false }));
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain("Página 2 de 3");

    const buttons = element.querySelectorAll("button");
    (buttons[0] as HTMLButtonElement).click();
    (buttons[1] as HTMLButtonElement).click();

    expect(emitted).toEqual([0, 2]);
  });
});
