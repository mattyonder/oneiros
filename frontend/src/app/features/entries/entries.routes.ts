import { Routes } from "@angular/router";
import { authGuard } from "../../core/auth/auth.guard";

export const ENTRIES_ROUTES: Routes = [
  {
    path: "entries",
    canActivate: [authGuard],
    loadComponent: () => import("./entry-list/entry-list.component").then((m) => m.EntryListComponent),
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
  {
    path: "entries/:id",
    canActivate: [authGuard],
    loadComponent: () => import("./entry-detail/entry-detail.component").then((m) => m.EntryDetailComponent),
  },
];
