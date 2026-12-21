import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../core/config/api.config";
import {
  IAnalyticsSummaryDto,
  IConstellationEntryItemDto,
  IConstellationGraphDto,
  ICooccurrenceGraphDto,
  IDreamClimateDto,
  IWeeklySummaryDto,
} from "./models/analytics-dto";
import {
  IAnalyticsFilter,
  IConstellationEntriesFilter,
  IConstellationGraphFilter,
  IDreamClimateFilter,
  IWeeklySummaryFilter,
} from "./models/analytics-filter";

@Injectable({
  providedIn: "root",
})
export class AnalyticsService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/analytics");

  getSummary$(filter: IAnalyticsFilter = {}): Observable<IAnalyticsSummaryDto> {
    const params = this.#toAnalyticsParams(filter);

    return this.#http.get<IAnalyticsSummaryDto>(`${this.baseUrl}/summary`, { params });
  }

  getGraph$(filter: IAnalyticsFilter = {}): Observable<ICooccurrenceGraphDto> {
    const params = this.#toAnalyticsParams({
      startDate: filter.startDate,
      endDate: filter.endDate,
    });

    return this.#http.get<ICooccurrenceGraphDto>(`${this.baseUrl}/graph`, { params });
  }

  getConstellation$(filter: IConstellationGraphFilter = {}): Observable<IConstellationGraphDto> {
    let params = new HttpParams();

    if (filter.centerType && filter.centerId) {
      params = params.set("centerType", filter.centerType).set("centerId", filter.centerId);
    }
    if (filter.depth) {
      params = params.set("depth", String(filter.depth));
    }
    if (filter.minFrequency) {
      params = params.set("minFrequency", String(filter.minFrequency));
    }
    if (typeof filter.includeDrafts === "boolean") {
      params = params.set("includeDrafts", String(filter.includeDrafts));
    }
    if (filter.startDate) {
      params = params.set("startDate", filter.startDate);
    }
    if (filter.endDate) {
      params = params.set("endDate", filter.endDate);
    }
    if (filter.limit) {
      params = params.set("limit", String(filter.limit));
    }

    return this.#http.get<IConstellationGraphDto>(`${this.baseUrl}/graph`, { params });
  }

  getConstellationEntries$(filter: IConstellationEntriesFilter): Observable<IConstellationEntryItemDto[]> {
    let params = new HttpParams().set("nodeType", filter.nodeType).set("nodeId", filter.nodeId);

    if (filter.connectedNodeType && filter.connectedNodeId) {
      params = params.set("connectedNodeType", filter.connectedNodeType).set("connectedNodeId", filter.connectedNodeId);
    }
    if (typeof filter.includeDrafts === "boolean") {
      params = params.set("includeDrafts", String(filter.includeDrafts));
    }
    if (filter.startDate) {
      params = params.set("startDate", filter.startDate);
    }
    if (filter.endDate) {
      params = params.set("endDate", filter.endDate);
    }
    if (filter.limit) {
      params = params.set("limit", String(filter.limit));
    }

    return this.#http.get<IConstellationEntryItemDto[]>(`${this.baseUrl}/graph/entries`, { params });
  }

  getClimate$(filter: IDreamClimateFilter = {}): Observable<IDreamClimateDto> {
    let params = new HttpParams();

    if (filter.month) {
      params = params.set("month", filter.month);
    }

    if (typeof filter.includeDrafts === "boolean") {
      params = params.set("includeDrafts", String(filter.includeDrafts));
    }

    return this.#http.get<IDreamClimateDto>(`${this.baseUrl}/climate`, { params });
  }

  getWeeklySummary$(filter: IWeeklySummaryFilter = {}): Observable<IWeeklySummaryDto> {
    let params = new HttpParams();

    if (filter.weekStart) {
      params = params.set("weekStart", filter.weekStart);
    }

    if (typeof filter.includeDrafts === "boolean") {
      params = params.set("includeDrafts", String(filter.includeDrafts));
    }

    return this.#http.get<IWeeklySummaryDto>(`${this.baseUrl}/weekly-summary`, { params });
  }

  #toAnalyticsParams(filter: IAnalyticsFilter): HttpParams {
    let params = new HttpParams();

    if (filter.startDate) {
      params = params.set("startDate", filter.startDate);
    }

    if (filter.endDate) {
      params = params.set("endDate", filter.endDate);
    }

    if (filter.period) {
      params = params.set("period", filter.period);
    }

    return params;
  }
}
