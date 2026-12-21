import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PaginationComponent } from "../../../shared/components/pagination/pagination.component";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { debounceTimeAfterFirst } from "../../../shared/rxjs/debounce-time-after-first.operator";
import { EmptyStateComponent, InputTextComponent, ISelectOption, SelectDropdownComponent } from "../../../shared/ui";
import { ParamsSubjectBuilder } from "../../../shared/utils/params.util";
import { ISymbolCategoryDto } from "../symbol-categories/models/symbol-category-dto";
import { SymbolCategoryService } from "../symbol-categories/symbol-category.service";
import { ISymbolDto } from "./models/symbol-dto";
import { ISymbolFilter } from "./models/symbol-filter";
import { SymbolFormComponent } from "./symbol-form/symbol-form.component";
import { SymbolService } from "./symbol.service";

@Component({
  selector: "oneiros-symbol-list",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    ModalContentComponent,
    PaginationComponent,
    EmptyStateComponent,
    InputTextComponent,
    SelectDropdownComponent,
    SymbolFormComponent,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <div class="w-full sm:max-w-xs">
            <oneiros-input-text
              inputId="symbol-search"
              type="search"
              leadingIcon="search"
              [clearable]="true"
              [formControl]="searchControl"
              [placeholder]="'taxonomy.symbol.searchPlaceholder' | transloco" />
          </div>

          <div class="w-full sm:max-w-xs">
            <oneiros-select-dropdown
              inputId="symbol-category-filter"
              [formControl]="categoryFilterControl"
              [placeholder]="'taxonomy.symbol.allCategories' | transloco"
              [options]="categoryOptions()"
              [searchable]="true"
              [clearable]="true" />
          </div>
        </div>

        <button
          type="button"
          class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-sm bg-accent-primary px-4 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
          (click)="openModal()">
          {{ "taxonomy.symbol.add" | transloco }}
        </button>
      </div>

      @if (symbolsPage() && !symbolsLoading()) {
        <div class="flex flex-col gap-2.5">
          @for (symbol of symbolsPage()?.content ?? []; track symbol.id) {
            <article
              class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-surface p-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0 flex-auto">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="break-words text-sm font-semibold text-primary">{{ symbol.name }}</h3>
                  @if (symbol.categoryName) {
                    <span
                      class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5 text-xs text-secondary">
                      {{ symbol.categoryName }}
                    </span>
                  }
                </div>
                @if (symbol.personalNotes) {
                  <p class="oneiros-prose-associations mt-1.5 whitespace-pre-line break-words text-secondary">
                    {{ symbol.personalNotes }}
                  </p>
                }
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated/60 px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                  (click)="openModal(symbol)">
                  {{ "common.edit" | transloco }}
                </button>
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-status-error/45 bg-status-error-bg px-3.5 py-2 text-xs font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="deletingId() === symbol.id"
                  (click)="onDelete(symbol)">
                  {{ "common.delete" | transloco }}
                </button>
              </div>
            </article>
          } @empty {
            <oneiros-empty-state
              illustration="labyrinth"
              [title]="'taxonomy.symbol.empty' | transloco"
              [description]="'emptyStates.taxonomy.description' | transloco"
              [actionLabel]="'taxonomy.symbol.add' | transloco"
              (actionClick)="openModal()" />
          }
        </div>

        @if (symbolsPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-8 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      }
    </div>

    @if (modalOpen()) {
      <oneiros-modal-content
        [title]="(selectedSymbol() ? 'taxonomy.symbol.editTitle' : 'taxonomy.symbol.createTitle') | transloco"
        [(open)]="modalOpen"
        (closedModal)="closeModal()">
        <oneiros-symbol-form
          [categories]="categories()"
          [symbolToEdit]="selectedSymbol()"
          (emitCloseModal)="closeModal()"
          (emitCloseModalAfterSuccess)="closeModalAfterSuccess()" />
      </oneiros-modal-content>
    }
  `,
  host: {
    class: "block",
  },
})
export class SymbolListComponent extends BaseComponent implements OnInit {
  symbolsPage = signal<IPage<ISymbolDto> | null>(null);
  symbolsLoading = signal<boolean>(false);
  categories = signal<ISymbolCategoryDto[]>([]);
  deletingId = signal<string | null>(null);
  modalOpen = signal<boolean>(false);
  selectedSymbol = signal<ISymbolDto | null>(null);

  categoryOptions = computed<ISelectOption<string>[]>(() =>
    this.categories().map((category) => ({
      value: category.id,
      label: category.name,
    }))
  );

  searchControl = this.fb.control<string | null>(null);
  categoryFilterControl = this.fb.control<string | null>(null);
  params$ = new ParamsSubjectBuilder<ISymbolFilter>({}, new PageRequest(0, 10, "name,asc"));

  readonly #symbolService = inject(SymbolService);
  readonly #symbolCategoryService = inject(SymbolCategoryService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.#loadCategories();
    this.#setupSearch();
    this.#setupCategoryFilter();
    this.#fetchSymbols();
  }

  openModal(symbol?: ISymbolDto): void {
    this.selectedSymbol.set(symbol ?? null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.selectedSymbol.set(null);
  }

  closeModalAfterSuccess(): void {
    this.closeModal();
    this.params$.apply();
  }

  onChangePage(page: number): void {
    this.params$.update({ pagination: new PageRequest(page, 10, "name,asc") }).apply();
  }

  onDelete(symbol: ISymbolDto): void {
    if (this.deletingId()) return;

    this.deletingId.set(symbol.id);

    this.#symbolService
      .delete$(symbol.id)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("taxonomy.symbol.deleted"));
          this.params$.apply();
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #loadCategories(): void {
    this.#symbolCategoryService
      .findSymbolCategories$({}, new PageRequest(0, 100, "name,asc"))
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: (res) => this.categories.set(res.content),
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

  #setupCategoryFilter(): void {
    this.categoryFilterControl.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((categoryId) => {
      this.params$
        .update({
          filters: { categoryId: categoryId ?? undefined },
          pagination: new PageRequest(0, 10, "name,asc"),
        })
        .apply();
    });
  }

  #fetchSymbols(): void {
    this.params$
      .asObservable()
      .pipe(
        tap(() => this.symbolsLoading.set(true)),
        switchMap(({ filters, pagination }) =>
          this.#symbolService.findSymbols$(filters, pagination).pipe(finalize(() => this.symbolsLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.symbolsPage.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
