import { Component, signal } from "@angular/core";
import { RouterOutlet } from "@angular/router";

@Component({
  selector: "oneiros-root",
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <main class="min-h-screen flex items-center justify-center p-6">
      <h1 class="text-3xl font-semibold tracking-tight text-slate-100">{{ title() }}</h1>
    </main>

    <router-outlet />
  `,
  host: {
    class: "block",
  },
})
export class AppComponent {
  title = signal<string>("Oneiros");
}
