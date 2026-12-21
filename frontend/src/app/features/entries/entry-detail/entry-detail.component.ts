import { DatePipe, NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { EMPTY, finalize, forkJoin, switchMap, tap } from "rxjs";
import { ExportService } from "../../../core/export/export.service";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PageRequest } from "../../../shared/models/page-dto";
import {
  EmotionGlyphComponent,
  EmptyStateComponent,
  InlineWordPromoterComponent,
  ISymbolItem,
  TextareaEditorialComponent,
} from "../../../shared/ui";
import { ISymbolCategoryDto } from "../../taxonomy/symbol-categories/models/symbol-category-dto";
import { SymbolCategoryFormComponent } from "../../taxonomy/symbol-categories/symbol-category-form/symbol-category-form.component";
import { SymbolCategoryService } from "../../taxonomy/symbol-categories/symbol-category.service";
import { ISymbolDto } from "../../taxonomy/symbols/models/symbol-dto";
import { SymbolFormComponent } from "../../taxonomy/symbols/symbol-form/symbol-form.component";
import { SymbolService } from "../../taxonomy/symbols/symbol.service";
import { EntryService } from "../entry.service";
import { CLARITY_LEVELS, IEntryDto } from "../models/entry-dto";

@Component({
  selector: "oneiros-entry-detail",
  standalone: true,
  imports: [
    DatePipe,
    NgClass,
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    ModalContentComponent,
    EmotionGlyphComponent,
    EmptyStateComponent,
    InlineWordPromoterComponent,
    TextareaEditorialComponent,
    SymbolFormComponent,
    SymbolCategoryFormComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a
          class="inline-flex min-h-11 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-elevated"
          routerLink="/entries">
          {{ "common.back" | transloco }}
        </a>

        @if (entry(); as currentEntry) {
          <div class="flex flex-wrap items-center gap-2">
            @if (currentEntry.entryStatus === "DRAFT") {
              <button
                type="button"
                data-testid="detail-publish-button"
                class="min-h-11 rounded-organic-sm bg-accent-primary px-4 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="publishing()"
                (click)="onPublishDraft()">
                {{ (publishing() ? "common.loading" : "entry.publishDraft") | transloco }}
              </button>
            }

            <button
              type="button"
              data-testid="detail-export-markdown-button"
              class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-accent-primary/60 hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="exportingMarkdown()"
              (click)="onExportMarkdown()">
              {{ (exportingMarkdown() ? "export.exporting" : "export.exportMarkdown") | transloco }}
            </button>

            <a
              data-testid="detail-edit-link"
              class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-elevated"
              [routerLink]="['/entries', currentEntry.id, 'edit']">
              {{ "common.edit" | transloco }}
            </a>
            <button
              type="button"
              data-testid="detail-delete-button"
              class="min-h-11 rounded-organic-sm border border-status-error/50 bg-status-error-bg px-4 py-2 text-sm font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="deleting()"
              (click)="openDeleteModal()">
              {{ "common.delete" | transloco }}
            </button>
          </div>
        }
      </div>

      @if (entryLoading()) {
        <p class="py-12 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else if (entry(); as currentEntry) {
        @if (currentEntry.entryStatus === "DRAFT") {
          <div
            data-testid="detail-draft-banner"
            class="flex flex-col gap-3 rounded-organic-md border border-status-warning/45 bg-status-warning-bg px-4 py-3.5 text-sm text-status-warning sm:flex-row sm:items-center sm:justify-between">
            <span>{{ "entry.draftBanner" | transloco }}</span>
            <a
              class="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-2"
              [routerLink]="['/entries', currentEntry.id, 'edit']">
              {{ "common.edit" | transloco }}
            </a>
          </div>
        }

        <header class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-2 text-xs font-sans">
            <time class="font-medium text-secondary" [attr.datetime]="currentEntry.occurredAt">
              {{ currentEntry.occurredAt | date: "dd/MM/yyyy" }}
            </time>

            <span
              class="rounded-organic-pill border px-2.5 py-0.5 font-medium"
              [ngClass]="{
                'border-accent-primary/45 bg-accent-primary/15 text-accent-primary': currentEntry.entryType === 'DREAM',
                'border-accent-warm/45 bg-accent-warm/15 text-accent-warm': currentEntry.entryType === 'REFLECTION',
              }">
              {{ (currentEntry.entryType === "DREAM" ? "entry.dream" : "entry.reflection") | transloco }}
            </span>

            @if (currentEntry.entryStatus === "DRAFT") {
              <span
                class="rounded-organic-pill border border-status-warning/50 bg-status-warning-bg px-2.5 py-0.5 font-semibold text-status-warning">
                {{ "entry.statuses.DRAFT" | transloco }}
              </span>
            }

            @if (currentEntry.entryType === "DREAM" && currentEntry.dreamSubtype) {
              <span
                data-testid="detail-dream-subtype"
                class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5 text-secondary">
                {{ "entry.subtypes." + currentEntry.dreamSubtype | transloco }}
              </span>
            }
          </div>

          <h1
            class="oneiros-prose-title break-words text-2xl font-semibold text-primary sm:text-3xl"
            [ngClass]="{ 'italic text-secondary': !currentEntry.title }">
            {{ displayTitle(currentEntry) }}
          </h1>

          <p class="text-xs text-secondary">{{ "entry.detailSubtitle" | transloco }}</p>

          @if (currentEntry.entryType === "DREAM" && currentEntry.clarityLevel !== null) {
            <div class="mt-1 flex flex-wrap items-center gap-3" data-testid="detail-clarity-level">
              <span class="text-xs font-medium text-secondary">
                {{ "entry.clarityBadge" | transloco: { level: currentEntry.clarityLevel } }}
              </span>
              <div class="flex items-center gap-1.5">
                @for (level of clarityLevels; track level) {
                  <span
                    class="h-2 w-6 rounded-organic-pill"
                    [ngClass]="{
                      'bg-accent-primary': level <= currentEntry.clarityLevel,
                      'bg-elevated': level > currentEntry.clarityLevel,
                    }"></span>
                }
              </div>
            </div>
          }
        </header>

        <article
          class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="detail-raw-narrative">
          <div class="flex flex-col gap-1 border-b border-border-subtle/70 pb-3">
            <h2 class="oneiros-prose-title text-lg font-semibold text-primary">
              {{ "entry.rawNarrative" | transloco }}
            </h2>
            <p class="text-xs text-secondary">{{ "entry.inlinePromoteHint" | transloco }}</p>
          </div>

          <oneiros-inline-word-promoter
            [rawNarrative]="currentEntry.rawNarrative"
            [linkedSymbols]="linkedSymbolItems()"
            [availableSymbols]="availableSymbolItems()"
            [disabled]="updatingSymbol()"
            (linkSymbol)="onLinkPromotedSymbol($event)"
            (createSymbol)="onOpenCreatePromotedSymbol($event)" />
        </article>

        <article
          class="flex flex-col gap-4 rounded-organic-lg border border-accent-primary/35 bg-surface/90 p-5 sm:p-6"
          data-testid="detail-free-associations">
          <div
            class="flex flex-col gap-2 border-b border-border-subtle/70 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex flex-col gap-1">
              <h2 class="oneiros-prose-title text-lg font-semibold text-accent-primary">
                {{ "entry.freeAssociations" | transloco }}
              </h2>
              <p class="text-xs text-secondary">{{ "entry.freeAssociationsHint" | transloco }}</p>
            </div>

            @if (!editingAssociations()) {
              <button
                type="button"
                data-testid="detail-edit-associations-button"
                class="inline-flex min-h-11 shrink-0 items-center rounded-organic-sm border border-border-subtle bg-elevated px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60"
                (click)="onStartEditAssociations()">
                {{ "entry.editAssociations" | transloco }}
              </button>
            }
          </div>

          @if (editingAssociations()) {
            <div class="flex flex-col gap-3">
              <oneiros-textarea-editorial
                inputId="detail-free-associations-input"
                [formControl]="associationsControl"
                [placeholder]="'entry.freeAssociationsPlaceholder' | transloco"
                [minRows]="4"
                [autoResize]="true" />

              <div class="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-4 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/50"
                  [disabled]="savingAssociations()"
                  (click)="onCancelEditAssociations()">
                  {{ "common.cancel" | transloco }}
                </button>
                <button
                  type="button"
                  data-testid="detail-save-associations-button"
                  class="min-h-11 rounded-organic-sm bg-accent-primary px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="savingAssociations()"
                  (click)="onSaveAssociations()">
                  {{ (savingAssociations() ? "common.loading" : "entry.saveAssociations") | transloco }}
                </button>
              </div>
            </div>
          } @else if (currentEntry.freeAssociations) {
            <p class="oneiros-prose-associations whitespace-pre-line break-words text-primary/90">
              {{ currentEntry.freeAssociations }}
            </p>
          } @else {
            <p class="text-sm italic text-secondary">{{ "entry.noFreeAssociations" | transloco }}</p>
          }
        </article>

        <section
          class="flex flex-col gap-5 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6"
          data-testid="detail-taxonomy">
          <h2 class="oneiros-prose-title text-base font-semibold text-primary">
            {{ "entry.taxonomySection" | transloco }}
          </h2>

          <div class="flex flex-col gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
              {{ "taxonomy.symbols" | transloco }}
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (symbol of currentEntry.symbols; track symbol.id) {
                <span
                  class="inline-flex items-center gap-1.5 rounded-organic-pill border border-border-subtle bg-elevated px-3 py-1.5 text-xs font-medium text-primary">
                  <span>{{ symbol.name }}</span>
                  @if (symbol.categoryName) {
                    <span class="text-secondary">({{ symbol.categoryName }})</span>
                  }
                </span>
              } @empty {
                <span class="text-xs text-secondary">{{ "entry.noLinkedSymbols" | transloco }}</span>
              }
            </div>
          </div>

          <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-4">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
              {{ "taxonomy.emotions" | transloco }}
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (emotion of currentEntry.emotions; track emotion.id) {
                <span
                  class="inline-flex items-center gap-2 rounded-organic-pill border bg-elevated px-3 py-1.5 text-xs font-medium text-primary"
                  [style.border-color]="emotion.colorHex">
                  <span [style.color]="emotion.colorHex">
                    <oneiros-emotion-glyph [glyph]="emotion.glyph" size="sm" />
                  </span>
                  <span>{{ emotion.name }}</span>
                </span>
              } @empty {
                <span class="text-xs text-secondary">{{ "entry.noLinkedEmotions" | transloco }}</span>
              }
            </div>
          </div>

          <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-4">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-secondary">
              {{ "taxonomy.tags" | transloco }}
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (tag of currentEntry.tags; track tag.id) {
                <span
                  class="inline-flex items-center rounded-organic-pill border border-border-subtle bg-canvas/50 px-3 py-1.5 text-xs font-medium text-secondary">
                  #{{ tag.name }}
                </span>
              } @empty {
                <span class="text-xs text-secondary">{{ "entry.noLinkedTags" | transloco }}</span>
              }
            </div>
          </div>
        </section>
      } @else {
        <oneiros-empty-state
          illustration="doorway"
          [title]="'entry.notFound' | transloco"
          [description]="'emptyStates.search.description' | transloco"
          [actionLabel]="'common.back' | transloco"
          (actionClick)="onBackToEntries()" />
      }
    </section>

    @if (promoteSymbolModalOpen()) {
      <oneiros-modal-content
        [title]="'taxonomy.symbol.createTitle' | transloco"
        [(open)]="promoteSymbolModalOpen"
        (closedModal)="closePromoteSymbolModal()">
        <div class="flex flex-col gap-4">
          @if (categories().length === 0) {
            <div
              class="flex items-center justify-between gap-2 rounded-organic-sm border border-status-warning/50 bg-status-warning-bg p-3 text-xs text-status-warning">
              <span>{{ "taxonomy.symbol.noCategoriesHint" | transloco }}</span>
              <button
                type="button"
                class="min-h-11 shrink-0 rounded-organic-sm border border-status-warning/60 px-3 font-semibold"
                (click)="openInlineCategoryModal()">
                {{ "entry.inlineAddCategory" | transloco }}
              </button>
            </div>
          }
          <oneiros-symbol-form
            [categories]="categories()"
            [initialName]="promotedTerm()"
            (saved)="onPromotedSymbolCreated($event)"
            (emitCloseModal)="closePromoteSymbolModal()" />
        </div>
      </oneiros-modal-content>
    }

    @if (inlineCategoryModalOpen()) {
      <oneiros-modal-content
        [title]="'taxonomy.categories.createTitle' | transloco"
        [(open)]="inlineCategoryModalOpen"
        (closedModal)="closeInlineCategoryModal()">
        <oneiros-symbol-category-form
          (saved)="onCategoryCreated($event)"
          (emitCloseModal)="closeInlineCategoryModal()" />
      </oneiros-modal-content>
    }

    @if (deleteModalOpen() && entry(); as currentEntry) {
      <oneiros-modal-content
        [title]="'entry.deleteConfirmTitle' | transloco"
        [(open)]="deleteModalOpen"
        (closedModal)="closeDeleteModal()">
        <div class="flex flex-col gap-5">
          <p class="text-sm text-secondary">
            {{ "entry.deleteConfirmMessage" | transloco: { title: displayTitle(currentEntry) } }}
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
              [disabled]="deleting()"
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
export class EntryDetailComponent extends BaseComponent implements OnInit {
  readonly clarityLevels = CLARITY_LEVELS;

  entry = signal<IEntryDto | null>(null);
  entryLoading = signal<boolean>(false);
  publishing = signal<boolean>(false);
  updatingSymbol = signal<boolean>(false);
  editingAssociations = signal<boolean>(false);
  savingAssociations = signal<boolean>(false);

  categories = signal<ISymbolCategoryDto[]>([]);
  symbols = signal<ISymbolDto[]>([]);

  promoteSymbolModalOpen = signal<boolean>(false);
  promotedTerm = signal<string | null>(null);
  inlineCategoryModalOpen = signal<boolean>(false);

  deleteModalOpen = signal<boolean>(false);
  deleting = signal<boolean>(false);
  exportingMarkdown = signal<boolean>(false);

  associationsControl = this.fb.control<string | null>(null);

  linkedSymbolItems = computed<ISymbolItem[]>(() =>
    (this.entry()?.symbols ?? []).map((symbol) => ({
      id: symbol.id,
      name: symbol.name,
      categoryName: symbol.categoryName,
    }))
  );

  availableSymbolItems = computed<ISymbolItem[]>(() =>
    this.symbols().map((symbol) => ({
      id: symbol.id,
      name: symbol.name,
      categoryName: symbol.categoryName,
    }))
  );

  readonly #entryService = inject(EntryService);
  readonly #exportService = inject(ExportService);
  readonly #symbolService = inject(SymbolService);
  readonly #symbolCategoryService = inject(SymbolCategoryService);
  readonly #transloco = inject(TranslocoService);
  readonly #route = inject(ActivatedRoute);
  readonly #destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.#setupLoadEntry();
    this.#setupLoadSymbolCatalog();
  }

  displayTitle(entry: IEntryDto): string {
    if (entry.title?.trim()) return entry.title;

    return this.#transloco.translate(entry.entryType === "DREAM" ? "entry.untitledDream" : "entry.untitledReflection");
  }

  onBackToEntries(): void {
    this.router.navigateByUrl("/entries");
  }

  onPublishDraft(): void {
    const current = this.entry();
    if (!current || this.publishing()) return;

    this.publishing.set(true);

    this.#entryService
      .patch$(current.id, {
        entryStatus: "PUBLISHED",
        version: current.version ?? undefined,
      })
      .pipe(
        finalize(() => this.publishing.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.entry.set(updated);
          this.messageService.showSuccessMessage(this.#transloco.translate("entry.publishedSuccess"));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  onExportMarkdown(): void {
    const current = this.entry();
    if (!current || this.exportingMarkdown()) return;

    this.exportingMarkdown.set(true);

    this.#exportService
      .exportEntryMarkdown$(current.id)
      .pipe(
        finalize(() => this.exportingMarkdown.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("export.markdownSuccess"));
        },
        error: () => {
          this.messageService.showErrorMessage(this.#transloco.translate("export.downloadError"));
        },
      });
  }

  onLinkPromotedSymbol(symbol: ISymbolItem): void {
    const current = this.entry();
    if (!current || this.updatingSymbol()) return;
    if (current.symbols.some((existing) => existing.id === symbol.id)) return;

    const nextSymbolIds = [...current.symbols.map((item) => item.id), symbol.id];
    this.#patchEntrySymbols(current, nextSymbolIds, "entry.inlineSymbolLinked", symbol.name);
  }

  onOpenCreatePromotedSymbol(term: string): void {
    this.promotedTerm.set(term);
    this.promoteSymbolModalOpen.set(true);
  }

  closePromoteSymbolModal(): void {
    this.promoteSymbolModalOpen.set(false);
    this.promotedTerm.set(null);
  }

  openInlineCategoryModal(): void {
    this.inlineCategoryModalOpen.set(true);
  }

  closeInlineCategoryModal(): void {
    this.inlineCategoryModalOpen.set(false);
  }

  onCategoryCreated(category: ISymbolCategoryDto): void {
    this.categories.update((items) => [...items.filter((i) => i.id !== category.id), category]);
    this.closeInlineCategoryModal();
  }

  onPromotedSymbolCreated(symbol: ISymbolDto): void {
    this.symbols.update((items) =>
      [...items.filter((item) => item.id !== symbol.id), symbol].sort((a, b) => a.name.localeCompare(b.name))
    );
    this.closePromoteSymbolModal();

    const current = this.entry();
    if (!current) return;

    const nextSymbolIds = Array.from(new Set([...current.symbols.map((item) => item.id), symbol.id]));
    this.#patchEntrySymbols(current, nextSymbolIds, "entry.inlineSymbolCreated", symbol.name);
  }

  onStartEditAssociations(): void {
    this.associationsControl.setValue(this.entry()?.freeAssociations ?? "");
    this.editingAssociations.set(true);
  }

  onCancelEditAssociations(): void {
    this.editingAssociations.set(false);
  }

  onSaveAssociations(): void {
    const current = this.entry();
    if (!current || this.savingAssociations()) return;

    const trimmed = this.associationsControl.value?.trim() ? this.associationsControl.value.trim() : null;
    this.savingAssociations.set(true);

    this.#entryService
      .updateFreeAssociations$(current.id, trimmed)
      .pipe(
        finalize(() => this.savingAssociations.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.entry.set(updated);
          this.editingAssociations.set(false);
          this.messageService.showSuccessMessage(this.#transloco.translate("entry.associationsUpdated"));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  openDeleteModal(): void {
    this.deleteModalOpen.set(true);
  }

  closeDeleteModal(): void {
    this.deleteModalOpen.set(false);
  }

  onConfirmDelete(): void {
    const current = this.entry();
    if (!current || this.deleting()) return;

    this.deleting.set(true);

    this.#entryService
      .delete$(current.id)
      .pipe(
        finalize(() => this.deleting.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.closeDeleteModal();
          this.messageService.showSuccessMessage(this.#transloco.translate("entry.deleted"));
          this.router.navigateByUrl("/entries");
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #patchEntrySymbols(current: IEntryDto, symbolIds: string[], messageKey: string, symbolName: string): void {
    this.updatingSymbol.set(true);

    this.#entryService
      .patch$(current.id, {
        symbolIds,
        version: current.version ?? undefined,
      })
      .pipe(
        finalize(() => this.updatingSymbol.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (updated) => {
          this.entry.set(updated);
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey, { name: symbolName }));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupLoadEntry(): void {
    this.#route.paramMap
      .pipe(
        switchMap((paramMap) => {
          const id = paramMap.get("id");
          if (!id) return EMPTY;

          this.entryLoading.set(true);

          return this.#entryService.findById$(id).pipe(finalize(() => this.entryLoading.set(false)));
        }),
        tap({
          error: () => this.entry.set(null),
        }),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.entry.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupLoadSymbolCatalog(): void {
    const pageRequest = new PageRequest(0, 100, "name,asc");

    forkJoin({
      categories: this.#symbolCategoryService.findSymbolCategories$({}, pageRequest),
      symbols: this.#symbolService.findSymbols$({}, pageRequest),
    })
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: ({ categories, symbols }) => {
          this.categories.set(categories.content);
          this.symbols.set(symbols.content);
        },
        error: () => {},
      });
  }
}
