import { NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize, forkJoin } from "rxjs";
import { LanguageService } from "../../../core/i18n/language.service";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { PageRequest } from "../../../shared/models/page-dto";
import { FormGroupOf } from "../../../shared/types/form-group-of.type";
import { CustomValidators } from "../../../shared/utils/custom-validators.util";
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
import { CLARITY_LEVELS, DREAM_SUBTYPES, EntryLanguage, EntryType, IEntryDto } from "../models/entry-dto";
import { IEntryForm } from "../models/entry-form";

type InlineModalType = "category" | "symbol" | "emotion" | "tag";

@Component({
  selector: "oneiros-entry-form",
  standalone: true,
  imports: [
    NgClass,
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    ModalContentComponent,
    SymbolCategoryFormComponent,
    SymbolFormComponent,
    EmotionFormComponent,
    TagFormComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <header class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col gap-1">
          <h1 class="text-2xl font-semibold tracking-tight text-slate-100">
            {{ (isEditMode() ? "entry.editTitle" : "entry.createTitle") | transloco }}
          </h1>
          <p class="text-sm text-slate-400">
            {{ "entry.formSubtitle" | transloco }}
          </p>
        </div>

        <a
          class="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          routerLink="/entries">
          {{ "common.back" | transloco }}
        </a>
      </header>

      @if (initialLoading()) {
        <p class="py-12 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      } @else {
        <form class="flex flex-col gap-6" [formGroup]="entryFg" (ngSubmit)="onSubmit()">
          <div class="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <label class="text-sm font-medium text-slate-200" for="entry-title">
                {{ "entry.title" | transloco }}
              </label>
              <input
                id="entry-title"
                type="text"
                formControlName="title"
                class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [ngClass]="{
                  'border-rose-500': !!errorHandler.showErrorMessageForKey(entryFg, 'title'),
                  'border-slate-700': !errorHandler.showErrorMessageForKey(entryFg, 'title'),
                }"
                [placeholder]="'entry.titlePlaceholder' | transloco" />
              @if (errorHandler.showErrorMessageForKey(entryFg, "title"); as titleError) {
                <span class="text-xs text-rose-400" role="alert">{{ titleError }}</span>
              }
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <span class="text-sm font-medium text-slate-200">{{ "entry.entryType" | transloco }}</span>
              <div class="grid grid-cols-2 gap-2.5" role="group">
                <button
                  type="button"
                  data-testid="entry-type-dream"
                  class="rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors"
                  [ngClass]="{
                    'border-indigo-500 bg-indigo-600 text-white': isDream(),
                    'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800': !isDream(),
                  }"
                  [attr.aria-pressed]="isDream()"
                  (click)="onSelectEntryType('DREAM')">
                  {{ "entry.dream" | transloco }}
                </button>
                <button
                  type="button"
                  data-testid="entry-type-reflection"
                  class="rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors"
                  [ngClass]="{
                    'border-indigo-500 bg-indigo-600 text-white': !isDream(),
                    'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800': isDream(),
                  }"
                  [attr.aria-pressed]="!isDream()"
                  (click)="onSelectEntryType('REFLECTION')">
                  {{ "entry.reflection" | transloco }}
                </button>
              </div>
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-200" for="entry-occurred-at">
                {{ "entry.occurredAt" | transloco }}
              </label>
              <input
                id="entry-occurred-at"
                type="date"
                formControlName="occurredAt"
                class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                [ngClass]="{
                  'border-rose-500': !!errorHandler.showErrorMessageForKey(entryFg, 'occurredAt'),
                  'border-slate-700': !errorHandler.showErrorMessageForKey(entryFg, 'occurredAt'),
                }" />
              @if (errorHandler.showErrorMessageForKey(entryFg, "occurredAt"); as occurredAtError) {
                <span class="text-xs text-rose-400" role="alert">{{ occurredAtError }}</span>
              }
            </div>

            <div class="flex flex-col gap-1.5">
              <label class="text-sm font-medium text-slate-200" for="entry-language">
                {{ "entry.language" | transloco }}
              </label>
              <select
                id="entry-language"
                formControlName="language"
                class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                <option value="PT">{{ "entry.languages.PT" | transloco }}</option>
                <option value="EN">{{ "entry.languages.EN" | transloco }}</option>
              </select>
            </div>

            @if (isDream()) {
              <div class="flex flex-col gap-1.5" data-testid="dream-subtype-field">
                <label class="text-sm font-medium text-slate-200" for="entry-dream-subtype">
                  {{ "entry.dreamSubtype" | transloco }}
                </label>
                <select
                  id="entry-dream-subtype"
                  formControlName="dreamSubtype"
                  class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                  <option [ngValue]="null">{{ "entry.selectDreamSubtype" | transloco }}</option>
                  @for (subtype of dreamSubtypes; track subtype) {
                    <option [ngValue]="subtype">{{ "entry.subtypes." + subtype | transloco }}</option>
                  }
                </select>
              </div>

              <div class="flex flex-col gap-1.5" data-testid="clarity-level-field">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-sm font-medium text-slate-200">{{ "entry.clarityLevel" | transloco }}</span>
                  @if (entryFg.controls.clarityLevel.value !== null) {
                    <button
                      type="button"
                      class="text-xs text-slate-400 underline hover:text-slate-200"
                      (click)="onSelectClarityLevel(null)">
                      {{ "entry.clearClarity" | transloco }}
                    </button>
                  }
                </div>
                <div class="flex items-center gap-2">
                  @for (level of clarityLevels; track level) {
                    <button
                      type="button"
                      class="flex-1 rounded-lg border py-2 text-sm font-medium transition-colors"
                      [ngClass]="{
                        'border-indigo-500 bg-indigo-600 text-white': entryFg.controls.clarityLevel.value === level,
                        'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800':
                          entryFg.controls.clarityLevel.value !== level,
                      }"
                      [attr.aria-pressed]="entryFg.controls.clarityLevel.value === level"
                      (click)="onSelectClarityLevel(level)">
                      {{ level }}
                    </button>
                  }
                </div>
                <span class="text-xs text-slate-400">{{ "entry.clarityScaleHint" | transloco }}</span>
                @if (errorHandler.showErrorMessageForKey(entryFg, "clarityLevel"); as clarityError) {
                  <span class="text-xs text-rose-400" role="alert">{{ clarityError }}</span>
                }
              </div>
            }
          </div>

          <section
            class="flex flex-col gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
            data-testid="raw-narrative-block">
            <div class="flex flex-col gap-1">
              <label class="text-base font-semibold text-slate-100" for="entry-raw-narrative">
                {{ "entry.rawNarrative" | transloco }}
              </label>
              <p class="text-xs text-slate-400">{{ "entry.rawNarrativeHint" | transloco }}</p>
            </div>
            <textarea
              id="entry-raw-narrative"
              rows="6"
              formControlName="rawNarrative"
              class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              [ngClass]="{
                'border-rose-500': !!errorHandler.showErrorMessageForKey(entryFg, 'rawNarrative'),
                'border-slate-700': !errorHandler.showErrorMessageForKey(entryFg, 'rawNarrative'),
              }"
              [placeholder]="'entry.rawNarrativePlaceholder' | transloco"></textarea>
            @if (errorHandler.showErrorMessageForKey(entryFg, "rawNarrative"); as narrativeError) {
              <span class="text-xs text-rose-400" role="alert">{{ narrativeError }}</span>
            }
          </section>

          <section
            class="flex flex-col gap-2.5 rounded-2xl border border-indigo-900/60 bg-slate-900/50 p-6"
            data-testid="free-associations-block">
            <div class="flex flex-col gap-1">
              <label class="text-base font-semibold text-indigo-200" for="entry-free-associations">
                {{ "entry.freeAssociations" | transloco }}
              </label>
              <p class="text-xs text-slate-400">{{ "entry.freeAssociationsHint" | transloco }}</p>
            </div>
            <textarea
              id="entry-free-associations"
              rows="4"
              formControlName="freeAssociations"
              class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              [placeholder]="'entry.freeAssociationsPlaceholder' | transloco"></textarea>
          </section>

          <section class="flex flex-col gap-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div class="flex flex-col gap-1">
              <h2 class="text-base font-semibold text-slate-100">{{ "entry.taxonomySection" | transloco }}</h2>
              <p class="text-xs text-slate-400">{{ "entry.taxonomySectionHint" | transloco }}</p>
            </div>

            <div class="flex flex-col gap-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-medium text-slate-200">{{ "taxonomy.symbols" | transloco }}</span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="inline-add-category"
                    class="rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800"
                    (click)="openInlineModal('category')">
                    + {{ "entry.inlineAddCategory" | transloco }}
                  </button>
                  <button
                    type="button"
                    data-testid="inline-add-symbol"
                    class="rounded-md border border-indigo-700/80 bg-indigo-950/50 px-2.5 py-1 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/60"
                    (click)="openInlineModal('symbol')">
                    + {{ "entry.inlineAddSymbol" | transloco }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                @for (symbol of symbols(); track symbol.id) {
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
                    [ngClass]="{
                      'border-indigo-500 bg-indigo-600 text-white': isSymbolSelected(symbol.id),
                      'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800': !isSymbolSelected(symbol.id),
                    }"
                    [attr.aria-pressed]="isSymbolSelected(symbol.id)"
                    (click)="onToggleSymbol(symbol.id)">
                    <span>{{ symbol.name }}</span>
                    @if (symbol.categoryName) {
                      <span class="opacity-70">({{ symbol.categoryName }})</span>
                    }
                  </button>
                } @empty {
                  <span class="text-xs text-slate-500">{{ "entry.noSymbols" | transloco }}</span>
                }
              </div>
            </div>

            <div class="flex flex-col gap-2.5 border-t border-slate-800 pt-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-medium text-slate-200">{{ "taxonomy.emotions" | transloco }}</span>
                <button
                  type="button"
                  data-testid="inline-add-emotion"
                  class="rounded-md border border-indigo-700/80 bg-indigo-950/50 px-2.5 py-1 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/60"
                  (click)="openInlineModal('emotion')">
                  + {{ "entry.inlineAddEmotion" | transloco }}
                </button>
              </div>

              <div class="flex flex-wrap gap-2">
                @for (emotion of emotions(); track emotion.id) {
                  <button
                    type="button"
                    class="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
                    [ngClass]="{
                      'border-indigo-500 bg-indigo-600 text-white': isEmotionSelected(emotion.id),
                      'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800': !isEmotionSelected(emotion.id),
                    }"
                    [attr.aria-pressed]="isEmotionSelected(emotion.id)"
                    (click)="onToggleEmotion(emotion.id)">
                    <span class="h-2.5 w-2.5 shrink-0 rounded-full" [style.backgroundColor]="emotion.colorHex"></span>
                    <span>{{ emotion.name }}</span>
                  </button>
                } @empty {
                  <span class="text-xs text-slate-500">{{ "entry.noEmotions" | transloco }}</span>
                }
              </div>
            </div>

            <div class="flex flex-col gap-2.5 border-t border-slate-800 pt-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-medium text-slate-200">{{ "taxonomy.tags" | transloco }}</span>
                <button
                  type="button"
                  data-testid="inline-add-tag"
                  class="rounded-md border border-indigo-700/80 bg-indigo-950/50 px-2.5 py-1 text-xs font-medium text-indigo-200 transition-colors hover:bg-indigo-900/60"
                  (click)="openInlineModal('tag')">
                  + {{ "entry.inlineAddTag" | transloco }}
                </button>
              </div>

              <div class="flex flex-wrap gap-2">
                @for (tag of tags(); track tag.id) {
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
                    [ngClass]="{
                      'border-indigo-500 bg-indigo-600 text-white': isTagSelected(tag.id),
                      'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800': !isTagSelected(tag.id),
                    }"
                    [attr.aria-pressed]="isTagSelected(tag.id)"
                    (click)="onToggleTag(tag.id)">
                    <span>#{{ tag.name }}</span>
                  </button>
                } @empty {
                  <span class="text-xs text-slate-500">{{ "entry.noTags" | transloco }}</span>
                }
              </div>
            </div>
          </section>

          <div class="flex items-center justify-end gap-3">
            <a
              class="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
              routerLink="/entries">
              {{ "common.cancel" | transloco }}
            </a>
            <button
              type="submit"
              class="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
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

    @if (inlineModalOpen() && inlineModal(); as modalType) {
      <oneiros-modal-content
        [title]="inlineModalTitleKey() | transloco"
        [(open)]="inlineModalOpen"
        (closedModal)="closeInlineModal()">
        @switch (modalType) {
          @case ("category") {
            <oneiros-symbol-category-form (emitCloseModal)="closeInlineModal()" (saved)="onCategoryCreated($event)" />
          }
          @case ("symbol") {
            <oneiros-symbol-form
              [categories]="categories()"
              (emitCloseModal)="closeInlineModal()"
              (saved)="onSymbolCreated($event)" />
          }
          @case ("emotion") {
            <oneiros-emotion-form (emitCloseModal)="closeInlineModal()" (saved)="onEmotionCreated($event)" />
          }
          @case ("tag") {
            <oneiros-tag-form (emitCloseModal)="closeInlineModal()" (saved)="onTagCreated($event)" />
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
  readonly dreamSubtypes = DREAM_SUBTYPES;
  readonly clarityLevels = CLARITY_LEVELS;

  editingEntryId = signal<string | null>(null);
  isEditMode = computed<boolean>(() => Boolean(this.editingEntryId()));
  selectedEntryType = signal<EntryType>("DREAM");
  isDream = computed<boolean>(() => this.selectedEntryType() === "DREAM");
  selectedSymbolIds = signal<string[]>([]);
  selectedEmotionIds = signal<string[]>([]);
  selectedTagIds = signal<string[]>([]);
  loading = signal<boolean>(false);
  initialLoading = signal<boolean>(false);

  categories = signal<ISymbolCategoryDto[]>([]);
  symbols = signal<ISymbolDto[]>([]);
  emotions = signal<IEmotionDto[]>([]);
  tags = signal<ITagDto[]>([]);

  inlineModal = signal<InlineModalType | null>(null);
  inlineModalOpen = signal<boolean>(false);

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
  readonly #languageService = inject(LanguageService);
  readonly #transloco = inject(TranslocoService);
  readonly #route = inject(ActivatedRoute);
  readonly #destroyRef = inject(DestroyRef);

  entryFg = this.fb.group<FormGroupOf<IEntryForm>>({
    title: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(200)]),
    entryType: this.fb.control("DREAM", Validators.required),
    dreamSubtype: this.fb.control(null),
    clarityLevel: this.fb.control(null, [Validators.min(1), Validators.max(5)]),
    language: this.fb.control(this.#defaultEntryLanguage(), Validators.required),
    occurredAt: this.fb.control(this.#todayIsoDate(), Validators.required),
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

  onSelectEntryType(entryType: EntryType): void {
    this.entryFg.controls.entryType.setValue(entryType);
  }

  onSelectClarityLevel(level: number | null): void {
    this.entryFg.controls.clarityLevel.setValue(level);
    this.entryFg.controls.clarityLevel.markAsDirty();
  }

  isSymbolSelected(id: string): boolean {
    return this.selectedSymbolIds().includes(id);
  }

  isEmotionSelected(id: string): boolean {
    return this.selectedEmotionIds().includes(id);
  }

  isTagSelected(id: string): boolean {
    return this.selectedTagIds().includes(id);
  }

  onToggleSymbol(id: string): void {
    const next = this.#toggleId(this.selectedSymbolIds(), id);
    this.selectedSymbolIds.set(next);
    this.entryFg.controls.symbolIds.setValue(next);
  }

  onToggleEmotion(id: string): void {
    const next = this.#toggleId(this.selectedEmotionIds(), id);
    this.selectedEmotionIds.set(next);
    this.entryFg.controls.emotionIds.setValue(next);
  }

  onToggleTag(id: string): void {
    const next = this.#toggleId(this.selectedTagIds(), id);
    this.selectedTagIds.set(next);
    this.entryFg.controls.tagIds.setValue(next);
  }

  openInlineModal(type: InlineModalType): void {
    this.inlineModal.set(type);
    this.inlineModalOpen.set(true);
  }

  closeInlineModal(): void {
    this.inlineModalOpen.set(false);
    this.inlineModal.set(null);
  }

  onCategoryCreated(category: ISymbolCategoryDto): void {
    this.categories.update((items) => this.#appendSorted(items, category));
    this.closeInlineModal();
  }

  onSymbolCreated(symbol: ISymbolDto): void {
    this.symbols.update((items) => this.#appendSorted(items, symbol));
    if (!this.isSymbolSelected(symbol.id)) {
      this.onToggleSymbol(symbol.id);
    }
    this.closeInlineModal();
  }

  onEmotionCreated(emotion: IEmotionDto): void {
    this.emotions.update((items) => this.#appendSorted(items, emotion));
    if (!this.isEmotionSelected(emotion.id)) {
      this.onToggleEmotion(emotion.id);
    }
    this.closeInlineModal();
  }

  onTagCreated(tag: ITagDto): void {
    this.tags.update((items) => this.#appendSorted(items, tag));
    if (!this.isTagSelected(tag.id)) {
      this.onToggleTag(tag.id);
    }
    this.closeInlineModal();
  }

  onSubmit(): void {
    if (this.entryFg.invalid) return this.entryFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.entryFg.getRawValue() as IEntryForm;
    const isDreamEntry = raw.entryType === "DREAM";
    const payload: IEntryForm = {
      title: raw.title.trim(),
      entryType: raw.entryType,
      dreamSubtype: isDreamEntry ? raw.dreamSubtype : null,
      clarityLevel: isDreamEntry ? raw.clarityLevel : null,
      language: raw.language,
      occurredAt: raw.occurredAt,
      rawNarrative: raw.rawNarrative.trim(),
      freeAssociations: raw.freeAssociations?.trim() ? raw.freeAssociations.trim() : null,
      symbolIds: this.selectedSymbolIds(),
      emotionIds: this.selectedEmotionIds(),
      tagIds: this.selectedTagIds(),
    };

    const entryId = this.editingEntryId();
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
        error: (error) => this.errorHandler.handleError(error),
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
    this.selectedSymbolIds.set(symbolIds);
    this.selectedEmotionIds.set(emotionIds);
    this.selectedTagIds.set(tagIds);

    this.entryFg.patchValue({
      title: entry.title,
      entryType: entry.entryType,
      dreamSubtype: entry.dreamSubtype,
      clarityLevel: entry.clarityLevel,
      language: entry.language,
      occurredAt: entry.occurredAt,
      rawNarrative: entry.rawNarrative,
      freeAssociations: entry.freeAssociations,
      symbolIds,
      emotionIds,
      tagIds,
    });
  }

  #toggleId(current: string[], id: string): string[] {
    if (current.includes(id)) return current.filter((item) => item !== id);

    return [...current, id];
  }

  #appendSorted<T extends { id: string; name: string }>(items: T[], item: T): T[] {
    const filtered = items.filter((existing) => existing.id !== item.id);

    return [...filtered, item].sort((a, b) => a.name.localeCompare(b.name));
  }

  #defaultEntryLanguage(): EntryLanguage {
    return this.#languageService.currentLanguage() === "en-US" ? "EN" : "PT";
  }

  #todayIsoDate(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
