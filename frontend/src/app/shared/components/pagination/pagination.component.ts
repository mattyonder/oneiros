import { Component, input, output } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";
import { IPage } from "../../models/page-dto";

@Component({
  selector: "oneiros-pagination",
  standalone: true,
  imports: [TranslocoPipe],
  template: `
    @if (page().totalPages > 1) {
      <div
        class="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle/80 pt-4 text-xs text-secondary">
        <span>
          {{ "common.pageOf" | transloco: { current: page().page + 1, total: page().totalPages } }}
        </span>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="min-h-11 rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 font-medium text-primary transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="page().first"
            (click)="onChangePage(page().page - 1)">
            {{ "common.previous" | transloco }}
          </button>

          <button
            type="button"
            class="min-h-11 rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 font-medium text-primary transition-colors hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="page().last"
            (click)="onChangePage(page().page + 1)">
            {{ "common.next" | transloco }}
          </button>
        </div>
      </div>
    }
  `,
  host: {
    class: "block",
  },
})
export class PaginationComponent {
  page = input.required<IPage<any>>();
  pageChange = output<number>();

  onChangePage(nextPage: number): void {
    if (nextPage < 0 || nextPage >= this.page().totalPages) return;
    this.pageChange.emit(nextPage);
  }
}
