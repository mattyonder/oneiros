import { DatePipe, NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize, forkJoin, merge, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PaginationComponent } from "../../../shared/components/pagination/pagination.component";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { debounceTimeAfterFirst } from "../../../shared/rxjs/debounce-time-after-first.operator";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import { ParamsSubjectBuilder } from "../../../shared/utils/params.util";
import { EmotionService } from "../../taxonomy/emotions/emotion.service";
import { IEmotionDto } from "../../taxonomy/emotions/models/emotion-dto";
import { ISymbolCategoryDto } from "../../taxonomy/symbol-categories/models/symbol-category-dto";
import { SymbolCategoryService } from "../../taxonomy/symbol-categories/symbol-category.service";
import { ISymbolDto } from "../../taxonomy/symbols/models/symbol-dto";
import { SymbolService } from "../../taxonomy/symbols/symbol.service";
import { ITagDto } from "../../taxonomy/tags/models/tag-dto";
import { TagService } from "../../taxonomy/tags/tag.service";
import { EntryService } from "../entry.service";
import { DREAM_SUBTYPES, EntryType, IEntryDto } from "../models/entry-dto";
import { IEntryFilter, IEntryFilterForm } from "../models/entry-filter";

const DEFAULT_ENTRIES_SORT = "occurredAt,desc";
const DEFAULT_ENTRIES_PAGE_SIZE = 10;

@Component({
  selector: "oneiros-entry-list",
  standalone: true,
  imports: [
    DatePipe,
    NgClass,
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    ModalContentComponent,
    PaginationComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col gap-1">
          <h1 class="text-2xl font-semibold tracking-tight text-slate-100">
            {{ "entry.timelineTitle" | transloco }}
          </h1>
          <p class="text-sm text-slate-400">
            {{ "entry.timelineSubtitle" | transloco }}
          </p>
        </div>

        <a
          class="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          routerLink="/entries/new">
          {{ "entry.newEntry" | transloco }}
        </a>
      </header>

      <form
        class="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
        [formGroup]="entryFilterFg">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            id="entry-search-query"
            type="search"
            formControlName="query"
            data-testid="entry-search-input"
            class="w-full flex-auto rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            [placeholder]="'entry.searchPlaceholder' | transloco"
            [attr.aria-label]="'common.search' | transloco" />

          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="toggle-filters-button"
              class="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-indigo-500 bg-indigo-600/20 text-indigo-200': filtersOpen(),
                'border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800': !filtersOpen(),
              }"
              [attr.aria-expanded]="filtersOpen()"
              (click)="onToggleFilters()">
              <span>{{ "entry.toggleFilters" | transloco }}</span>
              @if (activeFiltersCount() > 0) {
                <span
                  class="inline-flex min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                  {{ activeFiltersCount() }}
                </span>
              }
            </button>

            @if (hasActiveFilters()) {
              <button
                type="button"
                data-testid="clear-filters-button"
                class="rounded-lg border border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                (click)="onClearFilters()">
                {{ "entry.clearFilters" | transloco }}
              </button>
            }
          </div>
        </div>

        @if (filtersOpen()) {
          <div
            class="grid gap-3 border-t border-slate-800 pt-4 sm:grid-cols-2 lg:grid-cols-3"
            data-testid="combined-filters-panel">
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-entry-type">
                {{ "entry.filterEntryType" | transloco }}
              </label>
              <select
                id="filter-entry-type"
                formControlName="entryType"
                data-testid="filter-entry-type"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option [ngValue]="null">{{ "entry.allTypes" | transloco }}</option>
                <option value="DREAM">{{ "entry.dream" | transloco }}</option>
                <option value="REFLECTION">{{ "entry.reflection" | transloco }}</option>
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-dream-subtype">
                {{ "entry.filterDreamSubtype" | transloco }}
              </label>
              <select
                id="filter-dream-subtype"
                formControlName="dreamSubtype"
                data-testid="filter-dream-subtype"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50">
                <option [ngValue]="null">{{ "entry.allSubtypes" | transloco }}</option>
                @for (subtype of dreamSubtypes; track subtype) {
                  <option [ngValue]="subtype">{{ "entry.subtypes." + subtype | transloco }}</option>
                }
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-language">
                {{ "entry.filterLanguage" | transloco }}
              </label>
              <select
                id="filter-language"
                formControlName="language"
                data-testid="filter-language"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option [ngValue]="null">{{ "entry.allLanguages" | transloco }}</option>
                <option value="PT">{{ "entry.languages.PT" | transloco }}</option>
                <option value="EN">{{ "entry.languages.EN" | transloco }}</option>
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-category">
                {{ "entry.filterCategory" | transloco }}
              </label>
              <select
                id="filter-category"
                formControlName="categoryId"
                data-testid="filter-category"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option [ngValue]="null">{{ "entry.allCategories" | transloco }}</option>
                @for (category of categories(); track category.id) {
                  <option [ngValue]="category.id">{{ category.name }}</option>
                }
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-symbol">
                {{ "entry.filterSymbol" | transloco }}
              </label>
              <select
                id="filter-symbol"
                formControlName="symbolId"
                data-testid="filter-symbol"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option [ngValue]="null">{{ "entry.allSymbols" | transloco }}</option>
                @for (symbol of filteredSymbols(); track symbol.id) {
                  <option [ngValue]="symbol.id">{{ symbol.name }}</option>
                }
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-emotion">
                {{ "entry.filterEmotion" | transloco }}
              </label>
              <select
                id="filter-emotion"
                formControlName="emotionId"
                data-testid="filter-emotion"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option [ngValue]="null">{{ "entry.allEmotions" | transloco }}</option>
                @for (emotion of emotions(); track emotion.id) {
                  <option [ngValue]="emotion.id">{{ emotion.name }}</option>
                }
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-tag">
                {{ "entry.filterTag" | transloco }}
              </label>
              <select
                id="filter-tag"
                formControlName="tagId"
                data-testid="filter-tag"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option [ngValue]="null">{{ "entry.allTags" | transloco }}</option>
                @for (tag of tags(); track tag.id) {
                  <option [ngValue]="tag.id">#{{ tag.name }}</option>
                }
              </select>
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-start-date">
                {{ "entry.filterStartDate" | transloco }}
              </label>
              <input
                id="filter-start-date"
                type="date"
                formControlName="startDate"
                data-testid="filter-start-date"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>

            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium text-slate-300" for="filter-end-date">
                {{ "entry.filterEndDate" | transloco }}
              </label>
              <input
                id="filter-end-date"
                type="date"
                formControlName="endDate"
                data-testid="filter-end-date"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
        }
      </form>

      @if (entriesPage() && !entriesLoading()) {
        <div class="flex items-center justify-between text-xs text-slate-400">
          <span>{{ "entry.resultsCount" | transloco: { total: entriesPage()?.totalElements ?? 0 } }}</span>
        </div>

        <div class="relative flex flex-col gap-4 border-l border-slate-800 pl-4 sm:pl-6" data-testid="entries-timeline">
          @for (entry of entriesPage()?.content ?? []; track entry.id) {
            <article
              class="relative flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition-colors hover:border-slate-700"
              data-testid="timeline-entry-card">
              <span
                class="absolute -left-[21px] top-6 h-2.5 w-2.5 rounded-full border-2 border-slate-950 sm:-left-[29px]"
                [ngClass]="{
                  'bg-indigo-400': entry.entryType === 'DREAM',
                  'bg-emerald-400': entry.entryType === 'REFLECTION',
                }"></span>

              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="min-w-0 flex-auto">
                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <time class="font-medium text-slate-300" [attr.datetime]="entry.occurredAt">
                      {{ entry.occurredAt | date: "dd/MM/yyyy" }}
                    </time>

                    <span
                      class="rounded-md px-2 py-0.5 font-medium"
                      [ngClass]="{
                        'bg-indigo-950 text-indigo-200 border border-indigo-800/80': entry.entryType === 'DREAM',
                        'bg-emerald-950 text-emerald-200 border border-emerald-800/80':
                          entry.entryType === 'REFLECTION',
                      }">
                      {{ (entry.entryType === "DREAM" ? "entry.dream" : "entry.reflection") | transloco }}
                    </span>

                    @if (entry.entryType === "DREAM" && entry.dreamSubtype) {
                      <span class="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-slate-300">
                        {{ "entry.subtypes." + entry.dreamSubtype | transloco }}
                      </span>
                    }

                    @if (entry.entryType === "DREAM" && entry.clarityLevel !== null) {
                      <span class="rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 text-slate-300">
                        {{ "entry.clarityBadge" | transloco: { level: entry.clarityLevel } }}
                      </span>
                    }

                    <span class="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-slate-400">
                      {{ entry.language }}
                    </span>

                    @if (entry.freeAssociations) {
                      <span class="rounded-md border border-indigo-900/70 bg-indigo-950/40 px-2 py-0.5 text-indigo-200">
                        {{ "entry.hasAssociations" | transloco }}
                      </span>
                    }
                  </div>

                  <h2 class="mt-2 break-words text-lg font-semibold text-slate-100">
                    <a class="transition-colors hover:text-indigo-300" [routerLink]="['/entries', entry.id]">
                      {{ entry.title }}
                    </a>
                  </h2>

                  <p class="mt-1.5 line-clamp-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
                    {{ entry.rawNarrative }}
                  </p>
                </div>

                <div class="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    class="rounded-lg border border-indigo-700/80 bg-indigo-950/40 px-3 py-1.5 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/60"
                    [routerLink]="['/entries', entry.id]">
                    {{ "entry.viewDetails" | transloco }}
                  </a>
                  <a
                    class="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
                    [routerLink]="['/entries', entry.id, 'edit']">
                    {{ "common.edit" | transloco }}
                  </a>
                  <button
                    type="button"
                    class="rounded-lg border border-rose-800/80 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-50"
                    [disabled]="deletingId() === entry.id"
                    (click)="openDeleteModal(entry)">
                    {{ "common.delete" | transloco }}
                  </button>
                </div>
              </div>

              @if (entry.symbols.length > 0 || entry.emotions.length > 0 || entry.tags.length > 0) {
                <div class="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                  @for (symbol of entry.symbols; track symbol.id) {
                    <span
                      class="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200">
                      <span>{{ symbol.name }}</span>
                      @if (symbol.categoryName) {
                        <span class="text-slate-500">({{ symbol.categoryName }})</span>
                      }
                    </span>
                  }

                  @for (emotion of entry.emotions; track emotion.id) {
                    <span
                      class="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200">
                      <span class="h-2 w-2 shrink-0 rounded-full" [style.backgroundColor]="emotion.colorHex"></span>
                      <span>{{ emotion.name }}</span>
                    </span>
                  }

                  @for (tag of entry.tags; track tag.id) {
                    <span
                      class="inline-flex items-center rounded-md border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-400">
                      #{{ tag.name }}
                    </span>
                  }
                </div>
              }
            </article>
          } @empty {
            <p class="rounded-xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
              {{ "entry.emptyTimeline" | transloco }}
            </p>
          }
        </div>

        @if (entriesPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-12 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      }
    </section>

    @if (deleteModalOpen() && entryToDelete(); as targetEntry) {
      <oneiros-modal-content
        [title]="'entry.deleteConfirmTitle' | transloco"
        [(open)]="deleteModalOpen"
        (closedModal)="closeDeleteModal()">
        <div class="flex flex-col gap-5">
          <p class="text-sm text-slate-300">
            {{ "entry.deleteConfirmMessage" | transloco: { title: targetEntry.title } }}
          </p>
          <div class="flex items-center justify-end gap-3">
            <button
              type="button"
              class="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
              (click)="closeDeleteModal()">
              {{ "common.cancel" | transloco }}
            </button>
            <button
              type="button"
              data-testid="confirm-delete-entry"
              class="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="deletingId() !== null"
              (click)="onConfirmDelete()">
              {{ "common.delete" | transloco }}
            </button>
          </div>
        </div>
      </oneiros-modal-content>
    }
  `,
  host: {
    class: "block w-full",
  },
})
export class EntryListComponent extends BaseComponent implements OnInit {
  readonly dreamSubtypes = DREAM_SUBTYPES;

  entriesPage = signal<IPage<IEntryDto> | null>(null);
  entriesLoading = signal<boolean>(false);
  filtersOpen = signal<boolean>(true);
  activeFiltersCount = signal<number>(0);
  hasActiveFilters = computed<boolean>(() => this.activeFiltersCount() > 0);

  categories = signal<ISymbolCategoryDto[]>([]);
  symbols = signal<ISymbolDto[]>([]);
  emotions = signal<IEmotionDto[]>([]);
  tags = signal<ITagDto[]>([]);
  selectedCategoryId = signal<string | null>(null);

  filteredSymbols = computed<ISymbolDto[]>(() => {
    const categoryId = this.selectedCategoryId();
    if (!categoryId) return this.symbols();

    return this.symbols().filter((symbol) => symbol.categoryId === categoryId);
  });

  deleteModalOpen = signal<boolean>(false);
  entryToDelete = signal<IEntryDto | null>(null);
  deletingId = signal<string | null>(null);

  params$ = new ParamsSubjectBuilder<IEntryFilter>(
    {},
    new PageRequest(0, DEFAULT_ENTRIES_PAGE_SIZE, DEFAULT_ENTRIES_SORT)
  );

  readonly #entryService = inject(EntryService);
  readonly #symbolCategoryService = inject(SymbolCategoryService);
  readonly #symbolService = inject(SymbolService);
  readonly #emotionService = inject(EmotionService);
  readonly #tagService = inject(TagService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  entryFilterFg = this.fb.group<FormGroupOf<IEntryFilterForm>>({
    query: this.fb.control(null),
    entryType: this.fb.control(null),
    dreamSubtype: this.fb.control(null),
    language: this.fb.control(null),
    categoryId: this.fb.control(null),
    symbolId: this.fb.control(null),
    emotionId: this.fb.control(null),
    tagId: this.fb.control(null),
    startDate: this.fb.control(null),
    endDate: this.fb.control(null),
  });

  ngOnInit(): void {
    this.#loadFilterOptions();
    this.#setupQuerySearch();
    this.#setupCombinedFilters();
    this.#fetchEntries();
  }

  onToggleFilters(): void {
    this.filtersOpen.update((open) => !open);
  }

  onClearFilters(): void {
    this.selectedCategoryId.set(null);
    this.entryFilterFg.controls.dreamSubtype.enable({ emitEvent: false });
    this.entryFilterFg.reset(
      {
        query: null,
        entryType: null,
        dreamSubtype: null,
        language: null,
        categoryId: null,
        symbolId: null,
        emotionId: null,
        tagId: null,
        startDate: null,
        endDate: null,
      },
      { emitEvent: false }
    );
    this.#applyFilters();
  }

  onChangePage(page: number): void {
    this.params$.update({ pagination: new PageRequest(page, DEFAULT_ENTRIES_PAGE_SIZE, DEFAULT_ENTRIES_SORT) }).apply();
  }

  openDeleteModal(entry: IEntryDto): void {
    this.entryToDelete.set(entry);
    this.deleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.deleteModalOpen.set(false);
    this.entryToDelete.set(null);
  }

  onConfirmDelete(): void {
    const target = this.entryToDelete();
    if (!target || this.deletingId()) return;

    this.deletingId.set(target.id);

    this.#entryService
      .delete$(target.id)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.closeDeleteModal();
          this.messageService.showSuccessMessage(this.#transloco.translate("entry.deleted"));
          this.params$.apply();
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #loadFilterOptions(): void {
    const pageRequest = new PageRequest(0, 100, "name,asc");

    forkJoin({
      categories: this.#symbolCategoryService.findSymbolCategories$({}, pageRequest),
      symbols: this.#symbolService.findSymbols$({}, pageRequest),
      emotions: this.#emotionService.findEmotions$({}, pageRequest),
      tags: this.#tagService.findTags$({}, pageRequest),
    })
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: ({ categories, symbols, emotions, tags }) => {
          this.categories.set(categories.content);
          this.symbols.set(symbols.content);
          this.emotions.set(emotions.content);
          this.tags.set(tags.content);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupQuerySearch(): void {
    this.entryFilterFg.controls.query.valueChanges
      .pipe(debounceTimeAfterFirst(300), takeUntilDestroyed(this.#destroyRef))
      .subscribe(() => this.#applyFilters());
  }

  #setupCombinedFilters(): void {
    const { entryType, dreamSubtype, language, categoryId, symbolId, emotionId, tagId, startDate, endDate } =
      this.entryFilterFg.controls;

    entryType.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((selectedType) => {
      this.#syncDreamSubtypeAvailability(selectedType);
      this.#applyFilters();
    });

    categoryId.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((selectedCategory) => {
      this.selectedCategoryId.set(selectedCategory);
      const currentSymbolId = symbolId.value;
      if (selectedCategory && currentSymbolId) {
        const belongsToCategory = this.symbols().some(
          (symbol) => symbol.id === currentSymbolId && symbol.categoryId === selectedCategory
        );
        if (!belongsToCategory) {
          symbolId.setValue(null, { emitEvent: false });
        }
      }
      this.#applyFilters();
    });

    merge(
      dreamSubtype.valueChanges,
      language.valueChanges,
      symbolId.valueChanges,
      emotionId.valueChanges,
      tagId.valueChanges,
      startDate.valueChanges,
      endDate.valueChanges
    )
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe(() => this.#applyFilters());
  }

  #syncDreamSubtypeAvailability(entryType: EntryType | null): void {
    if (entryType === "REFLECTION") {
      this.entryFilterFg.controls.dreamSubtype.setValue(null, { emitEvent: false });
      this.entryFilterFg.controls.dreamSubtype.disable({ emitEvent: false });
      return;
    }

    this.entryFilterFg.controls.dreamSubtype.enable({ emitEvent: false });
  }

  #applyFilters(): void {
    const raw = this.entryFilterFg.getRawValue() as IEntryFilterForm;
    const trimmedQuery = raw.query?.trim() || undefined;
    const filters: IEntryFilter = {
      query: trimmedQuery,
      entryType: raw.entryType ?? undefined,
      dreamSubtype: raw.entryType === "REFLECTION" ? undefined : (raw.dreamSubtype ?? undefined),
      language: raw.language ?? undefined,
      categoryId: raw.categoryId ?? undefined,
      symbolId: raw.symbolId ?? undefined,
      emotionId: raw.emotionId ?? undefined,
      tagId: raw.tagId ?? undefined,
      startDate: raw.startDate || undefined,
      endDate: raw.endDate || undefined,
    };

    const activeCount = Object.values(filters).filter((value) => value !== undefined).length;
    this.activeFiltersCount.set(activeCount);

    this.params$
      .update({
        filters,
        pagination: new PageRequest(0, DEFAULT_ENTRIES_PAGE_SIZE, DEFAULT_ENTRIES_SORT),
      })
      .apply();
  }

  #fetchEntries(): void {
    this.params$
      .asObservable()
      .pipe(
        tap(() => this.entriesLoading.set(true)),
        switchMap(({ filters, pagination }) =>
          this.#entryService.findEntries$(filters, pagination).pipe(finalize(() => this.entriesLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.entriesPage.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
