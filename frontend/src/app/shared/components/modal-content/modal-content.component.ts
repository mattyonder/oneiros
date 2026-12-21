import { A11yModule } from "@angular/cdk/a11y";
import { Component, HostListener, input, model, output } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";

@Component({
  selector: "oneiros-modal-content",
  standalone: true,
  imports: [A11yModule, TranslocoPipe],
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4 oneiros-overlay-backdrop"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="title()"
        (click)="onClose()">
        <div
          cdkTrapFocus
          [cdkTrapFocusAutoCapture]="true"
          class="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-organic-lg border border-border-subtle bg-surface shadow-2xl safe-bottom sm:rounded-organic-lg"
          [class]="widthClass()"
          (click)="$event.stopPropagation()">
          <header class="flex items-center justify-between gap-4 border-b border-border-subtle/80 px-5 py-4 sm:px-6">
            <h2 class="oneiros-prose-title text-lg font-semibold text-primary">{{ title() }}</h2>
            <button
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-organic-sm px-3 py-1.5 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
              (click)="onClose()">
              {{ "common.close" | transloco }}
            </button>
          </header>

          <div class="overflow-y-auto px-5 py-5 sm:px-6">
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

  @HostListener("document:keydown.escape")
  onEscapeKey(): void {
    if (!this.open()) return;

    this.onClose();
  }

  onClose(): void {
    this.open.set(false);
    this.closedModal.emit();
  }
}
