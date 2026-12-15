import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { Router } from "@angular/router";
import { TranslocoService } from "@jsverse/transloco";
import { catchError, throwError } from "rxjs";
import { MessageService } from "../../shared/services/message.service";
import { API_CONFIG } from "../config/api.config";
import { AuthService } from "./auth.service";

const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/register"];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const apiConfig = inject(API_CONFIG);
  const authService = inject(AuthService);
  const router = inject(Router);
  const messageService = inject(MessageService);
  const transloco = inject(TranslocoService);

  const isApiRequest = req.url.startsWith(apiConfig.apiUrl);
  const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) => req.url.startsWith(`${apiConfig.apiUrl}${path}`));
  const token = authService.token();

  const authReq =
    isApiRequest && !isPublicAuthRequest && token && !req.headers.has("Authorization")
      ? req.clone({
          setHeaders: {
            Authorization: `Bearer ${token}`,
          },
        })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && isApiRequest && !isPublicAuthRequest) {
        authService.clearSession();
        messageService.showErrorMessage(transloco.translate("auth.sessionExpired"));
        router.navigate(["/login"]);
      }

      return throwError(() => error);
    })
  );
};
