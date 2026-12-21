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
import { EmptyStateComponent, InputTextComponent } from "../../../shared/ui";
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
    EmptyStateComponent,
    InputTextComponent,
    SymbolCategoryFormComponent,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="w-full sm:max-w-xs">
          <oneiros-input-text
            inputId="category-search"
            type="search"
            leadingIcon="search"
            [clearable]="true"
            [formControl]="searchControl"
            [placeholder]="'taxonomy.categories.searchPlaceholder' | transloco" />
        </div>

        <button
          type="button"
          class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-sm bg-accent-primary px-4 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
          (click)="openModal()">
          {{ "taxonomy.categories.add" | transloco }}
        </button>
      </div>

      @if (symbolCategoriesPage() && !symbolCategoriesLoading()) {
        <div class="flex flex-col gap-2.5">
          @for (category of symbolCategoriesPage()?.content ?? []; track category.id) {
            <article
              class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0 flex-auto">
                <h3 class="break-words text-sm font-semibold text-primary">{{ category.name }}</h3>
                @if (category.description) {
                  <p class="mt-1 break-words text-xs text-secondary">{{ category.description }}</p>
                }
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated/60 px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                  (click)="openModal(category)">
                  {{ "common.edit" | transloco }}
                </button>
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-status-error/45 bg-status-error-bg px-3.5 py-2 text-xs font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="deletingId() === category.id"
                  (click)="onDelete(category)">
                  {{ "common.delete" | transloco }}
                </button>
              </div>
            </article>
          } @empty {
            <oneiros-empty-state
              illustration="key"
              [title]="'taxonomy.categories.empty' | transloco"
              [description]="'emptyStates.taxonomy.description' | transloco"
              [actionLabel]="'taxonomy.categories.add' | transloco"
              (actionClick)="openModal()" />
          }
        </div>

        @if (symbolCategoriesPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-8 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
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
