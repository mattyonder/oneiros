import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { toParams } from "../../../shared/utils/params.util";
import { ITagDto } from "./models/tag-dto";
import { ITagFilter } from "./models/tag-filter";
import { ITagForm } from "./models/tag-form";

@Injectable({
  providedIn: "root",
})
export class TagService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/tags");

  findTags$(filters: ITagFilter, pageRequest: PageRequest): Observable<IPage<ITagDto>> {
    const params = toParams(filters, pageRequest);

    return this.#http.get<IPage<ITagDto>>(this.baseUrl, { params });
  }

  create$(payload: ITagForm): Observable<ITagDto> {
    return this.#http.post<ITagDto>(this.baseUrl, payload);
  }

  update$(id: string, payload: ITagForm): Observable<ITagDto> {
    return this.#http.put<ITagDto>(`${this.baseUrl}/${id}`, payload);
  }

  delete$(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
