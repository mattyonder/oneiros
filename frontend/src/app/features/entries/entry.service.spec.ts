import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { API_CONFIG } from "../../core/config/api.config";
import { PageRequest } from "../../shared/models/page-dto";
import { EntryService } from "./entry.service";

describe("EntryService", () => {
  let service: EntryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
      ],
    });

    service = TestBed.inject(EntryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve consultar entradas com filtros combinados e paginação", () => {
    service
      .findEntries$(
        { query: "oceano", entryType: "DREAM", startDate: "2026-12-01" },
        new PageRequest(0, 10, "occurredAt,desc")
      )
      .subscribe();

    const req = httpMock.expectOne(
      "http://localhost:8080/api/entries?page=0&size=10&sort=occurredAt,desc&query=oceano&entryType=DREAM&startDate=2026-12-01"
    );
    expect(req.request.method).toBe("GET");
    req.flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });
  });

  it("deve enviar PATCH para atualizar apenas associações livres e DELETE para remover entrada", () => {
    service.updateFreeAssociations$("entry-1", "Nota posterior").subscribe();
    const patchReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-1/free-associations");
    expect(patchReq.request.method).toBe("PATCH");
    expect(patchReq.request.body).toEqual({ freeAssociations: "Nota posterior" });
    patchReq.flush({});

    service.delete$("entry-1").subscribe();
    const deleteReq = httpMock.expectOne("http://localhost:8080/api/entries/entry-1");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);
  });

  it("deve permitir captura rápida sem título como DRAFT e filtro por status", () => {
    service
      .create$({
        title: null,
        entryType: "DREAM",
        entryStatus: "DRAFT",
        occurredAt: "2026-12-21",
        rawNarrative: "Fragmento liminar ao despertar.",
      })
      .subscribe();

    const postReq = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({
      title: null,
      entryType: "DREAM",
      entryStatus: "DRAFT",
      occurredAt: "2026-12-21",
      rawNarrative: "Fragmento liminar ao despertar.",
    });
    postReq.flush({ id: "entry-draft-1", title: null, entryStatus: "DRAFT", version: 0 });

    service.findEntries$({ status: "DRAFT" }, new PageRequest(0, 10, "occurredAt,desc")).subscribe();
    const listReq = httpMock.expectOne(
      "http://localhost:8080/api/entries?page=0&size=10&sort=occurredAt,desc&status=DRAFT"
    );
    expect(listReq.request.method).toBe("GET");
    listReq.flush({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });
  });
});
