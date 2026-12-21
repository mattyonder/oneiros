import { HttpErrorResponse, provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { API_CONFIG } from "../config/api.config";
import { PageRequest } from "../../shared/models/page-dto";
import { IRecallLogCreateResult, IRecallLogDto } from "./models/recall-log-dto";
import { RecallLogService } from "./recall-log.service";

describe("RecallLogService", () => {
  let service: RecallLogService;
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

    service = TestBed.inject(RecallLogService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve listar registros sem lembrança com intervalo de datas e paginação", () => {
    service
      .findRecallLogs$({ startDate: "2026-12-01", endDate: "2026-12-31" }, new PageRequest(0, 31, "loggedDate,desc"))
      .subscribe();

    const req = httpMock.expectOne(
      "http://localhost:8080/api/recall-logs?page=0&size=31&sort=loggedDate,desc&startDate=2026-12-01&endDate=2026-12-31"
    );
    expect(req.request.method).toBe("GET");
    req.flush({ content: [], page: 0, size: 31, totalElements: 0, totalPages: 0, first: true, last: true });
  });

  it("deve buscar registro de uma data específica e retornar null quando ausente", () => {
    let found: IRecallLogDto | null | undefined;
    service.findByDate$("2026-12-21").subscribe((res) => {
      found = res;
    });

    const req = httpMock.expectOne(
      "http://localhost:8080/api/recall-logs?page=0&size=1&sort=loggedDate,desc&startDate=2026-12-21&endDate=2026-12-21"
    );
    expect(req.request.method).toBe("GET");
    req.flush({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0, first: true, last: true });

    expect(found).toBeNull();
  });

  it("deve criar registro via POST /api/recall-logs e remover via DELETE", () => {
    const created: IRecallLogDto = {
      id: "rl-1",
      loggedDate: "2026-12-21",
      createdAt: "2026-12-21T06:15:00Z",
    };
    let response: IRecallLogDto | undefined;

    service.create$("2026-12-21").subscribe((res) => {
      response = res;
    });

    const postReq = httpMock.expectOne("http://localhost:8080/api/recall-logs");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({ loggedDate: "2026-12-21" });
    postReq.flush(created);

    expect(response).toEqual(created);

    service.delete$("rl-1").subscribe();
    const deleteReq = httpMock.expectOne("http://localhost:8080/api/recall-logs/rl-1");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);
  });

  it("deve tratar retorno 409 Conflict recuperando o registro existente sem falhar", () => {
    const existing: IRecallLogDto = {
      id: "rl-existing",
      loggedDate: "2026-12-21",
      createdAt: "2026-12-21T05:00:00Z",
    };
    let result: IRecallLogCreateResult | undefined;

    service.recordDay$("2026-12-21").subscribe((res) => {
      result = res;
    });

    const postReq = httpMock.expectOne("http://localhost:8080/api/recall-logs");
    expect(postReq.request.method).toBe("POST");
    postReq.flush({ message: "Já registrado" }, { status: 409, statusText: "Conflict" });

    const getReq = httpMock.expectOne(
      "http://localhost:8080/api/recall-logs?page=0&size=1&sort=loggedDate,desc&startDate=2026-12-21&endDate=2026-12-21"
    );
    expect(getReq.request.method).toBe("GET");
    getReq.flush({
      content: [existing],
      page: 0,
      size: 1,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
    });

    expect(result).toEqual({ log: existing, alreadyExists: true });
  });

  it("deve propagar erros diferentes de 409 no recordDay$", () => {
    let capturedError: unknown;

    service.recordDay$("2026-12-21").subscribe({
      error: (err) => {
        capturedError = err;
      },
    });

    const postReq = httpMock.expectOne("http://localhost:8080/api/recall-logs");
    postReq.flush({ message: "Erro interno" }, { status: 500, statusText: "Internal Server Error" });

    expect(capturedError).toBeInstanceOf(HttpErrorResponse);
    expect((capturedError as HttpErrorResponse).status).toBe(500);
  });
});
