import { Routes } from "@angular/router";
import { authGuard } from "../../core/auth/auth.guard";

export const LIMINAR_ROUTES: Routes = [
  {
    path: "liminar",
    canActivate: [authGuard],
    loadComponent: () => import("./liminar-capture/liminar-capture.component").then((m) => m.LiminarCaptureComponent),
  },
];
