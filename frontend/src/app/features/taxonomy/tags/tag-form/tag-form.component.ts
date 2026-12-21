import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import { InputTextComponent } from "../../../../shared/ui";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { ITagDto } from "../models/tag-dto";
import { ITagForm } from "../models/tag-form";
import { TagService } from "../tag.service";

@Component({
  selector: "oneiros-tag-form",
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe, InputTextComponent],
  template: `
    <form class="grid gap-4" [formGroup]="tagFg" (ngSubmit)="onSubmit()">
      <oneiros-input-text
        inputId="tag-name"
        formControlName="name"
        [maxLength]="80"
        [label]="'taxonomy.tag.name' | transloco"
        [placeholder]="'taxonomy.tag.namePlaceholder' | transloco"
        [error]="errorHandler.showErrorMessageForKey(tagFg, 'name')"
        [required]="true" />

      <div class="mt-2 flex items-center justify-end gap-2.5">
        <button
          type="button"
          class="min-h-11 rounded-organic-sm border border-border-subtle bg-elevated px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-accent-primary/50"
          (click)="onCancel()">
          {{ "common.cancel" | transloco }}
        </button>
        <button
          type="submit"
          class="min-h-11 rounded-organic-sm bg-accent-primary px-5 py-2 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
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
  initialName = input<string | null>(null);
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
    if (editing) {
      this.tagFg.patchValue({
        name: editing.name,
      });
      return;
    }

    const suggestedName = this.initialName()?.trim();
    if (suggestedName) {
      this.tagFg.patchValue({
        name: suggestedName,
      });
    }
  }
}
