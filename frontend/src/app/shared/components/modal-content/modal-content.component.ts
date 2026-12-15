import { Component, input, model, output } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";

@Component({
  selector: "oneiros-modal-content",
  standalone: true,
  imports: [TranslocoPipe],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()">
        <div
          class="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
          [class]="widthClass()">
          <header class="flex items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
            <h2 class="text-lg font-semibold text-slate-100">{{ title() }}</h2>
            <button
              type="button"
              class="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
              (click)="onClose()">
              {{ "common.close" | transloco }}
            </button>
          </header>

          <div class="overflow-y-auto px-6 py-5">
            <ng-content />
          </div>
        </div>
      </div>
    }
  `,
  host: {
    class: "contents",
  },
})
export class ModalContentComponent {
  title = input.required<string>();
  widthClass = input<string>("max-w-lg");
  open = model<boolean>(false);
  closedModal = output<void>();

  onClose(): void {
    this.open.set(false);
    this.closedModal.emit();
  }
}
