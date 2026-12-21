import { Routes } from "@angular/router";
import { ANALYTICS_ROUTES } from "./features/analytics/analytics.routes";
import { AUTH_ROUTES } from "./features/auth/auth.routes";
import { ENTRIES_ROUTES } from "./features/entries/entries.routes";
import { LIMINAR_ROUTES } from "./features/liminar/liminar.routes";
import { PROFILE_ROUTES } from "./features/profile/profile.routes";
import { TAXONOMY_ROUTES } from "./features/taxonomy/taxonomy.routes";

export const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    redirectTo: "entries",
  },
  ...AUTH_ROUTES,
  ...LIMINAR_ROUTES,
  ...ENTRIES_ROUTES,
  ...TAXONOMY_ROUTES,
  ...ANALYTICS_ROUTES,
  ...PROFILE_ROUTES,
  {
    path: "**",
    redirectTo: "entries",
  },
];
