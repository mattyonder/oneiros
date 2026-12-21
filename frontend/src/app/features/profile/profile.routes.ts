import { Routes } from "@angular/router";
import { authGuard } from "../../core/auth/auth.guard";

export const PROFILE_ROUTES: Routes = [
  {
    path: "profile",
    canActivate: [authGuard],
    loadComponent: () => import("./profile.component").then((m) => m.ProfileComponent),
  },
];
