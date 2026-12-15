import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../../../core/config/api.config";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { IEntryDto } from "../models/entry-dto";
import { EntryDetailComponent } from "./entry-detail.component";

class EntryDetailTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        back: "Voltar",
        edit: "Editar",
        delete: "Excluir",
        cancel: "Cancelar",
        close: "Fechar",
        loading: "Carregando...",
      },
      entry: {
        dream: "Sonho",
        reflection: "Reflexão",
        subtypes: {
          COMMON: "Comum",
          RECURRENT: "Recorrente",
          LUCID: "Lúcido",
          NIGHTMARE: "Pesadelo",
          FRAGMENT: "Fragmento",
        },
        languages: {
          PT: "Português (PT)",
          EN: "Inglês (EN)",
        },
        detailSubtitle: "Leitura focada.",
        clarityBadge: "Clareza {{level}}/5",
        rawNarrative: "Relato descritivo",
        rawNarrativeHint: "Relato bruto.",
        freeAssociations: "Associações livres",
        freeAssociationsHint: "Notas posteriores.",
        noFreeAssociations: "Nenhuma nota de associação livre registrada para esta entrada.",
        taxonomySection: "Vínculos taxonômicos",
        noLinkedSymbols: "Nenhum símbolo vinculado.",
        noLinkedEmotions: "Nenhuma emoção vinculada.",
        noLinkedTags: "Nenhuma tag vinculada.",
        deleteConfirmTitle: "Excluir entrada",
        deleteConfirmMessage: "Excluir {{title}}?",
        deleted: "Entrada removida com sucesso.",
        notFound: "Entrada não encontrada.",
      },
      taxonomy: {
        symbols: "Símbolos",
        emotions: "Emoções",
        tags: "Tags",
      },
      error: {
        unexpected: "Erro inesperado.",
      },
    });
  }
}

function criarEntradaDetalhe(overrides: Partial<IEntryDto> = {}): IEntryDto {
  return {
    id: "entry-42",
    title: "Escada em espiral",
    entryType: "DREAM",
    dreamSubtype: "RECURRENT",
    clarityLevel: 5,
    language: "PT",
    occurredAt: "2026-12-14",
    rawNarrative: "Subia uma escada estreita de pedra cercada por janelas altas.",
    freeAssociations: "Lembrou a arquitetura da biblioteca antiga.",
    symbols: [{ id: "sym-1", categoryId: "cat-1", categoryName: "Arquitetura", name: "Escada" }],
    emotions: [{ id: "emo-1", name: "Curiosidade", colorHex: "#818CF8" }],
    tags: [{ id: "tag-1", name: "Recorrente" }],
    createdAt: "2026-12-14T08:00:00Z",
    updatedAt: "2026-12-14T08:30:00Z",
    ...overrides,
  };
}

describe("EntryDetailComponent", () => {
  let httpMock: HttpTestingController;
  let router: Router;

  function configurarModulo(entryId = "entry-42"): void {
    TestBed.configureTestingModule({
      imports: [EntryDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: entryId })),
          },
        },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: EntryDetailTranslocoLoader,
        }),
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  }

  afterEach(() => {
    httpMock.verify();
  });

  it("deve carregar a entrada e exibir relato bruto, associações livres e vínculos em blocos separados", async () => {
    configurarModulo("entry-42");
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    const getReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-42");
    expect(getReq.request.method).toBe("GET");
    getReq.flush(criarEntradaDetalhe());

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const rawBlock = element.querySelector("[data-testid='detail-raw-narrative']") as HTMLElement;
    const assocBlock = element.querySelector("[data-testid='detail-free-associations']") as HTMLElement;
    const taxonomyBlock = element.querySelector("[data-testid='detail-taxonomy']") as HTMLElement;
    const editLink = element.querySelector("[data-testid='detail-edit-link']") as HTMLAnchorElement;

    expect(element.querySelector("[data-testid='detail-dream-subtype']")?.textContent).toContain("Recorrente");
    expect(element.querySelector("[data-testid='detail-clarity-level']")?.textContent).toContain("Clareza 5/5");
    expect(rawBlock.textContent).toContain("Subia uma escada estreita de pedra cercada por janelas altas.");
    expect(rawBlock.textContent).not.toContain("Lembrou a arquitetura da biblioteca antiga.");
    expect(assocBlock.textContent).toContain("Lembrou a arquitetura da biblioteca antiga.");
    expect(taxonomyBlock.textContent).toContain("Escada");
    expect(taxonomyBlock.textContent).toContain("Arquitetura");
    expect(taxonomyBlock.textContent).toContain("Curiosidade");
    expect(taxonomyBlock.textContent).toContain("#Recorrente");
    expect(editLink.getAttribute("href")).toBe("/entries/entry-42/edit");
  });

  it("deve omitir metadados de sonho em reflexões e exibir aviso neutro sem associações livres", async () => {
    configurarModulo("entry-50");
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-50").flush(
      criarEntradaDetalhe({
        id: "entry-50",
        title: "Anotação matinal",
        entryType: "REFLECTION",
        dreamSubtype: null,
        clarityLevel: null,
        language: "EN",
        rawNarrative: "Quiet morning observation.",
        freeAssociations: null,
        symbols: [],
        emotions: [],
        tags: [],
      })
    );

    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector("[data-testid='detail-dream-subtype']")).toBeNull();
    expect(element.querySelector("[data-testid='detail-clarity-level']")).toBeNull();
    expect(element.querySelector("[data-testid='detail-free-associations']")?.textContent).toContain(
      "Nenhuma nota de associação livre registrada para esta entrada."
    );
  });

  it("deve excluir a entrada após confirmação no modal e redirecionar para a linha do tempo", async () => {
    configurarModulo("entry-42");
    const navigateSpy = vi.spyOn(router, "navigateByUrl").mockResolvedValue(true);
    const fixture = TestBed.createComponent(EntryDetailComponent);
    fixture.detectChanges();

    httpMock.expectOne("http://localhost:8080/api/entries/entry-42").flush(criarEntradaDetalhe());
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    (element.querySelector("[data-testid='detail-delete-button']") as HTMLButtonElement).click();
    await fixture.whenStable();

    (element.querySelector("[data-testid='confirm-delete-entry']") as HTMLButtonElement).click();

    const deleteReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-42");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith("/entries");
  });
});
