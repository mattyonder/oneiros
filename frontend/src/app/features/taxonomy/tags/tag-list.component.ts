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
import { ITagDto } from "./models/tag-dto";
import { ITagFilter } from "./models/tag-filter";
import { TagFormComponent } from "./tag-form/tag-form.component";
import { TagService } from "./tag.service";

@Component({
  selector: "oneiros-tag-list",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    TranslocoPipe,
    ModalContentComponent,
    PaginationComponent,
    EmptyStateComponent,
    InputTextComponent,
    TagFormComponent,
  ],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="w-full sm:max-w-xs">
          <oneiros-input-text
            inputId="tag-search"
            type="search"
            leadingIcon="search"
            [clearable]="true"
            [formControl]="searchControl"
            [placeholder]="'taxonomy.tag.searchPlaceholder' | transloco" />
        </div>

        <button
          type="button"
          class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-sm bg-accent-primary px-4 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
          (click)="openModal()">
          {{ "taxonomy.tag.add" | transloco }}
        </button>
      </div>

      @if (tagsPage() && !tagsLoading()) {
        <div class="flex flex-col gap-2.5">
          @for (tag of tagsPage()?.content ?? []; track tag.id) {
            <article
              class="flex flex-col gap-3 rounded-organic-md border border-border-subtle bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0 flex-auto">
                <h3 class="break-words text-sm font-semibold text-primary">#{{ tag.name }}</h3>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated/60 px-3.5 py-2 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                  (click)="openModal(tag)">
                  {{ "common.edit" | transloco }}
                </button>
                <button
                  type="button"
                  class="min-h-11 rounded-organic-sm border border-status-error/45 bg-status-error-bg px-3.5 py-2 text-xs font-medium text-status-error transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="deletingId() === tag.id"
                  (click)="onDelete(tag)">
                  {{ "common.delete" | transloco }}
                </button>
              </div>
            </article>
          } @empty {
            <oneiros-empty-state
              illustration="hourglass"
              [title]="'taxonomy.tag.empty' | transloco"
              [description]="'emptyStates.taxonomy.description' | transloco"
              [actionLabel]="'taxonomy.tag.add' | transloco"
              (actionClick)="openModal()" />
          }
        </div>

        @if (tagsPage(); as page) {
          <oneiros-pagination [page]="page" (pageChange)="onChangePage($event)" />
        }
      } @else {
        <p class="py-8 text-center text-sm text-secondary">{{ "common.loading" | transloco }}</p>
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
