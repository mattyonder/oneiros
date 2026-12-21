import { DatePipe, NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize, forkJoin, merge, switchMap, tap } from "rxjs";
import { ExportService } from "../../../core/export/export.service";
import { BaseComponent } from "../../../shared/base.component";
import { DossierExportModalComponent } from "../../../shared/components/dossier-export-modal/dossier-export-modal.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PaginationComponent } from "../../../shared/components/pagination/pagination.component";
import { IPage, PageRequest } from "../../../shared/models/page-dto";
import { debounceTimeAfterFirst } from "../../../shared/rxjs/debounce-time-after-first.operator";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import {
  DateRangePickerComponent,
  EmotionGlyphComponent,
  EmptyStateComponent,
  InputTextComponent,
  ISegmentedOption,
  ISelectOption,
  SegmentedControlComponent,
  SelectDropdownComponent,
} from "../../../shared/ui";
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
import { DREAM_SUBTYPES, DreamSubtype, EntryStatus, EntryType, IEntryDto } from "../models/entry-dto";
import { IEntryFilter, IEntryFilterForm } from "../models/entry-filter";

const DEFAULT_ENTRIES_SORT = "occurredAt,desc";
const DEFAULT_ENTRIES_PAGE_SIZE = 10;

type StatusFilterOption = "ALL" | EntryStatus;
type TypeFilterOption = "ALL" | EntryType;

@Component({
  selector: "oneiros-entry-list",
  standalone: true,
  imports: [
    DatePipe,
    NgClass,
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    DossierExportModalComponent,
    ModalContentComponent,
    PaginationComponent,
    DateRangePickerComponent,
    EmotionGlyphComponent,
    EmptyStateComponent,
    InputTextComponent,
    SegmentedControlComponent,
    SelectDropdownComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col gap-1">
          <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
            {{ "entry.timelineTitle" | transloco }}
          </h1>
          <p class="text-sm text-secondary">
            {{ "entry.timelineSubtitle" | transloco }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <a
            data-testid="timeline-liminar-link"
            class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-md border border-accent-warm/50 bg-accent-warm/15 px-4 py-2 text-sm font-medium text-accent-warm transition-colors hover:bg-accent-warm/25"
            routerLink="/liminar">
            {{ "nav.quickCapture" | transloco }}
          </a>

          <a
            class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-md bg-accent-primary px-4 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
            routerLink="/entries/new">
            {{ "entry.newEntry" | transloco }}
          </a>
        </div>
      </header>

      <form
        class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-4 sm:p-5"
        [formGroup]="entryFilterFg">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div class="flex-auto">
            <oneiros-input-text
              inputId="entry-search-query"
              type="search"
              leadingIcon="search"
              [clearable]="true"
              formControlName="query"
              data-testid="entry-search-input"
              [placeholder]="'entry.searchPlaceholder' | transloco" />
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="toggle-filters-button"
              class="inline-flex min-h-11 items-center gap-2 rounded-organic-sm border px-4 py-2 text-xs font-medium transition-colors"
              [ngClass]="{
                'border-accent-primary bg-accent-primary/15 text-primary': filtersOpen(),
                'border-border-subtle bg-elevated/60 text-secondary hover:bg-elevated hover:text-primary':
                  !filtersOpen(),
              }"
              [attr.aria-expanded]="filtersOpen()"
              (click)="onToggleFilters()">
              <span>{{ "entry.toggleFilters" | transloco }}</span>
              @if (activeFiltersCount() > 0) {
                <span
                  class="inline-flex min-w-5 items-center justify-center rounded-organic-pill bg-accent-primary px-1.5 py-0.5 text-[11px] font-semibold text-canvas">
                  {{ activeFiltersCount() }}
                </span>
              }
            </button>

            @if (hasActiveFilters()) {
              <button
                type="button"
                data-testid="clear-filters-button"
                class="min-h-11 rounded-organic-sm border border-border-subtle px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
                (click)="onClearFilters()">
                {{ "entry.clearFilters" | transloco }}
              </button>
            }
          </div>
        </div>

        <div class="grid gap-3 md:grid-cols-2">
          <div class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-secondary">{{ "entry.status" | transloco }}</span>
            <oneiros-segmented-control
              data-testid="filter-status-control"
              [options]="statusFilterOptions()"
              [value]="selectedStatusFilter()"
              [ariaLabel]="'entry.status' | transloco"
              (valueChange)="onSelectStatusFilter($event)" />
          </div>

          <div class="flex flex-col gap-1.5">
            <span class="text-xs font-medium text-secondary">{{ "entry.filterEntryType" | transloco }}</span>
            <oneiros-segmented-control
              data-testid="filter-entry-type-control"
              [options]="entryTypeFilterOptions()"
              [value]="selectedTypeFilter()"
              [ariaLabel]="'entry.filterEntryType' | transloco"
              (valueChange)="onSelectTypeFilter($event)" />
          </div>
        </div>

        @if (filtersOpen()) {
          <div
            class="grid gap-3 border-t border-border-subtle/70 pt-4 sm:grid-cols-2 lg:grid-cols-3"
            data-testid="combined-filters-panel">
            <oneiros-select-dropdown
              inputId="filter-dream-subtype"
              data-testid="filter-dream-subtype"
              formControlName="dreamSubtype"
              [label]="'entry.filterDreamSubtype' | transloco"
              [placeholder]="'entry.allSubtypes' | transloco"
              [options]="dreamSubtypeOptions()"
              [clearable]="true" />

            <oneiros-select-dropdown
              inputId="filter-category"
              data-testid="filter-category"
              formControlName="categoryId"
              [label]="'entry.filterCategory' | transloco"
              [placeholder]="'entry.allCategories' | transloco"
              [options]="categoryOptions()"
              [searchable]="true"
              [clearable]="true" />

            <oneiros-select-dropdown
              inputId="filter-symbol"
              data-testid="filter-symbol"
              formControlName="symbolId"
              [label]="'entry.filterSymbol' | transloco"
              [placeholder]="'entry.allSymbols' | transloco"
              [options]="symbolOptions()"
              [searchable]="true"
              [clearable]="true" />

            <oneiros-select-dropdown
              inputId="filter-emotion"
              data-testid="filter-emotion"
              formControlName="emotionId"
              [label]="'entry.filterEmotion' | transloco"
              [placeholder]="'entry.allEmotions' | transloco"
              [options]="emotionOptions()"
              [searchable]="true"
              [clearable]="true" />

            <oneiros-select-dropdown
              inputId="filter-tag"
              data-testid="filter-tag"
              formControlName="tagId"
              [label]="'entry.filterTag' | transloco"
              [placeholder]="'entry.allTags' | transloco"
              [options]="tagOptions()"
              [searchable]="true"
              [clearable]="true" />

            <oneiros-date-range-picker
              inputId="filter-date-range"
              data-testid="filter-date-range"
              formControlName="dateRange"
              [label]="'analytics.periodFilter' | transloco" />
          </div>
        }
      </form>

      @if (entriesPage() && !entriesLoading()) {
        <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-secondary">
          <span data-testid="timeline-results-count">
            {{ "entry.resultsCount" | transloco: { total: entriesPage()!.totalElements } }}
          </span>

          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="timeline-export-dossier-button"
              class="inline-flex min-h-11 items-center rounded-organic-sm border border-accent-primary/45 bg-accent-primary/10 px-3.5 py-2 text-xs font-medium text-accent-primary transition-colors hover:bg-accent-primary/20"
              (click)="openDossierModal()">
              {{ "export.dossier.timelineShortcut" | transloco }}
            </button>

            <button
              type="button"
              data-testid="timeline-export-zip-button"
              class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-surface px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60 hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="exportingZip() || entriesPage()!.totalElements === 0"
              (click)="onExportFilteredMarkdown()">
              {{ (exportingZip() ? "export.exporting" : "export.exportFilteredMarkdown") | transloco }}
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-4">
          @for (entry of entriesPage()?.content ?? []; track entry.id) {
            <article
              class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 transition-colors hover:border-accent-primary/45 sm:p-6"
              data-testid="timeline-entry-card">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div class="min-w-0 flex-auto">
                  <div class="flex flex-wrap items-center gap-2 text-xs font-sans">
                    <time class="font-medium text-secondary" [attr.datetime]="entry.occurredAt">
                      {{ entry.occurredAt | date: "dd/MM/yyyy" }}
                    </time>

                    <span
                      class="rounded-organic-pill border px-2.5 py-0.5 font-medium"
                      [ngClass]="{
                        'border-accent-primary/45 bg-accent-primary/15 text-accent-primary':
                          entry.entryType === 'DREAM',
                        'border-accent-warm/45 bg-accent-warm/15 text-accent-warm': entry.entryType === 'REFLECTION',
                      }">
                      {{ (entry.entryType === "DREAM" ? "entry.dream" : "entry.reflection") | transloco }}
                    </span>

                    @if (entry.entryStatus === "DRAFT") {
                      <span
                        data-testid="entry-draft-badge"
                        class="rounded-organic-pill border border-status-warning/50 bg-status-warning-bg px-2.5 py-0.5 font-semibold text-status-warning">
                        {{ "entry.statuses.DRAFT" | transloco }}
                      </span>
                    }

                    @if (entry.entryType === "DREAM" && entry.dreamSubtype) {
                      <span
                        class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5 text-secondary">
                        {{ "entry.subtypes." + entry.dreamSubtype | transloco }}
                      </span>
                    }

                    @if (entry.entryType === "DREAM" && entry.clarityLevel !== null) {
                      <span
                        class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5 text-secondary">
                        {{ "entry.clarityBadge" | transloco: { level: entry.clarityLevel } }}
                      </span>
                    }

                    @if (entry.freeAssociations) {
                      <span
                        class="rounded-organic-pill border border-accent-primary/35 bg-elevated px-2.5 py-0.5 text-accent-primary">
                        {{ "entry.hasAssociations" | transloco }}
                      </span>
                    }
                  </div>

                  <h2 class="oneiros-prose-title mt-2.5 break-words text-xl font-semibold text-primary">
                    <a
                      class="transition-colors hover:text-accent-primary"
                      [ngClass]="{ 'italic text-secondary': !entry.title }"
                      [routerLink]="['/entries', entry.id]">
                      {{ displayTitle(entry) }}
                    </a>
                  </h2>

                  <p class="oneiros-prose mt-2 line-clamp-3 whitespace-pre-line break-words text-primary/90">
                    {{ entry.rawNarrative }}
                  </p>
                </div>

                <div class="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    class="inline-flex min-h-11 items-center rounded-organic-sm border border-accent-primary/50 bg-accent-primary/15 px-3.5 py-2 text-xs font-semibold text-accent-primary transition-colors hover:bg-accent-primary/25"
                    [routerLink]="['/entries', entry.id]">
                    {{ "entry.viewDetails" | transloco }}
                  </a>
                  <a
                    class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-elevated/60 px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                    [routerLink]="['/entries', entry.id, 'edit']">
                    {{ "common.edit" | transloco }}
                  </a>
                  <button
                    type="button"
                    class="inline-flex min-h-11 items-center rounded-organic-sm border border-status-error/45 bg-status-error-bg px-3.5 py-2 text-xs font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    [disabled]="deletingId() === entry.id"
                    (click)="openDeleteModal(entry)">
                    {{ "common.delete" | transloco }}
                  </button>
                </div>
              </div>

              @if (entry.symbols.length > 0 || entry.emotions.length > 0 || entry.tags.length > 0) {
                <div class="flex flex-wrap items-center gap-2 border-t border-border-subtle/70 pt-3">
                  @for (symbol of entry.symbols; track symbol.id) {
                    <span
                      class="inline-flex items-center gap-1 rounded-organic-pill border border-border-subtle bg-elevated px-3 py-1 text-xs text-primary">
                      <span>{{ symbol.name }}</span>
                      @if (symbol.categoryName) {
                        <span class="text-secondary">({{ symbol.categoryName }})</span>
                      }
                    </span>
                  }

                  @for (emotion of entry.emotions; track emotion.id) {
                    <span
                      class="inline-flex items-center gap-1.5 rounded-organic-pill border bg-elevated px-3 py-1 text-xs font-medium text-primary"
                      [style.border-color]="emotion.colorHex">
                      <span [style.color]="emotion.colorHex">
                        <oneiros-emotion-glyph [glyph]="emotion.glyph" size="sm" />
                      </span>
                      <span>{{ emotion.name }}</span>
                    </span>
                  }

                  @for (tag of entry.tags; track tag.id) {
                    <span
                      class="inline-flex items-center rounded-organic-pill border border-border-subtle/80 bg-canvas/50 px-3 py-1 text-xs text-secondary">
                      #{{ tag.name }}
                    </span>
                  }
                </div>
              }
            </article>
          } @empty {
            @if (hasActiveFilters()) {
              <oneiros-empty-state
                data-testid="timeline-search-empty-state"
                illustration="lantern"
                [title]="'emptyStates.search.title' | transloco"
                [description]="'emptyStates.search.description' | transloco"
                [actionLabel]="'emptyStates.search.action' | transloco"
                (actionClick)="onClearFilters()" />
            } @else {
              <oneiros-empty-state
                data-testid="timeline-empty-state"
                illustration="open-book"
                [title]="'emptyStates.timeline.title' | transloco"
                [description]="'emptyStates.timeline.description' | transloco"
                [actionLabel]="'nav.quickCapture' | transloco"
                (actionClick)="onGoToLiminar()" />
            }
          }
        </div>

        @if (entriesPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-12 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      }
    </section>

    @if (deleteModalOpen() && entryToDelete(); as targetEntry) {
      <oneiros-modal-content
        [title]="'entry.deleteConfirmTitle' | transloco"
        [(open)]="deleteModalOpen"
        (closedModal)="closeDeleteModal()">
        <div class="flex flex-col gap-5">
          <p class="text-sm text-secondary">
            {{ "entry.deleteConfirmMessage" | transloco: { title: displayTitle(targetEntry) } }}
          </p>
          <div class="flex items-center justify-end gap-3">
            <button
              type="button"
              class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-accent-primary/50"
              (click)="closeDeleteModal()">
              {{ "common.cancel" | transloco }}
            </button>
            <button
              type="button"
              data-testid="confirm-delete-entry"
              class="min-h-11 rounded-organic-sm border border-status-error/50 bg-status-error-bg px-4 py-2 text-sm font-semibold text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="deletingId() !== null"
              (click)="onConfirmDelete()">
              {{ "common.delete" | transloco }}
            </button>
          </div>
        </div>
      </oneiros-modal-content>
    }

    @if (dossierModalOpen()) {
      <oneiros-dossier-export-modal
        [(open)]="dossierModalOpen"
        [initialDateRange]="entryFilterFg.controls.dateRange.value"
        [initialEntryType]="entryFilterFg.controls.entryType.value" />
    }
  `,
  host: {
    class: "block w-full",
  },
})
export class EntryListComponent extends BaseComponent implements OnInit {
  entriesPage = signal<IPage<IEntryDto> | null>(null);
  entriesLoading = signal<boolean>(false);
  filtersOpen = signal<boolean>(false);
  activeFiltersCount = signal<number>(0);
  hasActiveFilters = computed<boolean>(() => this.activeFiltersCount() > 0);

  selectedStatusFilter = signal<StatusFilterOption>("ALL");
  selectedTypeFilter = signal<TypeFilterOption>("ALL");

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
  exportingZip = signal<boolean>(false);
  dossierModalOpen = signal<boolean>(false);

  params$ = new ParamsSubjectBuilder<IEntryFilter>(
    {},
    new PageRequest(0, DEFAULT_ENTRIES_PAGE_SIZE, DEFAULT_ENTRIES_SORT)
  );

  readonly #entryService = inject(EntryService);
  readonly #exportService = inject(ExportService);
  readonly #symbolCategoryService = inject(SymbolCategoryService);
  readonly #symbolService = inject(SymbolService);
  readonly #emotionService = inject(EmotionService);
  readonly #tagService = inject(TagService);
  readonly #transloco = inject(TranslocoService);
  readonly #route = inject(ActivatedRoute);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  statusFilterOptions = computed<ISegmentedOption<StatusFilterOption>[]>(() => {
    this.#activeLang();

    return [
      { value: "ALL", label: this.#transloco.translate("entry.statuses.ALL") },
      { value: "DRAFT", label: this.#transloco.translate("entry.statuses.DRAFT") },
      { value: "PUBLISHED", label: this.#transloco.translate("entry.statuses.PUBLISHED") },
    ];
  });

  entryTypeFilterOptions = computed<ISegmentedOption<TypeFilterOption>[]>(() => {
    this.#activeLang();

    return [
      { value: "ALL", label: this.#transloco.translate("entry.allTypes") },
      { value: "DREAM", label: this.#transloco.translate("entry.dream") },
      { value: "REFLECTION", label: this.#transloco.translate("entry.reflection") },
    ];
  });

  dreamSubtypeOptions = computed<ISelectOption<DreamSubtype>[]>(() => {
    this.#activeLang();

    return DREAM_SUBTYPES.map((subtype) => ({
      value: subtype,
      label: this.#transloco.translate(`entry.subtypes.${subtype}`),
    }));
  });

  categoryOptions = computed<ISelectOption<string>[]>(() =>
    this.categories().map((category) => ({
      value: category.id,
      label: category.name,
    }))
  );

  symbolOptions = computed<ISelectOption<string>[]>(() =>
    this.filteredSymbols().map((symbol) => ({
      value: symbol.id,
      label: symbol.name,
      description: symbol.categoryName ?? undefined,
    }))
  );

  emotionOptions = computed<ISelectOption<string>[]>(() =>
    this.emotions().map((emotion) => ({
      value: emotion.id,
      label: emotion.name,
      colorHex: emotion.colorHex,
    }))
  );

  tagOptions = computed<ISelectOption<string>[]>(() =>
    this.tags().map((tag) => ({
      value: tag.id,
      label: `#${tag.name}`,
    }))
  );

  entryFilterFg = this.fb.group<FormGroupOf<IEntryFilterForm>>({
    query: this.fb.control(null),
    entryType: this.fb.control(null),
    dreamSubtype: this.fb.control(null),
    status: this.fb.control(null),
    categoryId: this.fb.control(null),
    symbolId: this.fb.control(null),
    emotionId: this.fb.control(null),
    tagId: this.fb.control(null),
    dateRange: this.fb.control({ start: null, end: null }, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.#applyInitialQueryParams();
    this.#loadFilterOptions();
    this.#setupQuerySearch();
    this.#setupCombinedFilters();
    this.#fetchEntries();
  }

  displayTitle(entry: IEntryDto): string {
    if (entry.title?.trim()) return entry.title;

    return this.#transloco.translate(entry.entryType === "DREAM" ? "entry.untitledDream" : "entry.untitledReflection");
  }

  onToggleFilters(): void {
    this.filtersOpen.update((open) => !open);
  }

  onSelectStatusFilter(status: StatusFilterOption): void {
    this.selectedStatusFilter.set(status);
    this.entryFilterFg.controls.status.setValue(status === "ALL" ? null : status);
  }

  onSelectTypeFilter(type: TypeFilterOption): void {
    this.selectedTypeFilter.set(type);
    this.entryFilterFg.controls.entryType.setValue(type === "ALL" ? null : type);
  }

  onGoToLiminar(): void {
    this.router.navigateByUrl("/liminar");
  }

  openDossierModal(): void {
    this.dossierModalOpen.set(true);
  }

  onExportFilteredMarkdown(): void {
    if (this.exportingZip() || (this.entriesPage()?.totalElements ?? 0) === 0) return;

    this.exportingZip.set(true);

    this.#exportService
      .exportEntriesMarkdownZip$(this.#buildCurrentFilters())
      .pipe(
        finalize(() => this.exportingZip.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("export.markdownZipSuccess"));
        },
        error: () => {
          this.messageService.showErrorMessage(this.#transloco.translate("export.downloadError"));
        },
      });
  }

  onClearFilters(): void {
    this.selectedCategoryId.set(null);
    this.selectedStatusFilter.set("ALL");
    this.selectedTypeFilter.set("ALL");
    this.entryFilterFg.controls.dreamSubtype.enable({ emitEvent: false });
    this.entryFilterFg.reset(
      {
        query: null,
        entryType: null,
        dreamSubtype: null,
        status: null,
        categoryId: null,
        symbolId: null,
        emotionId: null,
        tagId: null,
        dateRange: { start: null, end: null },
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

  #applyInitialQueryParams(): void {
    const queryParams = this.#route.snapshot.queryParamMap;
    const startDate = queryParams.get("startDate");
    const endDate = queryParams.get("endDate");
    const symbolId = queryParams.get("symbolId");
    const emotionId = queryParams.get("emotionId");
    const tagId = queryParams.get("tagId");
    if (!startDate && !endDate && !symbolId && !emotionId && !tagId) return;

    this.entryFilterFg.patchValue(
      {
        dateRange: { start: startDate, end: endDate },
        symbolId,
        emotionId,
        tagId,
      },
      { emitEvent: false }
    );
    this.filtersOpen.set(true);
    this.#applyFilters();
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
    const { entryType, dreamSubtype, status, categoryId, symbolId, emotionId, tagId, dateRange } =
      this.entryFilterFg.controls;

    entryType.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((selectedType) => {
      this.selectedTypeFilter.set(selectedType ?? "ALL");
      this.#syncDreamSubtypeAvailability(selectedType);
      this.#applyFilters();
    });

    status.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((selectedStatus) => {
      this.selectedStatusFilter.set(selectedStatus ?? "ALL");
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
      symbolId.valueChanges,
      emotionId.valueChanges,
      tagId.valueChanges,
      dateRange.valueChanges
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

  #buildCurrentFilters(): IEntryFilter {
    const raw = this.entryFilterFg.getRawValue() as IEntryFilterForm;
    const trimmedQuery = raw.query?.trim() || undefined;
    return {
      query: trimmedQuery,
      entryType: raw.entryType ?? undefined,
      dreamSubtype: raw.entryType === "REFLECTION" ? undefined : (raw.dreamSubtype ?? undefined),
      status: raw.status ?? undefined,
      categoryId: raw.categoryId ?? undefined,
      symbolId: raw.symbolId ?? undefined,
      emotionId: raw.emotionId ?? undefined,
      tagId: raw.tagId ?? undefined,
      startDate: raw.dateRange?.start || undefined,
      endDate: raw.dateRange?.end || undefined,
    };
  }

  #applyFilters(): void {
    const filters = this.#buildCurrentFilters();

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
