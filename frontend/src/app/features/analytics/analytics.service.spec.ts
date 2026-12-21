import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { API_CONFIG } from "../../core/config/api.config";
import { AnalyticsService } from "./analytics.service";

describe("AnalyticsService", () => {
  let service: AnalyticsService;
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

    service = TestBed.inject(AnalyticsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("deve consultar summary com startDate, endDate e period opcionais", () => {
    service.getSummary$({ startDate: "2026-11-01", endDate: "2026-12-15", period: "WEEK" }).subscribe();

    const req = httpMock.expectOne(
      "http://localhost:8080/api/analytics/summary?startDate=2026-11-01&endDate=2026-12-15&period=WEEK"
    );
    expect(req.request.method).toBe("GET");
    req.flush({});
  });

  it("deve consultar graph apenas com recorte de datas sem enviar period", () => {
    service.getGraph$({ startDate: "2026-11-01", endDate: "2026-12-15", period: "WEEK" }).subscribe();

    const req = httpMock.expectOne("http://localhost:8080/api/analytics/graph?startDate=2026-11-01&endDate=2026-12-15");
    expect(req.request.method).toBe("GET");
    req.flush({ nodes: [], edges: [] });
  });

  it("deve consultar climate enviando month e includeDrafts", () => {
    service.getClimate$({ month: "2026-12", includeDrafts: true }).subscribe();

    const req = httpMock.expectOne("http://localhost:8080/api/analytics/climate?month=2026-12&includeDrafts=true");
    expect(req.request.method).toBe("GET");
    req.flush({});
  });

  it("deve consultar weekly-summary enviando weekStart e includeDrafts", () => {
    service.getWeeklySummary$({ weekStart: "2026-12-14", includeDrafts: false }).subscribe();

    const req = httpMock.expectOne(
      "http://localhost:8080/api/analytics/weekly-summary?weekStart=2026-12-14&includeDrafts=false"
    );
    expect(req.request.method).toBe("GET");
    req.flush({});
  });

  it("deve consultar constelação centrada enviando centerType, centerId, depth, minFrequency e includeDrafts", () => {
    service
      .getConstellation$({
        centerType: "SYMBOL",
        centerId: "sym-1",
        depth: 2,
        minFrequency: 2,
        includeDrafts: true,
        startDate: "2026-12-01",
        endDate: "2026-12-31",
      })
      .subscribe();

    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/analytics/graph");
    expect(req.request.method).toBe("GET");
    expect(req.request.params.get("centerType")).toBe("SYMBOL");
    expect(req.request.params.get("centerId")).toBe("sym-1");
    expect(req.request.params.get("depth")).toBe("2");
    expect(req.request.params.get("minFrequency")).toBe("2");
    expect(req.request.params.get("includeDrafts")).toBe("true");
    expect(req.request.params.get("startDate")).toBe("2026-12-01");
    expect(req.request.params.get("endDate")).toBe("2026-12-31");
    req.flush({});
  });

  it("deve consultar entradas vinculadas ao nó ou par conectado via /api/analytics/graph/entries", () => {
    service
      .getConstellationEntries$({
        nodeType: "SYMBOL",
        nodeId: "sym-1",
        connectedNodeType: "EMOTION",
        connectedNodeId: "emo-1",
        includeDrafts: false,
      })
      .subscribe();

    const req = httpMock.expectOne((request) => request.url === "http://localhost:8080/api/analytics/graph/entries");
    expect(req.request.method).toBe("GET");
    expect(req.request.params.get("nodeType")).toBe("SYMBOL");
    expect(req.request.params.get("nodeId")).toBe("sym-1");
    expect(req.request.params.get("connectedNodeType")).toBe("EMOTION");
    expect(req.request.params.get("connectedNodeId")).toBe("emo-1");
    expect(req.request.params.get("includeDrafts")).toBe("false");
    req.flush([]);
  });
});
