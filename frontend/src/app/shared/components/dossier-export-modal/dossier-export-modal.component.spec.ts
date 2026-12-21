import { HttpHeaders, provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../../../core/config/api.config";
import { FILE_DOWNLOAD_ADAPTER, IFileDownloadAdapter } from "../../../core/export/file-download.adapter";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { DossierExportModalComponent } from "./dossier-export-modal.component";

class DossierModalTranslocoLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({
      common: {
        cancel: "Cancelar",
        close: "Fechar",
      },
      ui: {
        clear: "Limpar",
        close: "Fechar",
        today: "Hoje",
        date: {
          rangePlaceholder: "Selecionar período",
          selectStart: "Data inicial",
          selectEnd: "Data final",
          invalidRange: "Intervalo inválido.",
          previousMonth: "Mês anterior",
          nextMonth: "Próximo mês",
          previousYear: "Ano anterior",
          nextYear: "Próximo ano",
        },
      },
      entry: {
        allTypes: "Todos os tipos",
        dream: "Sonho",
        reflection: "Reflexão",
      },
      export: {
        exporting: "Preparando arquivo...",
        dossier: {
          modalTitle: "Dossiê terapêutico em PDF",
          modalDescription: "Monte um documento editorial em ordem cronológica.",
          quickPeriod: "Atalhos de período",
          last30Days: "Últimos 30 dias",
          last90Days: "Últimos 90 dias",
          allTime: "Todo o período",
          periodLabel: "Recorte temporal",
          periodHint: "Deixe vazio para todo o histórico.",
          entryTypeLabel: "Tipos de registro",
          includeAssociationsLabel: "Incluir associações livres",
          includeAssociationsHint: "Mantém separado do relato bruto.",
          includeDraftsLabel: "Incluir rascunhos",
          includeDraftsHint: "Adiciona rascunhos do Modo Liminar.",
          neutralityNote: "Sem interpretações ou diagnósticos automáticos.",
          generateAction: "Gerar dossiê em PDF",
          success: "Dossiê terapêutico em PDF gerado com sucesso.",
          error: "Não foi possível gerar o dossiê em PDF agora.",
        },
      },
    });
  }
}

describe("DossierExportModalComponent", () => {
  let httpMock: HttpTestingController;
  let downloadAdapter: { download: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    downloadAdapter = { download: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [DossierExportModalComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        { provide: FILE_DOWNLOAD_ADAPTER, useValue: downloadAdapter as unknown as IFileDownloadAdapter },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
          },
          loader: DossierModalTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve aplicar atalho de período, alternar toggles de associações e rascunhos e baixar o PDF", async () => {
    const fixture = TestBed.createComponent(DossierExportModalComponent);
    const component = fixture.componentInstance;
    component.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="dossier-neutrality-note"]')?.textContent).toContain(
      "Sem interpretações ou diagnósticos automáticos."
    );

    (el.querySelector('[data-testid="dossier-preset-30"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    const range = component.dossierFg.controls.dateRange.value;
    expect(range.start).toBeTruthy();
    expect(range.end).toBeTruthy();

    const associationsSwitch = el.querySelector(
      '[data-testid="dossier-include-associations"] button[role="switch"]'
    ) as HTMLButtonElement;
    const draftsSwitch = el.querySelector(
      '[data-testid="dossier-include-drafts"] button[role="switch"]'
    ) as HTMLButtonElement;

    associationsSwitch.click();
    draftsSwitch.click();
    component.onSelectEntryType("DREAM");
    await fixture.whenStable();

    const submitBtn = el.querySelector('[data-testid="dossier-submit-button"]') as HTMLButtonElement;
    submitBtn.click();

    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/exports/dossier/pdf");
    expect(req.request.method).toBe("GET");
    expect(req.request.responseType).toBe("blob");
    expect(req.request.params.get("startDate")).toBe(range.start);
    expect(req.request.params.get("endDate")).toBe(range.end);
    expect(req.request.params.get("includeFreeAssociations")).toBe("false");
    expect(req.request.params.get("includeDrafts")).toBe("true");
    expect(req.request.params.get("entryType")).toBe("DREAM");

    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    req.flush(pdfBlob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-dossie-2026-12-21.pdf"',
      }),
    });
    await fixture.whenStable();

    expect(downloadAdapter.download).toHaveBeenCalledWith(pdfBlob, "oneiros-dossie-2026-12-21.pdf");
    expect(component.open()).toBe(false);
    expect(component.exporting()).toBe(false);
  });

  it("deve exibir mensagem de erro serena quando o download do dossiê falhar", async () => {
    const fixture = TestBed.createComponent(DossierExportModalComponent);
    const component = fixture.componentInstance;
    component.open.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    (el.querySelector('[data-testid="dossier-submit-button"]') as HTMLButtonElement).click();

    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/exports/dossier/pdf");
    req.flush(new Blob(["error"]), { status: 500, statusText: "Server Error" });
    await fixture.whenStable();

    expect(component.exporting()).toBe(false);
    expect(component.open()).toBe(true);
    expect(el.querySelector('[data-testid="dossier-error-message"]')?.textContent).toContain(
      "Não foi possível gerar o dossiê em PDF agora."
    );
  });
});
