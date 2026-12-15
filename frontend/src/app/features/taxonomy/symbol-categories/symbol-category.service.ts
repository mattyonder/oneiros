import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { toParams } from "../../../shared/utils/params.util";
import { ISymbolCategoryDto } from "./models/symbol-category-dto";
import { ISymbolCategoryFilter } from "./models/symbol-category-filter";
import { ISymbolCategoryForm } from "./models/symbol-category-form";

@Injectable({
  providedIn: "root",
})
export class SymbolCategoryService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/symbol-categories");

  findSymbolCategories$(
    filters: ISymbolCategoryFilter,
    pageRequest: PageRequest
  ): Observable<IPage<ISymbolCategoryDto>> {
    const params = toParams(filters, pageRequest);

    return this.#http.get<IPage<ISymbolCategoryDto>>(this.baseUrl, { params });
  }

  create$(payload: ISymbolCategoryForm): Observable<ISymbolCategoryDto> {
    return this.#http.post<ISymbolCategoryDto>(this.baseUrl, payload);
  }

  update$(id: string, payload: ISymbolCategoryForm): Observable<ISymbolCategoryDto> {
    return this.#http.put<ISymbolCategoryDto>(`${this.baseUrl}/${id}`, payload);
  }

  delete$(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
