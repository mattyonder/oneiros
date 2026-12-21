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
import { EmotionGlyphComponent, EmptyStateComponent, InputTextComponent } from "../../../shared/ui";
import { ParamsSubjectBuilder } from "../../../shared/utils/params.util";
import { EmotionFormComponent } from "./emotion-form/emotion-form.component";
import { EmotionService } from "./emotion.service";
import { IEmotionDto, IEmotionPresetDto } from "./models/emotion-dto";
import { IEmotionFilter } from "./models/emotion-filter";

@Component({
  selector: "oneiros-emotion-list",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    ModalContentComponent,
    PaginationComponent,
    EmotionGlyphComponent,
    EmptyStateComponent,
    InputTextComponent,
    EmotionFormComponent,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="w-full sm:max-w-xs">
          <oneiros-input-text
            inputId="emotion-search"
            type="search"
            leadingIcon="search"
            [clearable]="true"
            [formControl]="searchControl"
            [placeholder]="'taxonomy.emotion.searchPlaceholder' | transloco" />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="open-emotion-presets"
            class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-sm border border-accent-warm/50 bg-accent-warm/15 px-4 py-2 text-sm font-medium text-accent-warm transition-colors hover:bg-accent-warm/25"
            (click)="openPresetsModal()">
            {{ "taxonomy.emotion.presetsAction" | transloco }}
          </button>

          <button
            type="button"
            data-testid="add-emotion-button"
            class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-sm bg-accent-primary px-4 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
            (click)="openModal()">
            {{ "taxonomy.emotion.add" | transloco }}
          </button>
        </div>
      </div>

      @if (emotionsPage() && !emotionsLoading()) {
        <div class="flex flex-col gap-2.5">
          @for (emotion of emotionsPage()?.content ?? []; track emotion.id) {
            <article
              data-testid="emotion-card"
              class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex min-w-0 flex-auto items-center gap-3">
                <span
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-organic-sm border bg-elevated"
                  [style.border-color]="emotion.colorHex"
                  [style.color]="emotion.colorHex">
                  <oneiros-emotion-glyph [glyph]="emotion.glyph" size="md" />
                </span>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="break-words text-sm font-semibold text-primary">{{ emotion.name }}</h3>
                    @if (emotion.quadrant) {
                      <span
                        class="rounded-organic-pill border border-border-subtle bg-elevated px-2.5 py-0.5 text-[11px] text-secondary">
                        {{ "domain.emotions.quadrants." + emotion.quadrant + ".title" | transloco }}
                      </span>
                    }
                  </div>
                  <span class="font-mono text-xs text-secondary">{{ emotion.colorHex }}</span>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated/60 px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                  (click)="openModal(emotion)">
                  {{ "common.edit" | transloco }}
                </button>
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-status-error/45 bg-status-error-bg px-3.5 py-2 text-xs font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="deletingId() === emotion.id"
                  (click)="onDelete(emotion)">
                  {{ "common.delete" | transloco }}
                </button>
              </div>
            </article>
          } @empty {
            <oneiros-empty-state
              illustration="botanical-leaf"
              [title]="'taxonomy.emotion.empty' | transloco"
              [description]="'emptyStates.taxonomy.description' | transloco"
              [actionLabel]="'taxonomy.emotion.add' | transloco"
              (actionClick)="openModal()" />
          }
        </div>

        @if (emotionsPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-8 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
      }
    </div>

    @if (modalOpen()) {
      <oneiros-modal-content
        [title]="(selectedEmotion() ? 'taxonomy.emotion.editTitle' : 'taxonomy.emotion.createTitle') | transloco"
        [(open)]="modalOpen"
        (closedModal)="closeModal()">
        <oneiros-emotion-form
          [emotionToEdit]="selectedEmotion()"
          (emitCloseModal)="closeModal()"
          (emitCloseModalAfterSuccess)="closeModalAfterSuccess()" />
      </oneiros-modal-content>
    }

    @if (presetsModalOpen()) {
      <oneiros-modal-content
        widthClass="max-w-xl"
        [title]="'taxonomy.emotion.presetsModalTitle' | transloco"
        [(open)]="presetsModalOpen"
        (closedModal)="closePresetsModal()">
        <div class="flex flex-col gap-4" data-testid="emotion-presets-modal">
          <p class="text-sm text-secondary">
            {{ "taxonomy.emotion.presetsModalDescription" | transloco }}
          </p>

          @if (presetsLoading()) {
            <p class="py-6 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
          } @else {
            <div class="grid gap-2.5 sm:grid-cols-2">
              @for (preset of presets(); track preset.name) {
                <div class="flex items-center gap-3 rounded-organic-md border border-border-subtle bg-elevated/70 p-3">
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-organic-sm border bg-surface"
                    [style.border-color]="preset.colorHex"
                    [style.color]="preset.colorHex">
                    <oneiros-emotion-glyph [glyph]="preset.glyph" size="md" />
                  </span>
                  <div class="min-w-0">
                    <p class="truncate text-sm font-medium text-primary">{{ preset.name }}</p>
                    <p class="truncate text-[11px] text-secondary">
                      {{ "domain.emotions.quadrants." + preset.quadrant + ".title" | transloco }}
                    </p>
                  </div>
                </div>
              } @empty {
                <p class="col-span-full py-4 text-center text-xs text-secondary">
                  {{ "taxonomy.emotion.presetsEmpty" | transloco }}
                </p>
              }
            </div>
          }

          <div class="flex items-center justify-end gap-2.5 border-t border-border-subtle/70 pt-4">
            <button
              type="button"
              class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-4 py-2 text-sm font-medium text-primary"
              (click)="closePresetsModal()">
              {{ "common.cancel" | transloco }}
            </button>
            <button
              type="button"
              data-testid="import-emotion-presets"
              class="min-h-11 rounded-organic-sm bg-accent-primary px-5 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="importingPresets() || presetsLoading()"
              (click)="onImportPresets()">
              {{ (importingPresets() ? "common.loading" : "taxonomy.emotion.importPresets") | transloco }}
            </button>
          </div>
        </div>
      </oneiros-modal-content>
    }
  `,
  host: {
    class: "block",
  },
})
export class EmotionListComponent extends BaseComponent implements OnInit {
  emotionsPage = signal<IPage<IEmotionDto> | null>(null);
  emotionsLoading = signal<boolean>(false);
  deletingId = signal<string | null>(null);
  modalOpen = signal<boolean>(false);
  selectedEmotion = signal<IEmotionDto | null>(null);

  presetsModalOpen = signal<boolean>(false);
  presetsLoading = signal<boolean>(false);
  importingPresets = signal<boolean>(false);
  presets = signal<IEmotionPresetDto[]>([]);

  searchControl = this.fb.control<string | null>(null);
  params$ = new ParamsSubjectBuilder<IEmotionFilter>({}, new PageRequest(0, 10, "name,asc"));

  readonly #emotionService = inject(EmotionService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.#setupSearch();
    this.#fetchEmotions();
  }

  openModal(emotion?: IEmotionDto): void {
    this.selectedEmotion.set(emotion ?? null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.selectedEmotion.set(null);
  }

  closeModalAfterSuccess(): void {
    this.closeModal();
    this.params$.apply();
  }

  openPresetsModal(): void {
    this.presetsModalOpen.set(true);
    this.presetsLoading.set(true);

    this.#emotionService
      .getPresets$()
      .pipe(
        finalize(() => this.presetsLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (presets) => this.presets.set(presets),
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  closePresetsModal(): void {
    this.presetsModalOpen.set(false);
  }

  onImportPresets(): void {
    if (this.importingPresets()) return;

    this.importingPresets.set(true);

    this.#emotionService
      .importPresets$()
      .pipe(
        finalize(() => this.importingPresets.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("taxonomy.emotion.presetsImported"));
          this.closePresetsModal();
          this.params$.apply();
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  onChangePage(page: number): void {
    this.params$.update({ pagination: new PageRequest(page, 10, "name,asc") }).apply();
  }

  onDelete(emotion: IEmotionDto): void {
    if (this.deletingId()) return;

    this.deletingId.set(emotion.id);

    this.#emotionService
      .delete$(emotion.id)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("taxonomy.emotion.deleted"));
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

  #fetchEmotions(): void {
    this.params$
      .asObservable()
      .pipe(
        tap(() => this.emotionsLoading.set(true)),
        switchMap(({ filters, pagination }) =>
          this.#emotionService.findEmotions$(filters, pagination).pipe(finalize(() => this.emotionsLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.emotionsPage.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
