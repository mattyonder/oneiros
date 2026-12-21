import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { catchError, map, Observable, of, throwError } from "rxjs";
import { API_CONFIG } from "../config/api.config";
import { IPage, PageRequest } from "../../shared/models/page-dto";
import { toParams } from "../../shared/utils/params.util";
import { IRecallLogCreateResult, IRecallLogDto } from "./models/recall-log-dto";
import { IRecallLogFilter } from "./models/recall-log-filter";

@Injectable({
  providedIn: "root",
})
export class RecallLogService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/recall-logs");

  findRecallLogs$(
    filters: IRecallLogFilter = {},
    pageRequest: PageRequest = new PageRequest(0, 31, "loggedDate,desc")
  ): Observable<IPage<IRecallLogDto>> {
    const params = toParams(filters, pageRequest);

    return this.#http.get<IPage<IRecallLogDto>>(this.baseUrl, { params });
  }

  findByDate$(loggedDate: string): Observable<IRecallLogDto | null> {
    return this.findRecallLogs$(
      { startDate: loggedDate, endDate: loggedDate },
      new PageRequest(0, 1, "loggedDate,desc")
    ).pipe(map((page) => page.content[0] ?? null));
  }

  create$(loggedDate?: string): Observable<IRecallLogDto> {
    const payload = loggedDate ? { loggedDate } : {};

    return this.#http.post<IRecallLogDto>(this.baseUrl, payload);
  }

  recordDay$(loggedDate: string): Observable<IRecallLogCreateResult> {
    return this.create$(loggedDate).pipe(
      map((log) => ({ log, alreadyExists: false })),
      catchError((error) => {
        if (error instanceof HttpErrorResponse && error.status === 409) {
          return this.findByDate$(loggedDate).pipe(
            map((existing) => ({ log: existing, alreadyExists: true })),
            catchError(() => of({ log: null, alreadyExists: true }))
          );
        }

        return throwError(() => error);
      })
    );
  }

  delete$(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
