import { NgClass } from "@angular/common";
import { Component, signal } from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";
import { EmotionListComponent } from "./emotions/emotion-list.component";
import { SymbolCategoryListComponent } from "./symbol-categories/symbol-category-list.component";
import { SymbolListComponent } from "./symbols/symbol-list.component";
import { TagListComponent } from "./tags/tag-list.component";

export type TaxonomyTab = "categories" | "symbols" | "emotions" | "tags";

interface ITaxonomyTabItem {
  id: TaxonomyTab;
  labelKey: string;
}

@Component({
  selector: "oneiros-taxonomy",
  standalone: true,
  imports: [
    NgClass,
    TranslocoPipe,
    SymbolCategoryListComponent,
    SymbolListComponent,
    EmotionListComponent,
    TagListComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header class="flex flex-col gap-1.5">
        <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
          {{ "taxonomy.title" | transloco }}
        </h1>
        <p class="text-sm text-secondary">
          {{ "taxonomy.subtitle" | transloco }}
        </p>
      </header>

      <div
        class="flex flex-wrap items-center gap-2 border-b border-border-subtle/80 pb-3"
        role="tablist"
        [attr.aria-label]="'taxonomy.title' | transloco">
        @for (tab of tabs; track tab.id) {
          <button
            type="button"
            role="tab"
            class="min-h-11 rounded-organic-sm px-4 py-2 text-sm font-medium transition-colors"
            [ngClass]="{
              'bg-accent-primary text-canvas font-semibold': activeTab() === tab.id,
              'bg-surface border border-border-subtle text-secondary hover:bg-elevated hover:text-primary':
                activeTab() !== tab.id,
            }"
            [attr.aria-selected]="activeTab() === tab.id"
            (click)="onSelectTab(tab.id)">
            {{ tab.labelKey | transloco }}
          </button>
        }
      </div>

      <div class="pt-1">
        @switch (activeTab()) {
          @case ("categories") {
            <oneiros-symbol-category-list />
          }
          @case ("symbols") {
            <oneiros-symbol-list />
          }
          @case ("emotions") {
            <oneiros-emotion-list />
          }
          @case ("tags") {
            <oneiros-tag-list />
          }
        }
      </div>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class TaxonomyComponent {
  readonly tabs: readonly ITaxonomyTabItem[] = [
    { id: "categories", labelKey: "taxonomy.symbolCategories" },
    { id: "symbols", labelKey: "taxonomy.symbols" },
    { id: "emotions", labelKey: "taxonomy.emotions" },
    { id: "tags", labelKey: "taxonomy.tags" },
  ];

  activeTab = signal<TaxonomyTab>("categories");

  onSelectTab(tab: TaxonomyTab): void {
    this.activeTab.set(tab);
  }
}
