import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { ITagDto } from "../models/tag-dto";
import { ITagForm } from "../models/tag-form";
import { TagService } from "../tag.service";

@Component({
  selector: "oneiros-tag-form",
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, TranslocoPipe],
  template: `
    <form class="grid gap-4" [formGroup]="tagFg" (ngSubmit)="onSubmit()">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="tag-name">
          {{ "taxonomy.tag.name" | transloco }}
        </label>
        <input
          id="tag-name"
          type="text"
          formControlName="name"
          class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [ngClass]="{
            'border-rose-500': !!errorHandler.showErrorMessageForKey(tagFg, 'name'),
            'border-slate-700': !errorHandler.showErrorMessageForKey(tagFg, 'name'),
          }"
          [placeholder]="'taxonomy.tag.namePlaceholder' | transloco" />
        @if (errorHandler.showErrorMessageForKey(tagFg, "name"); as nameError) {
          <span class="text-xs text-rose-400" role="alert">{{ nameError }}</span>
        }
      </div>

      <div class="mt-2 flex items-center justify-end gap-2.5">
        <button
          type="button"
          class="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          (click)="onCancel()">
          {{ "common.cancel" | transloco }}
        </button>
        <button
          type="submit"
          class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="loading()">
          @if (loading()) {
            {{ "common.loading" | transloco }}
          } @else {
            {{ "common.save" | transloco }}
          }
        </button>
      </div>
    </form>
  `,
  host: {
    class: "block",
  },
})
export class TagFormComponent extends BaseComponent implements OnInit {
  loading = signal<boolean>(false);

  tagToEdit = input<ITagDto | null>(null);
  emitCloseModal = output<void>();
  emitCloseModalAfterSuccess = output<boolean>();
  saved = output<ITagDto>();

  readonly #tagService = inject(TagService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  tagFg = this.fb.group<FormGroupOf<ITagForm>>({
    name: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(80)]),
  });

  ngOnInit(): void {
    this.#setupInitialValue();
  }

  onCancel(): void {
    this.emitCloseModal.emit();
  }

  onSubmit(): void {
    if (this.tagFg.invalid) return this.tagFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.tagFg.getRawValue() as ITagForm;
    const payload: ITagForm = {
      name: raw.name.trim(),
    };

    const editing = this.tagToEdit();
    const request$ = editing ? this.#tagService.update$(editing.id, payload) : this.#tagService.create$(payload);

    request$
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => {
          const messageKey = editing ? "taxonomy.tag.updated" : "taxonomy.tag.created";
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey));
          this.saved.emit(res);
          this.emitCloseModalAfterSuccess.emit(true);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupInitialValue(): void {
    const editing = this.tagToEdit();
    if (!editing) return;

    this.tagFg.patchValue({
      name: editing.name,
    });
  }
}
