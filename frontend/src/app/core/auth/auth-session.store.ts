import { computed, Injectable, signal } from "@angular/core";
import { IAuthUserDto } from "./models/auth-dto";

@Injectable({
  providedIn: "root",
})
export class AuthSessionStore {
  #accessToken = signal<string | null>(null);
  accessToken = this.#accessToken.asReadonly();

  #currentUser = signal<IAuthUserDto | null>(null);
  currentUser = this.#currentUser.asReadonly();

  isAuthenticated = computed<boolean>(() => Boolean(this.#accessToken()));

  setSession(token: string, user: IAuthUserDto | null): void {
    this.#accessToken.set(token);
    this.#currentUser.set(user);
  }

  setUser(user: IAuthUserDto | null): void {
    this.#currentUser.set(user);
  }

  clear(): void {
    this.#accessToken.set(null);
    this.#currentUser.set(null);
  }
}
