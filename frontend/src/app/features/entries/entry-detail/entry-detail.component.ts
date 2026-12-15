import { DatePipe, NgClass } from "@angular/common";
import { Component, DestroyRef, inject, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { EMPTY, finalize, switchMap, tap } from "rxjs";
import { BaseComponent } from "../../../shared/base.component";
import { ModalContentComponent } from "../../../shared/components/modal-content/modal-content.component";
import { EntryService } from "../entry.service";
import { CLARITY_LEVELS, IEntryDto } from "../models/entry-dto";

@Component({
  selector: "oneiros-entry-detail",
  standalone: true,
  imports: [DatePipe, NgClass, RouterLink, TranslocoPipe, ModalContentComponent],
  template: `
    <section class="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a
          class="inline-flex items-center justify-center rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          routerLink="/entries">
          {{ "common.back" | transloco }}
        </a>

        @if (entry(); as currentEntry) {
          <div class="flex items-center gap-2">
            <a
              data-testid="detail-edit-link"
              class="rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
              [routerLink]="['/entries', currentEntry.id, 'edit']">
              {{ "common.edit" | transloco }}
            </a>
            <button
              type="button"
              data-testid="detail-delete-button"
              class="rounded-lg border border-rose-800/80 px-3.5 py-2 text-sm font-medium text-rose-300 transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="deleting()"
              (click)="openDeleteModal()">
              {{ "common.delete" | transloco }}
            </button>
          </div>
        }
      </div>

      @if (entryLoading()) {
        <p class="py-12 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      } @else if (entry(); as currentEntry) {
        <header class="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <time class="font-medium text-slate-300" [attr.datetime]="currentEntry.occurredAt">
              {{ currentEntry.occurredAt | date: "dd/MM/yyyy" }}
            </time>

            <span
              class="rounded-md px-2.5 py-0.5 font-medium"
              [ngClass]="{
                'border border-indigo-800/80 bg-indigo-950 text-indigo-200': currentEntry.entryType === 'DREAM',
                'border border-emerald-800/80 bg-emerald-950 text-emerald-200': currentEntry.entryType === 'REFLECTION',
              }">
              {{ (currentEntry.entryType === "DREAM" ? "entry.dream" : "entry.reflection") | transloco }}
            </span>

            @if (currentEntry.entryType === "DREAM" && currentEntry.dreamSubtype) {
              <span
                data-testid="detail-dream-subtype"
                class="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-slate-200">
                {{ "entry.subtypes." + currentEntry.dreamSubtype | transloco }}
              </span>
            }

            <span class="rounded-md border border-slate-800 bg-slate-950 px-2.5 py-0.5 text-slate-400">
              {{ "entry.languages." + currentEntry.language | transloco }}
            </span>
          </div>

          <h1 class="break-words text-2xl font-semibold tracking-tight text-slate-100">
            {{ currentEntry.title }}
          </h1>

          <p class="text-xs text-slate-400">{{ "entry.detailSubtitle" | transloco }}</p>

          @if (currentEntry.entryType === "DREAM" && currentEntry.clarityLevel !== null) {
            <div class="mt-1 flex flex-wrap items-center gap-3" data-testid="detail-clarity-level">
              <span class="text-xs font-medium text-slate-300">
                {{ "entry.clarityBadge" | transloco: { level: currentEntry.clarityLevel } }}
              </span>
              <div class="flex items-center gap-1.5">
                @for (level of clarityLevels; track level) {
                  <span
                    class="h-2 w-6 rounded-full"
                    [ngClass]="{
                      'bg-indigo-500': level <= currentEntry.clarityLevel,
                      'bg-slate-800': level > currentEntry.clarityLevel,
                    }"></span>
                }
              </div>
            </div>
          }
        </header>

        <article
          class="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
          data-testid="detail-raw-narrative">
          <div class="flex flex-col gap-1 border-b border-slate-800 pb-3">
            <h2 class="text-base font-semibold text-slate-100">{{ "entry.rawNarrative" | transloco }}</h2>
            <p class="text-xs text-slate-400">{{ "entry.rawNarrativeHint" | transloco }}</p>
          </div>
          <p class="whitespace-pre-line break-words text-sm leading-7 text-slate-100">
            {{ currentEntry.rawNarrative }}
          </p>
        </article>

        <article
          class="flex flex-col gap-3 rounded-2xl border border-indigo-900/60 bg-slate-900/50 p-6"
          data-testid="detail-free-associations">
          <div class="flex flex-col gap-1 border-b border-indigo-900/40 pb-3">
            <h2 class="text-base font-semibold text-indigo-200">{{ "entry.freeAssociations" | transloco }}</h2>
            <p class="text-xs text-slate-400">{{ "entry.freeAssociationsHint" | transloco }}</p>
          </div>
          @if (currentEntry.freeAssociations) {
            <p class="whitespace-pre-line break-words text-sm leading-7 text-slate-200">
              {{ currentEntry.freeAssociations }}
            </p>
          } @else {
            <p class="text-sm italic text-slate-500">{{ "entry.noFreeAssociations" | transloco }}</p>
          }
        </article>

        <section
          class="flex flex-col gap-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
          data-testid="detail-taxonomy">
          <h2 class="text-base font-semibold text-slate-100">{{ "entry.taxonomySection" | transloco }}</h2>

          <div class="flex flex-col gap-2">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {{ "taxonomy.symbols" | transloco }}
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (symbol of currentEntry.symbols; track symbol.id) {
                <span
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200">
                  <span>{{ symbol.name }}</span>
                  @if (symbol.categoryName) {
                    <span class="text-slate-500">({{ symbol.categoryName }})</span>
                  }
                </span>
              } @empty {
                <span class="text-xs text-slate-500">{{ "entry.noLinkedSymbols" | transloco }}</span>
              }
            </div>
          </div>

          <div class="flex flex-col gap-2 border-t border-slate-800 pt-4">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {{ "taxonomy.emotions" | transloco }}
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (emotion of currentEntry.emotions; track emotion.id) {
                <span
                  class="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200">
                  <span class="h-2.5 w-2.5 shrink-0 rounded-full" [style.backgroundColor]="emotion.colorHex"></span>
                  <span>{{ emotion.name }}</span>
                </span>
              } @empty {
                <span class="text-xs text-slate-500">{{ "entry.noLinkedEmotions" | transloco }}</span>
              }
            </div>
          </div>

          <div class="flex flex-col gap-2 border-t border-slate-800 pt-4">
            <h3 class="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {{ "taxonomy.tags" | transloco }}
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (tag of currentEntry.tags; track tag.id) {
                <span
                  class="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300">
                  #{{ tag.name }}
                </span>
              } @empty {
                <span class="text-xs text-slate-500">{{ "entry.noLinkedTags" | transloco }}</span>
              }
            </div>
          </div>
        </section>
      } @else {
        <p class="rounded-xl border border-dashed border-slate-800 p-10 text-center text-sm text-slate-400">
          {{ "entry.notFound" | transloco }}
        </p>
      }
    </section>

    @if (deleteModalOpen() && entry(); as currentEntry) {
      <oneiros-modal-content
        [title]="'entry.deleteConfirmTitle' | transloco"
        [(open)]="deleteModalOpen"
        (closedModal)="closeDeleteModal()">
        <div class="flex flex-col gap-5">
          <p class="text-sm text-slate-300">
            {{ "entry.deleteConfirmMessage" | transloco: { title: currentEntry.title } }}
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
  deleteModalOpen = signal<boolean>(false);
  deleting = signal<boolean>(false);

  readonly #entryService = inject(EntryService);
  readonly #transloco = inject(TranslocoService);
  readonly #route = inject(ActivatedRoute);
  readonly #destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.#setupLoadEntry();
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
}
