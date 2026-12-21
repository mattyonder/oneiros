import { HttpHeaders, provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { firstValueFrom } from "rxjs";
import { vi } from "vitest";
import { API_CONFIG } from "../config/api.config";
import { ExportService, extractFilenameFromDisposition } from "./export.service";
import { FILE_DOWNLOAD_ADAPTER, IFileDownloadAdapter } from "./file-download.adapter";

describe("ExportService", () => {
  let service: ExportService;
  let httpMock: HttpTestingController;
  let downloadAdapter: { download: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    downloadAdapter = {
      download: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        { provide: FILE_DOWNLOAD_ADAPTER, useValue: downloadAdapter as unknown as IFileDownloadAdapter },
      ],
    });

    service = TestBed.inject(ExportService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve extrair nome do arquivo de Content-Disposition nos formatos padrão e UTF-8 com fallback seguro", () => {
    expect(
      extractFilenameFromDisposition('attachment; filename="2026-12-14-escada-em-espiral.md"', "fallback.md")
    ).toBe("2026-12-14-escada-em-espiral.md");
    expect(
      extractFilenameFromDisposition("attachment; filename*=UTF-8''2026-12-14-sonho-n%C3%ADtido.md", "fallback.md")
    ).toBe("2026-12-14-sonho-nítido.md");
    expect(extractFilenameFromDisposition(null, "oneiros-backup.json")).toBe("oneiros-backup.json");
  });

  it("deve exportar entrada individual em Markdown e acionar o adaptador de download com o nome do cabeçalho", async () => {
    const filenamePromise = firstValueFrom(service.exportEntryMarkdown$("entry-42"));

    const req = httpMock.expectOne("http://localhost:8080/api/exports/entries/entry-42/markdown");
    expect(req.request.method).toBe("GET");
    expect(req.request.responseType).toBe("blob");

    const blob = new Blob(['---\ntitle: "Escada"\n---\n'], { type: "text/markdown;charset=UTF-8" });
    req.flush(blob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="2026-12-14-escada.md"',
      }),
    });

    const filename = await filenamePromise;
    expect(filename).toBe("2026-12-14-escada.md");
    expect(downloadAdapter.download).toHaveBeenCalledWith(blob, "2026-12-14-escada.md");
  });

  it("deve repassar todos os filtros combinados na exportação Markdown em lote (.zip) e usar fallback se cabeçalho ausente", async () => {
    const filenamePromise = firstValueFrom(
      service.exportEntriesMarkdownZip$({
        query: "  oceano ",
        entryType: "DREAM",
        status: "DRAFT",
        dreamSubtype: "LUCID",
        symbolId: "sym-1",
        categoryId: "cat-1",
        emotionId: "emo-1",
        tagId: "tag-1",
        startDate: "2026-12-01",
        endDate: "2026-12-31",
      })
    );

    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/exports/entries/markdown");
    expect(req.request.method).toBe("GET");
    expect(req.request.responseType).toBe("blob");
    expect(req.request.params.get("q")).toBe("oceano");
    expect(req.request.params.get("entryType")).toBe("DREAM");
    expect(req.request.params.get("entryStatus")).toBe("DRAFT");
    expect(req.request.params.get("dreamSubtype")).toBe("LUCID");
    expect(req.request.params.get("symbolId")).toBe("sym-1");
    expect(req.request.params.get("categoryId")).toBe("cat-1");
    expect(req.request.params.get("emotionId")).toBe("emo-1");
    expect(req.request.params.get("tagId")).toBe("tag-1");
    expect(req.request.params.get("startDate")).toBe("2026-12-01");
    expect(req.request.params.get("endDate")).toBe("2026-12-31");

    const blob = new Blob(["zip-content"], { type: "application/zip" });
    req.flush(blob);

    const filename = await filenamePromise;
    expect(filename).toMatch(/^oneiros-obsidian-\d{4}-\d{2}-\d{2}\.zip$/);
    expect(downloadAdapter.download).toHaveBeenCalledWith(blob, filename);
  });

  it("deve baixar backup completo em JSON e propagar erro quando a API falhar", async () => {
    const successPromise = firstValueFrom(service.exportBackupJson$());

    const req = httpMock.expectOne("http://localhost:8080/api/exports/backup/json");
    expect(req.request.method).toBe("GET");
    expect(req.request.responseType).toBe("blob");

    const blob = new Blob(['{"schemaVersion":"2.0"}'], { type: "application/json" });
    req.flush(blob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-backup-2026-12-21.json"',
      }),
    });

    const filename = await successPromise;
    expect(filename).toBe("oneiros-backup-2026-12-21.json");
    expect(downloadAdapter.download).toHaveBeenCalledWith(blob, "oneiros-backup-2026-12-21.json");

    const errorPromise = firstValueFrom(service.exportBackupJson$());
    const failedReq = httpMock.expectOne("http://localhost:8080/api/exports/backup/json");
    failedReq.flush(new Blob(["error"]), { status: 500, statusText: "Server Error" });

    await expect(errorPromise).rejects.toMatchObject({ status: 500 });
  });

  it("deve baixar dossiê terapêutico em PDF enviando período, toggles e tipo de entrada", async () => {
    const filenamePromise = firstValueFrom(
      service.exportDossierPdf$({
        startDate: "2026-12-01",
        endDate: "2026-12-21",
        includeDrafts: true,
        includeFreeAssociations: false,
        entryType: "DREAM",
      })
    );

    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/exports/dossier/pdf");
    expect(req.request.method).toBe("GET");
    expect(req.request.responseType).toBe("blob");
    expect(req.request.params.get("startDate")).toBe("2026-12-01");
    expect(req.request.params.get("endDate")).toBe("2026-12-21");
    expect(req.request.params.get("includeDrafts")).toBe("true");
    expect(req.request.params.get("includeFreeAssociations")).toBe("false");
    expect(req.request.params.get("entryType")).toBe("DREAM");

    const pdfBlob = new Blob(["%PDF-1.4"], { type: "application/pdf" });
    req.flush(pdfBlob, {
      headers: new HttpHeaders({
        "Content-Disposition": 'attachment; filename="oneiros-dossie-2026-12-21.pdf"',
      }),
    });

    const filename = await filenamePromise;
    expect(filename).toBe("oneiros-dossie-2026-12-21.pdf");
    expect(downloadAdapter.download).toHaveBeenCalledWith(pdfBlob, "oneiros-dossie-2026-12-21.pdf");
  });
});
