import { Component, input, output } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";
import { IPage } from "../../models/page-dto";

@Component({
  selector: "oneiros-pagination",
  standalone: true,
  imports: [TranslocoPipe],
  template: `
    @if (page().totalPages > 1) {
      <div class="mt-4 flex items-center justify-between gap-4 border-t border-slate-800 pt-4 text-xs text-slate-400">
        <span>
          {{ "common.pageOf" | transloco: { current: page().page + 1, total: page().totalPages } }}
        </span>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            [disabled]="page().first"
            (click)="onChangePage(page().page - 1)">
            {{ "common.previous" | transloco }}
          </button>

          <button
            type="button"
            class="rounded-lg border border-slate-700 px-3 py-1.5 font-medium text-slate-200 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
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
