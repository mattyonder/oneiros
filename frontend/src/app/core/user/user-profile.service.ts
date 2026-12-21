import { HttpClient, HttpHeaders } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { API_CONFIG } from "../config/api.config";
import { IUpdateUserProfileRequestDto, IUserProfileDto } from "./models/user-profile-dto";

@Injectable({
  providedIn: "root",
})
export class UserProfileService {
  readonly #http = inject(HttpClient);

  baseUrl = inject(API_CONFIG).apiUrl.concat("/users/me");

  getProfile$(bearerToken?: string): Observable<IUserProfileDto> {
    return this.#http.get<IUserProfileDto>(this.baseUrl, this.#buildOptions(bearerToken));
  }

  updateProfile$(payload: IUpdateUserProfileRequestDto, bearerToken?: string): Observable<IUserProfileDto> {
    return this.#http.patch<IUserProfileDto>(this.baseUrl, payload, this.#buildOptions(bearerToken));
  }

  #buildOptions(bearerToken?: string): { headers?: HttpHeaders } {
    if (!bearerToken) return {};

    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${bearerToken}`,
      }),
    };
  }
}
