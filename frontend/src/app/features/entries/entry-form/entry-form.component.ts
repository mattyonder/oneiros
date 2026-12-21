import { HttpErrorResponse } from "@angular/common/http";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize, forkJoin } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PageRequest } from "../../../shared/models/page-dto";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import {
  EmotionQuadrant,
  EmotionQuadrantPickerComponent,
  IEmotionItem,
  InputDateComponent,
  InputTextComponent,
  ISegmentedOption,
  ISelectOption,
  MultiSelectChipsComponent,
  ScaleSelectorComponent,
  SegmentedControlComponent,
  SelectDropdownComponent,
  TextareaEditorialComponent,
} from "../../../shared/ui";
import { CustomValidators } from "../../../shared/utils/custom-validators.util";
import { formatLocalIsoDate } from "../../../shared/utils/local-date.util";
import { EmotionFormComponent } from "../../taxonomy/emotions/emotion-form/emotion-form.component";
import { EmotionService } from "../../taxonomy/emotions/emotion.service";
import { IEmotionDto } from "../../taxonomy/emotions/models/emotion-dto";
import { ISymbolCategoryDto } from "../../taxonomy/symbol-categories/models/symbol-category-dto";
import { SymbolCategoryFormComponent } from "../../taxonomy/symbol-categories/symbol-category-form/symbol-category-form.component";
import { SymbolCategoryService } from "../../taxonomy/symbol-categories/symbol-category.service";
import { ISymbolDto } from "../../taxonomy/symbols/models/symbol-dto";
import { SymbolFormComponent } from "../../taxonomy/symbols/symbol-form/symbol-form.component";
import { SymbolService } from "../../taxonomy/symbols/symbol.service";
import { ITagDto } from "../../taxonomy/tags/models/tag-dto";
import { TagFormComponent } from "../../taxonomy/tags/tag-form/tag-form.component";
import { TagService } from "../../taxonomy/tags/tag.service";
import { EntryService } from "../entry.service";
import { DREAM_SUBTYPES, DreamSubtype, EntryStatus, EntryType, IEntryDto } from "../models/entry-dto";
import { IEntryForm } from "../models/entry-form";

type InlineModalType = "category" | "symbol" | "emotion" | "tag";

@Component({
  selector: "oneiros-entry-form",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    ModalContentComponent,
    EmotionQuadrantPickerComponent,
    InputDateComponent,
    InputTextComponent,
    MultiSelectChipsComponent,
    ScaleSelectorComponent,
    SegmentedControlComponent,
    SelectDropdownComponent,
    TextareaEditorialComponent,
    SymbolCategoryFormComponent,
    SymbolFormComponent,
    EmotionFormComponent,
    TagFormComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col gap-1">
          <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
            {{ (isEditMode() ? "entry.editTitle" : "entry.createTitle") | transloco }}
          </h1>
          <p class="text-sm text-secondary">
            {{ "entry.formSubtitle" | transloco }}
          </p>
        </div>

        <a
          class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-elevated"
          routerLink="/entries">
          {{ "common.back" | transloco }}
        </a>
      </header>

      @if (versionConflict()) {
        <div
          role="alert"
          data-testid="entry-version-conflict-alert"
          class="flex flex-col gap-3 rounded-organic-lg border border-status-warning/60 bg-status-warning-bg p-5 text-status-warning sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-col gap-1">
            <h2 class="text-sm font-semibold">{{ "entry.versionConflictTitle" | transloco }}</h2>
            <p class="text-xs leading-relaxed">{{ "entry.versionConflictDescription" | transloco }}</p>
          </div>

          <button
            type="button"
            data-testid="reload-latest-entry"
            class="min-h-11 shrink-0 rounded-organic-sm border border-status-warning/70 bg-surface px-4 py-2 text-xs font-semibold text-primary transition-colors hover:bg-elevated"
            (click)="onReloadLatest()">
            {{ "entry.reloadLatest" | transloco }}
          </button>
        </div>
      }

      @if (initialLoading()) {
        <p class="py-12 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      } @else {
        <form class="flex flex-col gap-6" [formGroup]="entryFg" (ngSubmit)="onSubmit()">
          <div class="grid gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:grid-cols-2 sm:p-6">
            <div class="sm:col-span-2">
              <oneiros-input-text
                inputId="entry-title"
                formControlName="title"
                [maxLength]="200"
                [showCounter]="true"
                [clearable]="true"
                [label]="'entry.titleOptional' | transloco"
                [placeholder]="'entry.titlePlaceholder' | transloco"
                [error]="errorHandler.showErrorMessageForKey(entryFg, 'title')" />
            </div>

            <div class="flex flex-col gap-1.5">
              <span class="text-sm font-medium text-primary">{{ "entry.entryType" | transloco }}</span>
              <oneiros-segmented-control
                data-testid="entry-type-segmented"
                formControlName="entryType"
                [options]="entryTypeOptions()"
                [ariaLabel]="'entry.entryType' | transloco" />
            </div>

            <div class="flex flex-col gap-1.5">
              <span class="text-sm font-medium text-primary">{{ "entry.status" | transloco }}</span>
              <oneiros-segmented-control
                data-testid="entry-status-segmented"
                formControlName="entryStatus"
                [options]="entryStatusOptions()"
                [ariaLabel]="'entry.status' | transloco" />
            </div>

            <div class="sm:col-span-2">
              <oneiros-input-date
                inputId="entry-occurred-at"
                formControlName="occurredAt"
                [label]="'entry.occurredAt' | transloco"
                [error]="errorHandler.showErrorMessageForKey(entryFg, 'occurredAt')"
                [required]="true" />
            </div>

            @if (isDream()) {
              <div data-testid="dream-only-fields" class="grid gap-4 sm:col-span-2 sm:grid-cols-2">
                <oneiros-select-dropdown
                  inputId="entry-dream-subtype"
                  formControlName="dreamSubtype"
                  [label]="'entry.dreamSubtype' | transloco"
                  [placeholder]="'entry.selectDreamSubtype' | transloco"
                  [options]="dreamSubtypeOptions()"
                  [clearable]="true" />

                <oneiros-scale-selector
                  inputId="entry-clarity-level"
                  formControlName="clarityLevel"
                  [label]="'entry.clarityLevel' | transloco"
                  [hint]="'entry.clarityScaleHint' | transloco"
                  [min]="1"
                  [max]="5"
                  [clearable]="true" />
              </div>
            }
          </div>

          <div class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6">
            <oneiros-textarea-editorial
              inputId="entry-raw-narrative"
              formControlName="rawNarrative"
              [label]="'entry.rawNarrative' | transloco"
              [hint]="'entry.rawNarrativeHint' | transloco"
              [placeholder]="'entry.rawNarrativePlaceholder' | transloco"
              [minRows]="6"
              [autoResize]="true"
              [required]="true"
              [error]="errorHandler.showErrorMessageForKey(entryFg, 'rawNarrative')" />
          </div>

          <div
            class="flex flex-col gap-3 rounded-organic-lg border border-accent-primary/35 bg-surface/90 p-5 sm:p-6"
            data-testid="free-associations-section">
            <oneiros-textarea-editorial
              inputId="entry-free-associations"
              formControlName="freeAssociations"
              [label]="'entry.freeAssociations' | transloco"
              [hint]="'entry.freeAssociationsHint' | transloco"
              [placeholder]="'entry.freeAssociationsPlaceholder' | transloco"
              [minRows]="4"
              [autoResize]="true" />
          </div>

          <section class="flex flex-col gap-5 rounded-organic-lg border border-border-subtle bg-surface p-5 sm:p-6">
            <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex flex-col gap-1">
                <h2 class="oneiros-prose-title text-base font-semibold text-primary">
                  {{ "entry.taxonomySection" | transloco }}
                </h2>
                <p class="text-xs text-secondary">{{ "entry.taxonomySectionHint" | transloco }}</p>
              </div>

              <button
                type="button"
                data-testid="inline-add-category"
                class="min-h-11 shrink-0 rounded-organic-sm border border-border-subtle bg-elevated px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-primary/60"
                (click)="openInlineModal('category')">
                + {{ "entry.inlineAddCategory" | transloco }}
              </button>
            </div>

            <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-4">
              <oneiros-multi-select-chips
                inputId="entry-symbols"
                data-testid="entry-symbols-chips"
                formControlName="symbolIds"
                [label]="'taxonomy.symbols' | transloco"
                [placeholder]="'taxonomy.symbol.searchPlaceholder' | transloco"
                [options]="symbolOptions()"
                [allowCreate]="true"
                (createOption)="onCreateInlineSymbol($event)" />
            </div>

            <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-4">
              <oneiros-emotion-quadrant-picker
                inputId="entry-emotions"
                data-testid="entry-emotions-picker"
                formControlName="emotionIds"
                [label]="'taxonomy.emotions' | transloco"
                [emotions]="emotionItems()"
                [multiple]="true"
                [allowQuickCreate]="true"
                [allowImportPresets]="true"
                (quickCreate)="onQuickCreateEmotion($event)"
                (importPresets)="onImportEmotionPresets()" />
            </div>

            <div class="flex flex-col gap-2 border-t border-border-subtle/70 pt-4">
              <oneiros-multi-select-chips
                inputId="entry-tags"
                data-testid="entry-tags-chips"
                formControlName="tagIds"
                [label]="'taxonomy.tags' | transloco"
                [placeholder]="'taxonomy.tag.searchPlaceholder' | transloco"
                [options]="tagOptions()"
                [allowCreate]="true"
                (createOption)="onCreateInlineTag($event)" />
            </div>
          </section>

          <div class="flex items-center justify-end gap-3">
            <a
              class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-surface px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-elevated"
              routerLink="/entries">
              {{ "common.cancel" | transloco }}
            </a>
            <button
              type="submit"
              data-testid="submit-entry"
              class="min-h-11 rounded-organic-md bg-accent-primary px-6 py-2.5 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="loading()">
              @if (loading()) {
                {{ "common.loading" | transloco }}
              } @else {
                {{ "common.save" | transloco }}
              }
            </button>
          </div>
        </form>
      }
    </section>

    @if (inlineModalOpen() && inlineModal(); as activeModal) {
      <oneiros-modal-content
        [title]="inlineModalTitleKey() | transloco"
        [(open)]="inlineModalOpen"
        (closedModal)="closeInlineModal()">
        @switch (activeModal) {
          @case ("category") {
            <oneiros-symbol-category-form (saved)="onCategoryCreated($event)" (emitCloseModal)="closeInlineModal()" />
          }
          @case ("symbol") {
            <oneiros-symbol-form
              [categories]="categories()"
              [initialName]="pendingInlineTerm()"
              (saved)="onSymbolCreated($event)"
              (emitCloseModal)="closeInlineModal()" />
          }
          @case ("emotion") {
            <oneiros-emotion-form
              [initialQuadrant]="pendingEmotionQuadrant()"
              (saved)="onEmotionCreated($event)"
              (emitCloseModal)="closeInlineModal()" />
          }
          @case ("tag") {
            <oneiros-tag-form
              [initialName]="pendingInlineTerm()"
              (saved)="onTagCreated($event)"
              (emitCloseModal)="closeInlineModal()" />
          }
        }
      </oneiros-modal-content>
    }
  `,
  host: {
    class: "block w-full",
  },
})
export class EntryFormComponent extends BaseComponent implements OnInit {
  editingEntryId = signal<string | null>(null);
  entryVersion = signal<number | null>(null);
  versionConflict = signal<boolean>(false);
  isEditMode = computed<boolean>(() => Boolean(this.editingEntryId()));
  initialLoading = signal<boolean>(false);
  loading = signal<boolean>(false);

  selectedEntryType = signal<EntryType>("DREAM");
  isDream = computed<boolean>(() => this.selectedEntryType() === "DREAM");

  categories = signal<ISymbolCategoryDto[]>([]);
  symbols = signal<ISymbolDto[]>([]);
  emotions = signal<IEmotionDto[]>([]);
  tags = signal<ITagDto[]>([]);

  inlineModal = signal<InlineModalType | null>(null);
  inlineModalOpen = signal<boolean>(false);
  pendingInlineTerm = signal<string | null>(null);
  pendingEmotionQuadrant = signal<EmotionQuadrant | null>(null);

  inlineModalTitleKey = computed<string>(() => {
    switch (this.inlineModal()) {
      case "category":
        return "taxonomy.categories.createTitle";
      case "symbol":
        return "taxonomy.symbol.createTitle";
      case "emotion":
        return "taxonomy.emotion.createTitle";
      case "tag":
        return "taxonomy.tag.createTitle";
      default:
        return "";
    }
  });

  readonly #entryService = inject(EntryService);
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

  entryTypeOptions = computed<ISegmentedOption<EntryType>[]>(() => {
    this.#activeLang();

    return [
      { value: "DREAM", label: this.#transloco.translate("entry.dream") },
      { value: "REFLECTION", label: this.#transloco.translate("entry.reflection") },
    ];
  });

  entryStatusOptions = computed<ISegmentedOption<EntryStatus>[]>(() => {
    this.#activeLang();

    return [
      { value: "DRAFT", label: this.#transloco.translate("entry.statuses.DRAFT") },
      { value: "PUBLISHED", label: this.#transloco.translate("entry.statuses.PUBLISHED") },
    ];
  });

  dreamSubtypeOptions = computed<ISelectOption<DreamSubtype>[]>(() => {
    this.#activeLang();

    return DREAM_SUBTYPES.map((subtype) => ({
      value: subtype,
      label: this.#transloco.translate(`entry.subtypes.${subtype}`),
    }));
  });

  symbolOptions = computed<ISelectOption<string>[]>(() =>
    this.symbols().map((symbol) => ({
      value: symbol.id,
      label: symbol.name,
      description: symbol.categoryName ?? undefined,
    }))
  );

  emotionItems = computed<IEmotionItem[]>(() =>
    this.emotions().map((emotion) => ({
      id: emotion.id,
      name: emotion.name,
      colorHex: emotion.colorHex,
      quadrant: emotion.quadrant ?? null,
      glyph: emotion.glyph ?? null,
    }))
  );

  tagOptions = computed<ISelectOption<string>[]>(() =>
    this.tags().map((tag) => ({
      value: tag.id,
      label: `#${tag.name}`,
    }))
  );

  entryFg = this.fb.group<FormGroupOf<IEntryForm>>({
    title: this.fb.control(null, Validators.maxLength(200)),
    entryType: this.fb.control("DREAM", Validators.required),
    dreamSubtype: this.fb.control(null),
    clarityLevel: this.fb.control(null, [Validators.min(1), Validators.max(5)]),
    entryStatus: this.fb.control("PUBLISHED", Validators.required),
    version: this.fb.control(null),
    occurredAt: this.fb.control(formatLocalIsoDate(), Validators.required),
    rawNarrative: this.fb.control(null, CustomValidators.notBlank),
    freeAssociations: this.fb.control(null),
    symbolIds: this.fb.control([]),
    emotionIds: this.fb.control([]),
    tagIds: this.fb.control([]),
  });

  ngOnInit(): void {
    this.#setupEntryTypeChanges();
    this.#loadTaxonomyOptions();
    this.#loadEntryIfEditing();
  }

  openInlineModal(type: InlineModalType): void {
    this.pendingInlineTerm.set(null);
    this.pendingEmotionQuadrant.set(null);
    this.inlineModal.set(type);
    this.inlineModalOpen.set(true);
  }

  onCreateInlineSymbol(term: string): void {
    this.pendingInlineTerm.set(term);
    this.inlineModal.set("symbol");
    this.inlineModalOpen.set(true);
  }

  onCreateInlineTag(term: string): void {
    this.pendingInlineTerm.set(term);
    this.inlineModal.set("tag");
    this.inlineModalOpen.set(true);
  }

  onQuickCreateEmotion(quadrant: EmotionQuadrant | null): void {
    this.pendingEmotionQuadrant.set(quadrant);
    this.inlineModal.set("emotion");
    this.inlineModalOpen.set(true);
  }

  onImportEmotionPresets(): void {
    this.#emotionService
      .importPresets$()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: (imported) => {
          this.emotions.update((current) => {
            const merged = [...current];
            for (const item of imported) {
              if (!merged.some((existing) => existing.id === item.id)) {
                merged.push(item);
              }
            }

            return merged.sort((a, b) => a.name.localeCompare(b.name));
          });
          this.messageService.showSuccessMessage(this.#transloco.translate("taxonomy.emotion.presetsImported"));
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  closeInlineModal(): void {
    this.inlineModalOpen.set(false);
    this.inlineModal.set(null);
    this.pendingInlineTerm.set(null);
    this.pendingEmotionQuadrant.set(null);
  }

  onCategoryCreated(category: ISymbolCategoryDto): void {
    this.categories.update((items) => this.#appendSorted(items, category));
    this.closeInlineModal();
  }

  onSymbolCreated(symbol: ISymbolDto): void {
    this.symbols.update((items) => this.#appendSorted(items, symbol));
    const current = this.entryFg.controls.symbolIds.value ?? [];
    if (!current.includes(symbol.id)) {
      this.entryFg.controls.symbolIds.setValue([...current, symbol.id]);
    }
    this.closeInlineModal();
  }

  onEmotionCreated(emotion: IEmotionDto): void {
    this.emotions.update((items) => this.#appendSorted(items, emotion));
    const current = this.entryFg.controls.emotionIds.value ?? [];
    if (!current.includes(emotion.id)) {
      this.entryFg.controls.emotionIds.setValue([...current, emotion.id]);
    }
    this.closeInlineModal();
  }

  onTagCreated(tag: ITagDto): void {
    this.tags.update((items) => this.#appendSorted(items, tag));
    const current = this.entryFg.controls.tagIds.value ?? [];
    if (!current.includes(tag.id)) {
      this.entryFg.controls.tagIds.setValue([...current, tag.id]);
    }
    this.closeInlineModal();
  }

  onReloadLatest(): void {
    const entryId = this.editingEntryId();
    if (!entryId) return;

    this.versionConflict.set(false);
    this.#fetchEntryById(entryId);
  }

  onSubmit(): void {
    if (this.entryFg.invalid) return this.entryFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);
    this.versionConflict.set(false);

    const raw = this.entryFg.getRawValue() as IEntryForm;
    const isDreamEntry = raw.entryType === "DREAM";
    const entryId = this.editingEntryId();
    const trimmedTitle = raw.title?.trim() ? raw.title.trim() : null;

    const payload: IEntryForm = {
      title: trimmedTitle,
      entryType: raw.entryType,
      dreamSubtype: isDreamEntry ? raw.dreamSubtype : null,
      clarityLevel: isDreamEntry ? raw.clarityLevel : null,
      entryStatus: raw.entryStatus ?? "PUBLISHED",
      version: entryId ? this.entryVersion() : undefined,
      occurredAt: raw.occurredAt,
      rawNarrative: raw.rawNarrative.trim(),
      freeAssociations: raw.freeAssociations?.trim() ? raw.freeAssociations.trim() : null,
      symbolIds: raw.symbolIds ?? [],
      emotionIds: raw.emotionIds ?? [],
      tagIds: raw.tagIds ?? [],
    };

    const request$ = entryId ? this.#entryService.update$(entryId, payload) : this.#entryService.create$(payload);

    request$
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          const messageKey = entryId ? "entry.updated" : "entry.created";
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey));
          this.router.navigateByUrl("/entries");
        },
        error: (error) => {
          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.versionConflict.set(true);
            return;
          }

          this.errorHandler.handleError(error);
        },
      });
  }

  #setupEntryTypeChanges(): void {
    this.entryFg.controls.entryType.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((entryType) => {
      const resolvedType: EntryType = entryType ?? "DREAM";
      this.selectedEntryType.set(resolvedType);

      if (resolvedType !== "DREAM") {
        this.entryFg.controls.dreamSubtype.setValue(null, { emitEvent: false });
        this.entryFg.controls.clarityLevel.setValue(null, { emitEvent: false });
        this.entryFg.controls.clarityLevel.clearValidators();
        this.entryFg.controls.clarityLevel.updateValueAndValidity({ emitEvent: false });
        return;
      }

      this.entryFg.controls.clarityLevel.setValidators([Validators.min(1), Validators.max(5)]);
      this.entryFg.controls.clarityLevel.updateValueAndValidity({ emitEvent: false });
    });
  }

  #loadTaxonomyOptions(): void {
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

  #loadEntryIfEditing(): void {
    const entryId = this.#route.snapshot.paramMap.get("id");
    if (!entryId) return;

    this.editingEntryId.set(entryId);
    this.#fetchEntryById(entryId);
  }

  #fetchEntryById(entryId: string): void {
    this.initialLoading.set(true);

    this.#entryService
      .findById$(entryId)
      .pipe(
        finalize(() => this.initialLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (entry) => this.#patchEntry(entry),
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #patchEntry(entry: IEntryDto): void {
    const symbolIds = entry.symbols.map((symbol) => symbol.id);
    const emotionIds = entry.emotions.map((emotion) => emotion.id);
    const tagIds = entry.tags.map((tag) => tag.id);

    this.selectedEntryType.set(entry.entryType);
    this.entryVersion.set(entry.version ?? 0);

    this.entryFg.patchValue({
      title: entry.title,
      entryType: entry.entryType,
      dreamSubtype: entry.dreamSubtype,
      clarityLevel: entry.clarityLevel,
      entryStatus: entry.entryStatus ?? "PUBLISHED",
      version: entry.version ?? 0,
      occurredAt: entry.occurredAt,
      rawNarrative: entry.rawNarrative,
      freeAssociations: entry.freeAssociations,
      symbolIds,
      emotionIds,
      tagIds,
    });
  }

  #appendSorted<T extends { id: string; name: string }>(items: T[], item: T): T[] {
    const filtered = items.filter((existing) => existing.id !== item.id);

    return [...filtered, item].sort((a, b) => a.name.localeCompare(b.name));
  }
}
