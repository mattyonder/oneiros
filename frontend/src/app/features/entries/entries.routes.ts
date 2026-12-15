import { Routes } from "@angular/router";
import { authGuard } from "../../core/auth/auth.guard";

export const ENTRIES_ROUTES: Routes = [
  {
    path: "entries",
    canActivate: [authGuard],
    loadComponent: () => import("./entries-placeholder.component").then((m) => m.EntriesPlaceholderComponent),
  },
  {
    path: "entries/new",
    canActivate: [authGuard],
    loadComponent: () => import("./entry-form/entry-form.component").then((m) => m.EntryFormComponent),
  },
  {
    path: "entries/:id/edit",
    canActivate: [authGuard],
    loadComponent: () => import("./entry-form/entry-form.component").then((m) => m.EntryFormComponent),
  },
];
