import { Injectable, InjectionToken } from "@angular/core";

export interface ISessionStorageAdapter {
  getRefreshToken(): string | null;
  setRefreshToken(token: string | null): void;
  clear(): void;
}

export const SESSION_STORAGE_ADAPTER = new InjectionToken<ISessionStorageAdapter>("SESSION_STORAGE_ADAPTER");

@Injectable({
  providedIn: "root",
})
export class WebSessionStorageAdapter implements ISessionStorageAdapter {
  getRefreshToken(): string | null {
    return null;
  }

  setRefreshToken(): void {
    return;
  }

  clear(): void {
    return;
  }
}
