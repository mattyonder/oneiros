import { A11yModule } from "@angular/cdk/a11y";
import { BreakpointObserver } from "@angular/cdk/layout";
import { Overlay, OverlayRef } from "@angular/cdk/overlay";
import { TemplatePortal } from "@angular/cdk/portal";
import { NgClass } from "@angular/common";
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
  ViewContainerRef,
} from "@angular/core";
import { TranslocoPipe } from "@jsverse/transloco";
import { Subscription } from "rxjs";
import { ISymbolItem } from "../models/domain-ui.types";
import {
  extractPhraseSpan,
  extractShortSelection,
  INarrativeParagraph,
  INarrativeToken,
  normalizeTerm,
  tokenizeNarrative,
} from "../utils/narrative-tokenizer.util";
import { createResponsiveOverlay } from "../utils/responsive-overlay.util";

@Component({
  selector: "oneiros-inline-word-promoter",
  standalone: true,
  imports: [A11yModule, NgClass, TranslocoPipe],
  template: `
    <article #articleEl class="oneiros-prose flex flex-col gap-4 text-primary" (mouseup)="onTextSelection($event)">
      @for (paragraph of paragraphs(); track paragraph.index) {
        @if (paragraph.tokens.length === 0) {
          <div class="h-2" aria-hidden="true"></div>
        } @else {
          <p class="m-0 break-words">
            @for (token of paragraph.tokens; track token.id) {
              @if (token.isWord) {
                <button
                  type="button"
                  class="inline cursor-pointer rounded-sm px-0.5 text-left align-baseline transition-colors hover:bg-accent-primary/15 disabled:cursor-default disabled:hover:bg-transparent"
                  [disabled]="disabled()"
                  [attr.data-linked-symbol]="token.linkedSymbol?.id ?? null"
                  [ngClass]="{
                    'bg-accent-warm/15 underline decoration-accent-warm decoration-2 underline-offset-4':
                      !!token.linkedSymbol,
                    'bg-accent-primary/20': isWordHighlighted(token.wordIndex),
                  }"
                  [textContent]="token.text"
                  (click)="onWordClick(token, $event)"></button>
              } @else {
                <span [textContent]="token.text"></span>
              }
            }
          </p>
        }
      }
    </article>

    <ng-template #panelTpl>
      <div
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        role="dialog"
        aria-modal="true"
        class="flex w-full flex-col gap-3 border border-border-subtle bg-elevated p-4 text-primary shadow-xl font-sans"
        [ngClass]="{
          'rounded-t-organic-lg safe-bottom max-h-[75vh]': isMobileOverlay(),
          'rounded-organic-md w-84 max-h-96': !isMobileOverlay(),
        }">
        <div class="flex items-start justify-between gap-2 border-b border-border-subtle pb-2.5">
          <div class="flex flex-col gap-0.5 min-w-0">
            <span class="text-xs font-medium text-secondary">
              {{ "domain.promoter.selectedTerm" | transloco }}
            </span>
            <span class="oneiros-prose-title truncate text-base font-semibold text-primary">
              {{ selectedTerm() }}
            </span>
          </div>

          <button
            type="button"
            class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-organic-sm text-secondary hover:text-primary"
            [attr.aria-label]="'ui.close' | transloco"
            (click)="closeOverlay()">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" stroke-linecap="round" />
            </svg>
          </button>
        </div>

        @if (anchorWordIndex() !== null) {
          <div class="flex flex-wrap items-center gap-2">
            @if (canExpandSelection()) {
              <button
                type="button"
                class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-surface px-3 text-xs font-medium text-primary transition-colors hover:bg-canvas/40"
                (click)="expandSelection()">
                + {{ "domain.promoter.expandSelection" | transloco }}
              </button>
            }
            @if (spanLength() > 1) {
              <button
                type="button"
                class="inline-flex min-h-11 items-center rounded-organic-sm border border-border-subtle bg-surface px-3 text-xs font-medium text-secondary transition-colors hover:text-primary"
                (click)="shrinkSelection()">
                − {{ "domain.promoter.shrinkSelection" | transloco }}
              </button>
            }
          </div>
        }

        <div class="flex flex-col gap-1.5 overflow-y-auto">
          <span class="text-xs font-semibold uppercase tracking-wide text-secondary">
            {{ "domain.promoter.matchingSymbols" | transloco }}
          </span>

          @for (symbol of matchingSymbols(); track symbol.id) {
            @let alreadyLinked = isSymbolAlreadyLinked(symbol.id);
            <button
              type="button"
              class="flex min-h-11 w-full items-center justify-between gap-2 rounded-organic-sm border border-border-subtle bg-surface px-3 py-2 text-left text-sm transition-colors hover:bg-canvas/40 disabled:cursor-default disabled:opacity-65"
              [disabled]="alreadyLinked"
              (click)="onLinkSymbol(symbol)">
              <span class="flex flex-col min-w-0">
                <span class="truncate font-medium text-primary">{{ symbol.name }}</span>
                @if (symbol.categoryName) {
                  <span class="truncate text-xs text-secondary">{{ symbol.categoryName }}</span>
                }
              </span>

              @if (alreadyLinked) {
                <span class="shrink-0 rounded-organic-pill bg-elevated px-2 py-0.5 text-[11px] text-secondary">
                  {{ "domain.promoter.alreadyLinked" | transloco }}
                </span>
              } @else {
                <span class="shrink-0 text-xs font-medium text-accent-primary">
                  {{ "domain.promoter.linkSymbol" | transloco: { name: symbol.name } }}
                </span>
              }
            </button>
          } @empty {
            <p class="py-1 text-xs text-secondary">{{ "domain.promoter.noMatches" | transloco }}</p>
          }
        </div>

        @if (canCreateNewSymbol()) {
          <button
            type="button"
            class="flex min-h-11 w-full items-center justify-center gap-2 rounded-organic-sm bg-accent-primary px-3.5 text-sm font-medium text-canvas transition-colors"
            (click)="onCreateSymbol()">
            <span>{{ "domain.promoter.createNew" | transloco: { term: selectedTerm() } }}</span>
          </button>
        }
      </div>
    </ng-template>
  `,
  host: {
    class: "block w-full",
  },
})
export class InlineWordPromoterComponent {
  rawNarrative = input.required<string>();
  linkedSymbols = input<readonly ISymbolItem[]>([]);
  availableSymbols = input<readonly ISymbolItem[]>([]);
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  linkSymbol = output<ISymbolItem>();
  createSymbol = output<string>();

  readonly #overlay = inject(Overlay);
  readonly #breakpointObserver = inject(BreakpointObserver);
  readonly #viewContainerRef = inject(ViewContainerRef);
  readonly #document = inject(DOCUMENT);
  readonly #destroyRef = inject(DestroyRef);

  articleEl = viewChild<ElementRef<HTMLElement>>("articleEl");
  panelTpl = viewChild<TemplateRef<unknown>>("panelTpl");

  paragraphs = computed<INarrativeParagraph[]>(() => tokenizeNarrative(this.rawNarrative(), this.linkedSymbols()));
  totalWords = computed<number>(() =>
    this.paragraphs().reduce((acc, p) => acc + p.tokens.filter((token) => token.isWord).length, 0)
  );

  isOpen = signal<boolean>(false);
  isMobileOverlay = signal<boolean>(false);
  anchorWordIndex = signal<number | null>(null);
  spanLength = signal<number>(1);
  customSelectedTerm = signal<string | null>(null);

  selectedTerm = computed<string>(() => {
    const custom = this.customSelectedTerm();
    if (custom) return custom;

    const start = this.anchorWordIndex();
    if (start === null) return "";

    return extractPhraseSpan(this.paragraphs(), start, this.spanLength());
  });

  canExpandSelection = computed<boolean>(() => {
    const start = this.anchorWordIndex();
    if (start === null) return false;

    return this.spanLength() < 3 && start + this.spanLength() < this.totalWords();
  });

  matchingSymbols = computed<ISymbolItem[]>(() => {
    const query = normalizeTerm(this.selectedTerm());
    if (!query) return [];

    return this.availableSymbols().filter((symbol) => {
      const normalizedName = normalizeTerm(symbol.name);
      return normalizedName.includes(query) || query.includes(normalizedName);
    });
  });

  canCreateNewSymbol = computed<boolean>(() => {
    const query = normalizeTerm(this.selectedTerm());
    if (!query) return false;

    return !this.availableSymbols().some((symbol) => normalizeTerm(symbol.name) === query);
  });

  #overlayRef: OverlayRef | null = null;
  #backdropSub?: Subscription;
  #keydownSub?: Subscription;
  #lastTriggerEl: HTMLElement | null = null;

  constructor() {
    this.#destroyRef.onDestroy(() => this.closeOverlay(false));
  }

  isWordHighlighted(wordIndex: number | null): boolean {
    const start = this.anchorWordIndex();
    if (start === null || wordIndex === null || !this.isOpen()) return false;

    return wordIndex >= start && wordIndex < start + this.spanLength();
  }

  isSymbolAlreadyLinked(symbolId: string): boolean {
    return this.linkedSymbols().some((symbol) => symbol.id === symbolId);
  }

  onWordClick(token: INarrativeToken, event: MouseEvent): void {
    if (this.disabled() || token.wordIndex === null) return;

    const selectionText = this.#document.defaultView?.getSelection()?.toString() ?? "";
    const shortSelection = extractShortSelection(selectionText);
    if (shortSelection && shortSelection.includes(" ")) {
      this.#openForCustomSelection(shortSelection, event.currentTarget as HTMLElement);
      return;
    }

    this.customSelectedTerm.set(null);
    this.anchorWordIndex.set(token.wordIndex);
    this.spanLength.set(1);
    this.#openOverlay(event.currentTarget as HTMLElement);
  }

  onTextSelection(event: MouseEvent): void {
    if (this.disabled()) return;

    const selectionText = this.#document.defaultView?.getSelection()?.toString() ?? "";
    const shortSelection = extractShortSelection(selectionText);
    if (!shortSelection || !shortSelection.includes(" ")) return;

    const anchorEl = (event.target as HTMLElement | null) ?? this.articleEl()?.nativeElement ?? null;
    if (!anchorEl) return;

    this.#openForCustomSelection(shortSelection, anchorEl);
  }

  expandSelection(): void {
    if (!this.canExpandSelection()) return;

    this.spanLength.update((length) => Math.min(3, length + 1));
  }

  shrinkSelection(): void {
    if (this.spanLength() <= 1) return;

    this.spanLength.update((length) => Math.max(1, length - 1));
  }

  onLinkSymbol(symbol: ISymbolItem): void {
    if (this.isSymbolAlreadyLinked(symbol.id)) return;

    this.linkSymbol.emit(symbol);
    this.closeOverlay();
  }

  onCreateSymbol(): void {
    const term = this.selectedTerm().trim();
    if (!term) return;

    this.createSymbol.emit(term);
    this.closeOverlay();
  }

  closeOverlay(restoreFocus = true): void {
    this.#backdropSub?.unsubscribe();
    this.#backdropSub = undefined;
    this.#keydownSub?.unsubscribe();
    this.#keydownSub = undefined;

    if (this.#overlayRef) {
      this.#overlayRef.dispose();
      this.#overlayRef = null;
    }

    if (this.isOpen()) {
      this.isOpen.set(false);
      this.anchorWordIndex.set(null);
      this.customSelectedTerm.set(null);
      this.spanLength.set(1);
      if (restoreFocus && this.#lastTriggerEl) {
        this.#lastTriggerEl.focus();
      }
      this.#lastTriggerEl = null;
    }
  }

  #openForCustomSelection(term: string, anchorEl: HTMLElement): void {
    this.anchorWordIndex.set(null);
    this.spanLength.set(1);
    this.customSelectedTerm.set(term);
    this.#openOverlay(anchorEl);
  }

  #openOverlay(anchorEl: HTMLElement): void {
    this.closeOverlay(false);

    const tpl = this.panelTpl();
    if (!tpl) return;

    this.#lastTriggerEl = anchorEl;

    const { overlayRef, isMobile } = createResponsiveOverlay(
      this.#overlay,
      this.#breakpointObserver,
      new ElementRef(anchorEl),
      { desktopMinWidth: 320 }
    );

    this.#overlayRef = overlayRef;
    this.isMobileOverlay.set(isMobile);

    overlayRef.attach(new TemplatePortal(tpl, this.#viewContainerRef));
    this.isOpen.set(true);

    this.#backdropSub = overlayRef.backdropClick().subscribe(() => this.closeOverlay());
    this.#keydownSub = overlayRef.keydownEvents().subscribe((event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        this.closeOverlay();
      }
    });
  }
}
