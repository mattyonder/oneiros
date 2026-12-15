import { Routes } from "@angular/router";
import { authGuard } from "../../core/auth/auth.guard";

export const TAXONOMY_ROUTES: Routes = [
  {
    path: "taxonomy",
    canActivate: [authGuard],
    loadComponent: () => import("./taxonomy.component").then((m) => m.TaxonomyComponent),
  },
];
