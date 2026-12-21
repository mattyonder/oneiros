import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../core/config/api.config";
import { IPage, PageRequest } from "../../shared/models/page-dto";
import { toParams } from "../../shared/utils/params.util";
import { IEntryDto } from "./models/entry-dto";
import { IEntryFilter } from "./models/entry-filter";
import { IEntryForm, IPatchEntryPayload, IQuickEntryForm } from "./models/entry-form";

@Injectable({
  providedIn: "root",
})
export class EntryService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/entries");

  findEntries$(filters: IEntryFilter, pageRequest: PageRequest): Observable<IPage<IEntryDto>> {
    const params = toParams(filters, pageRequest);

    return this.#http.get<IPage<IEntryDto>>(this.baseUrl, { params });
  }

  findById$(id: string): Observable<IEntryDto> {
    return this.#http.get<IEntryDto>(`${this.baseUrl}/${id}`);
  }

  create$(payload: IEntryForm | IQuickEntryForm): Observable<IEntryDto> {
    return this.#http.post<IEntryDto>(this.baseUrl, payload);
  }

  update$(id: string, payload: IEntryForm): Observable<IEntryDto> {
    return this.#http.put<IEntryDto>(`${this.baseUrl}/${id}`, payload);
  }

  patch$(id: string, payload: IPatchEntryPayload): Observable<IEntryDto> {
    return this.#http.patch<IEntryDto>(`${this.baseUrl}/${id}`, payload);
  }

  updateFreeAssociations$(id: string, freeAssociations: string | null): Observable<IEntryDto> {
    return this.#http.patch<IEntryDto>(`${this.baseUrl}/${id}/free-associations`, { freeAssociations });
  }

  delete$(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
