import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PaginationComponent } from "../../../shared/components/pagination/pagination.component";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { debounceTimeAfterFirst } from "../../../shared/rxjs/debounce-time-after-first.operator";
import { ParamsSubjectBuilder } from "../../../shared/utils/params.util";
import { ISymbolCategoryDto } from "./models/symbol-category-dto";
import { ISymbolCategoryFilter } from "./models/symbol-category-filter";
import { SymbolCategoryFormComponent } from "./symbol-category-form/symbol-category-form.component";
import { SymbolCategoryService } from "./symbol-category.service";

@Component({
  selector: "oneiros-symbol-category-list",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    ModalContentComponent,
    PaginationComponent,
    SymbolCategoryFormComponent,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          [formControl]="searchControl"
          class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:max-w-xs"
          [placeholder]="'taxonomy.categories.searchPlaceholder' | transloco" />

        <button
          type="button"
          class="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          (click)="openModal()">
          {{ "taxonomy.categories.add" | transloco }}
        </button>
      </div>

      @if (symbolCategoriesPage() && !symbolCategoriesLoading()) {
        <div class="flex flex-col gap-2.5">
          @for (category of symbolCategoriesPage()?.content ?? []; track category.id) {
            <article
              class="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0 flex-auto">
                <h3 class="break-words text-sm font-semibold text-slate-100">{{ category.name }}</h3>
                @if (category.description) {
                  <p class="mt-1 break-words text-xs text-slate-400">{{ category.description }}</p>
                }
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
                  (click)="openModal(category)">
                  {{ "common.edit" | transloco }}
                </button>
                <button
                  type="button"
                  class="rounded-lg border border-rose-800/80 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="deletingId() === category.id"
                  (click)="onDelete(category)">
                  {{ "common.delete" | transloco }}
                </button>
              </div>
            </article>
          } @empty {
            <p class="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
              {{ "taxonomy.categories.empty" | transloco }}
            </p>
          }
        </div>

        @if (symbolCategoriesPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-8 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      }
    </div>

    @if (modalOpen()) {
      <oneiros-modal-content
        [title]="(selectedCategory() ? 'taxonomy.categories.editTitle' : 'taxonomy.categories.createTitle') | transloco"
        [(open)]="modalOpen"
        (closedModal)="closeModal()">
        <oneiros-symbol-category-form
          [categoryToEdit]="selectedCategory()"
          (emitCloseModal)="closeModal()"
          (emitCloseModalAfterSuccess)="closeModalAfterSuccess()" />
      </oneiros-modal-content>
    }
  `,
  host: {
    class: "block",
  },
})
export class SymbolCategoryListComponent extends BaseComponent implements OnInit {
  symbolCategoriesPage = signal<IPage<ISymbolCategoryDto> | null>(null);
  symbolCategoriesLoading = signal<boolean>(false);
  deletingId = signal<string | null>(null);
  modalOpen = signal<boolean>(false);
  selectedCategory = signal<ISymbolCategoryDto | null>(null);

  searchControl = this.fb.control<string | null>(null);
  params$ = new ParamsSubjectBuilder<ISymbolCategoryFilter>({}, new PageRequest(0, 10, "name,asc"));

  readonly #symbolCategoryService = inject(SymbolCategoryService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.#setupSearch();
    this.#fetchSymbolCategories();
  }

  openModal(category?: ISymbolCategoryDto): void {
    this.selectedCategory.set(category ?? null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.selectedCategory.set(null);
  }

  closeModalAfterSuccess(): void {
    this.closeModal();
    this.params$.apply();
  }

  onChangePage(page: number): void {
    this.params$.update({ pagination: new PageRequest(page, 10, "name,asc") }).apply();
  }

  onDelete(category: ISymbolCategoryDto): void {
    if (this.deletingId()) return;

    this.deletingId.set(category.id);

    this.#symbolCategoryService
      .delete$(category.id)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("taxonomy.categories.deleted"));
          this.params$.apply();
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupSearch(): void {
    this.searchControl.valueChanges
      .pipe(debounceTimeAfterFirst(300), takeUntilDestroyed(this.#destroyRef))
      .subscribe((name) => {
        this.params$
          .update({
            filters: { name: name ?? undefined },
            pagination: new PageRequest(0, 10, "name,asc"),
          })
          .apply();
      });
  }

  #fetchSymbolCategories(): void {
    this.params$
      .asObservable()
      .pipe(
        tap(() => this.symbolCategoriesLoading.set(true)),
        switchMap(({ filters, pagination }) =>
          this.#symbolCategoryService
            .findSymbolCategories$(filters, pagination)
            .pipe(finalize(() => this.symbolCategoriesLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.symbolCategoriesPage.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
