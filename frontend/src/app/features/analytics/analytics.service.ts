import { HttpClient, HttpParams } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../core/config/api.config";
import { IAnalyticsSummaryDto, ICooccurrenceGraphDto } from "./models/analytics-dto";
import { IAnalyticsFilter } from "./models/analytics-filter";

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
