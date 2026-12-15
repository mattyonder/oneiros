import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { toParams } from "../../../shared/utils/params.util";
import { ISymbolDto } from "./models/symbol-dto";
import { ISymbolFilter } from "./models/symbol-filter";
import { ISymbolForm } from "./models/symbol-form";

@Injectable({
  providedIn: "root",
})
export class SymbolService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/symbols");

  findSymbols$(filters: ISymbolFilter, pageRequest: PageRequest): Observable<IPage<ISymbolDto>> {
    const params = toParams(filters, pageRequest);

    return this.#http.get<IPage<ISymbolDto>>(this.baseUrl, { params });
  }

  create$(payload: ISymbolForm): Observable<ISymbolDto> {
    return this.#http.post<ISymbolDto>(this.baseUrl, payload);
  }

  update$(id: string, payload: ISymbolForm): Observable<ISymbolDto> {
    return this.#http.put<ISymbolDto>(`${this.baseUrl}/${id}`, payload);
  }

  delete$(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
