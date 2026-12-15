import { Routes } from "@angular/router";
import { authGuard } from "../../core/auth/auth.guard";

export const ANALYTICS_ROUTES: Routes = [
  {
    path: "analytics",
    canActivate: [authGuard],
    loadComponent: () => import("./analytics.component").then((m) => m.AnalyticsComponent),
  },
];
