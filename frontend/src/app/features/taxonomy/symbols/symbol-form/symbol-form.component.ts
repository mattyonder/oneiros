import { NgClass } from "@angular/common";
import { Component, DestroyRef, inject, input, OnInit, output, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { BaseComponent } from "../../../../shared/base.component";
import { FormGroupOf } from "../../../../shared/types/form-group-of.type";
import { CustomValidators } from "../../../../shared/utils/custom-validators.util";
import { ISymbolCategoryDto } from "../../symbol-categories/models/symbol-category-dto";
import { ISymbolDto } from "../models/symbol-dto";
import { ISymbolForm } from "../models/symbol-form";
import { SymbolService } from "../symbol.service";

@Component({
  selector: "oneiros-symbol-form",
  standalone: true,
  imports: [NgClass, ReactiveFormsModule, TranslocoPipe],
  template: `
    <form class="grid gap-4" [formGroup]="symbolFg" (ngSubmit)="onSubmit()">
      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="symbol-name">
          {{ "taxonomy.symbol.name" | transloco }}
        </label>
        <input
          id="symbol-name"
          type="text"
          formControlName="name"
          class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [ngClass]="{
            'border-rose-500': !!errorHandler.showErrorMessageForKey(symbolFg, 'name'),
            'border-slate-700': !errorHandler.showErrorMessageForKey(symbolFg, 'name'),
          }"
          [placeholder]="'taxonomy.symbol.namePlaceholder' | transloco" />
        @if (errorHandler.showErrorMessageForKey(symbolFg, "name"); as nameError) {
          <span class="text-xs text-rose-400" role="alert">{{ nameError }}</span>
        }
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="symbol-category">
          {{ "taxonomy.symbol.category" | transloco }}
        </label>
        <select
          id="symbol-category"
          formControlName="categoryId"
          class="w-full rounded-lg border bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [ngClass]="{
            'border-rose-500': !!errorHandler.showErrorMessageForKey(symbolFg, 'categoryId'),
            'border-slate-700': !errorHandler.showErrorMessageForKey(symbolFg, 'categoryId'),
          }">
          <option [ngValue]="null">{{ "taxonomy.symbol.selectCategory" | transloco }}</option>
          @for (category of categories(); track category.id) {
            <option [ngValue]="category.id">{{ category.name }}</option>
          }
        </select>
        @if (categories().length === 0) {
          <span class="text-xs text-amber-400">{{ "taxonomy.symbol.noCategoriesHint" | transloco }}</span>
        }
        @if (errorHandler.showErrorMessageForKey(symbolFg, "categoryId"); as categoryError) {
          <span class="text-xs text-rose-400" role="alert">{{ categoryError }}</span>
        }
      </div>

      <div class="flex flex-col gap-1.5">
        <label class="text-sm font-medium text-slate-200" for="symbol-notes">
          {{ "taxonomy.symbol.personalNotes" | transloco }}
        </label>
        <textarea
          id="symbol-notes"
          rows="4"
          formControlName="personalNotes"
          class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          [placeholder]="'taxonomy.symbol.personalNotesPlaceholder' | transloco"></textarea>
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
export class SymbolFormComponent extends BaseComponent implements OnInit {
  loading = signal<boolean>(false);

  categories = input.required<ISymbolCategoryDto[]>();
  symbolToEdit = input<ISymbolDto | null>(null);
  emitCloseModal = output<void>();
  emitCloseModalAfterSuccess = output<boolean>();
  saved = output<ISymbolDto>();

  readonly #symbolService = inject(SymbolService);
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  symbolFg = this.fb.group<FormGroupOf<ISymbolForm>>({
    categoryId: this.fb.control(null, Validators.required),
    name: this.fb.control(null, [CustomValidators.notBlank, Validators.maxLength(100)]),
    personalNotes: this.fb.control(null),
  });

  ngOnInit(): void {
    this.#setupInitialValue();
  }

  onCancel(): void {
    this.emitCloseModal.emit();
  }

  onSubmit(): void {
    if (this.symbolFg.invalid) return this.symbolFg.markAllAsTouched();
    if (this.loading()) return;

    this.loading.set(true);

    const raw = this.symbolFg.getRawValue() as ISymbolForm;
    const payload: ISymbolForm = {
      categoryId: raw.categoryId,
      name: raw.name.trim(),
      personalNotes: raw.personalNotes?.trim() ? raw.personalNotes.trim() : null,
    };

    const editing = this.symbolToEdit();
    const request$ = editing ? this.#symbolService.update$(editing.id, payload) : this.#symbolService.create$(payload);

    request$
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (res) => {
          const messageKey = editing ? "taxonomy.symbol.updated" : "taxonomy.symbol.created";
          this.messageService.showSuccessMessage(this.#transloco.translate(messageKey));
          this.saved.emit(res);
          this.emitCloseModalAfterSuccess.emit(true);
        },
        error: (error) => this.errorHandler.handleError(error),
      });
  }

  #setupInitialValue(): void {
    const editing = this.symbolToEdit();
    if (!editing) return;

    this.symbolFg.patchValue({
      categoryId: editing.categoryId,
      name: editing.name,
      personalNotes: editing.personalNotes,
    });
  }
}
