import { HttpClient } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../../../core/config/api.config";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { toParams } from "../../../shared/utils/params.util";
import { IEmotionDto } from "./models/emotion-dto";
import { IEmotionFilter } from "./models/emotion-filter";
import { IEmotionForm } from "./models/emotion-form";

@Injectable({
  providedIn: "root",
})
export class EmotionService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/emotions");

  findEmotions$(filters: IEmotionFilter, pageRequest: PageRequest): Observable<IPage<IEmotionDto>> {
    const params = toParams(filters, pageRequest);

    return this.#http.get<IPage<IEmotionDto>>(this.baseUrl, { params });
  }

  create$(payload: IEmotionForm): Observable<IEmotionDto> {
    return this.#http.post<IEmotionDto>(this.baseUrl, payload);
  }

  update$(id: string, payload: IEmotionForm): Observable<IEmotionDto> {
    return this.#http.put<IEmotionDto>(`${this.baseUrl}/${id}`, payload);
  }

  delete$(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
