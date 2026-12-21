import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { Router } from "@angular/router";
import { TranslocoService } from "@jsverse/transloco";
import { catchError, switchMap, throwError } from "rxjs";
import { MessageService } from "../../shared/services/message.service";
import { API_CONFIG } from "../config/api.config";
import { AuthService } from "./auth.service";

const AUTH_ROUTE_PREFIX = "/auth/";
const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];
const REFRESH_RETRIED = new HttpContextToken<boolean>(() => false);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const apiConfig = inject(API_CONFIG);
  const authService = inject(AuthService);
  const router = inject(Router);
  const messageService = inject(MessageService);
  const transloco = inject(TranslocoService);

  const isApiRequest = req.url.startsWith(apiConfig.apiUrl);
  const isAuthEndpoint = req.url.startsWith(`${apiConfig.apiUrl}${AUTH_ROUTE_PREFIX}`);
  const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) => req.url.startsWith(`${apiConfig.apiUrl}${path}`));
  const token = authService.token();

  let preparedReq = req;

  if (isAuthEndpoint && !preparedReq.withCredentials) {
    preparedReq = preparedReq.clone({ withCredentials: true });
  }

  if (isApiRequest && !isPublicAuthRequest && token && !preparedReq.headers.has("Authorization")) {
    preparedReq = preparedReq.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return next(preparedReq).pipe(
    catchError((error: unknown) => {
      const canAttemptRefresh =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isApiRequest &&
        !isAuthEndpoint &&
        !preparedReq.context.get(REFRESH_RETRIED);

      if (!canAttemptRefresh) {
        return throwError(() => error);
      }

      return authService.refreshSession$().pipe(
        switchMap((newToken) => {
          const retriedReq = preparedReq.clone({
            context: preparedReq.context.set(REFRESH_RETRIED, true),
            setHeaders: {
              Authorization: `Bearer ${newToken}`,
            },
          });

          return next(retriedReq);
        }),
        catchError((refreshError: unknown) => {
          authService.clearSession();
          messageService.showErrorMessage(transloco.translate("auth.sessionExpired"));
          router.navigate(["/login"]);

          return throwError(() => refreshError);
        })
      );
    })
  );
};
