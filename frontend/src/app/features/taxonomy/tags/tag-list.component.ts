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
import { ITagDto } from "./models/tag-dto";
import { ITagFilter } from "./models/tag-filter";
import { TagFormComponent } from "./tag-form/tag-form.component";
import { TagService } from "./tag.service";

@Component({
  selector: "oneiros-tag-list",
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, ModalContentComponent, PaginationComponent, TagFormComponent],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          [formControl]="searchControl"
          class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:max-w-xs"
          [placeholder]="'taxonomy.tag.searchPlaceholder' | transloco" />

        <button
          type="button"
          class="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          (click)="openModal()">
          {{ "taxonomy.tag.add" | transloco }}
        </button>
      </div>

      @if (tagsPage() && !tagsLoading()) {
        <div class="flex flex-col gap-2.5">
          @for (tag of tagsPage()?.content ?? []; track tag.id) {
            <article
              class="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0 flex-auto">
                <h3 class="break-words text-sm font-semibold text-slate-100">{{ tag.name }}</h3>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800"
                  (click)="openModal(tag)">
                  {{ "common.edit" | transloco }}
                </button>
                <button
                  type="button"
                  class="rounded-lg border border-rose-800/80 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-950 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="deletingId() === tag.id"
                  (click)="onDelete(tag)">
                  {{ "common.delete" | transloco }}
                </button>
              </div>
            </article>
          } @empty {
            <p class="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
              {{ "taxonomy.tag.empty" | transloco }}
            </p>
          }
        </div>

        @if (tagsPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-8 text-center text-sm text-slate-400">{{ "common.loading" | transloco }}</p>
      }
    </div>

    @if (modalOpen()) {
      <oneiros-modal-content
        [title]="(selectedTag() ? 'taxonomy.tag.editTitle' : 'taxonomy.tag.createTitle') | transloco"
        [(open)]="modalOpen"
        (closedModal)="closeModal()">
        <oneiros-tag-form
          [tagToEdit]="selectedTag()"
          (emitCloseModal)="closeModal()"
          (emitCloseModalAfterSuccess)="closeModalAfterSuccess()" />
      </oneiros-modal-content>
    }
  `,
  host: {
    class: "block",
  },
})
export class TagListComponent extends BaseComponent implements OnInit {
  tagsPage = signal<IPage<ITagDto> | null>(null);
  tagsLoading = signal<boolean>(false);
  deletingId = signal<string | null>(null);
  modalOpen = signal<boolean>(false);
  selectedTag = signal<ITagDto | null>(null);

  searchControl = this.fb.control<string | null>(null);
  params$ = new ParamsSubjectBuilder<ITagFilter>({}, new PageRequest(0, 10, "name,asc"));

  readonly #tagService = inject(TagService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.#setupSearch();
    this.#fetchTags();
  }

  openModal(tag?: ITagDto): void {
    this.selectedTag.set(tag ?? null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.selectedTag.set(null);
  }

  closeModalAfterSuccess(): void {
    this.closeModal();
    this.params$.apply();
  }

  onChangePage(page: number): void {
    this.params$.update({ pagination: new PageRequest(page, 10, "name,asc") }).apply();
  }

  onDelete(tag: ITagDto): void {
    if (this.deletingId()) return;

    this.deletingId.set(tag.id);

    this.#tagService
      .delete$(tag.id)
      .pipe(
        finalize(() => this.deletingId.set(null)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.messageService.showSuccessMessage(this.#transloco.translate("taxonomy.tag.deleted"));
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

  #fetchTags(): void {
    this.params$
      .asObservable()
      .pipe(
        tap(() => this.tagsLoading.set(true)),
        switchMap(({ filters, pagination }) =>
          this.#tagService.findTags$(filters, pagination).pipe(finalize(() => this.tagsLoading.set(false)))
        ),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => this.tagsPage.set(res),
        error: (error) => this.errorHandler.handleError(error),
      });
  }
}
