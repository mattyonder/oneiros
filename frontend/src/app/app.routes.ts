import { Routes } from "@angular/router";
import { authGuard } from "./core/auth/auth.guard";
import { AUTH_ROUTES } from "./features/auth/auth.routes";

export const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    redirectTo: "entries",
  },
  ...AUTH_ROUTES,
  {
    path: "entries",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/entries/entries-placeholder.component").then((m) => m.EntriesPlaceholderComponent),
  },
  {
    path: "**",
    redirectTo: "entries",
  },
];
