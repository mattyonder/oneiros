import { NgClass } from "@angular/common";
import { Component, computed, DestroyRef, inject, OnDestroy, OnInit, signal } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { finalize } from "rxjs";
import { LIMINAR_DRAFT_STORAGE_KEY } from "../../../core/config/api.config";
import { HAPTICS_ADAPTER, WebHapticsAdapter } from "../../../core/haptics/haptics.adapter";
import { IRecallLogDto } from "../../../core/recall-logs/models/recall-log-dto";
import { RecallLogService } from "../../../core/recall-logs/recall-log.service";
import { PreferenceStorageService } from "../../../core/storage/preference-storage.service";
import { ThemeService } from "../../../core/theme/theme.service";
import { BaseComponent } from "../../../shared/base.component";
import {
  ISegmentedOption,
  OneirosIllustrationComponent,
  SegmentedControlComponent,
  TextareaEditorialComponent,
  VoiceCaptureControlComponent,
  VoiceCaptureStatus,
} from "../../../shared/ui";
import { appendTranscriptSegment, formatLocalIsoDate } from "../../../shared/utils/local-date.util";
import { EntryService } from "../../entries/entry.service";
import { EntryStatus, EntryType, IEntryDto } from "../../entries/models/entry-dto";
import { IQuickEntryForm } from "../../entries/models/entry-form";

interface ILiminarLocalDraft {
  rawNarrative: string;
  entryType: EntryType;
  savedAt: string;
}

type LocalDraftState = "idle" | "restored" | "saved";
type RecallNotice = "recorded" | "already-recorded" | "undone" | "error" | "undo-error" | null;

@Component({
  selector: "oneiros-liminar-capture",
  standalone: true,
  imports: [
    NgClass,
    ReactiveFormsModule,
    RouterLink,
    TranslocoPipe,
    OneirosIllustrationComponent,
    SegmentedControlComponent,
    TextareaEditorialComponent,
    VoiceCaptureControlComponent,
  ],
  template: `
    <section class="mx-auto flex w-full max-w-2xl flex-col gap-6 pb-4" data-testid="liminar-capture-screen">
      <header class="flex items-start justify-between gap-4">
        <div class="flex items-start gap-3.5 min-w-0">
          <div
            class="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-organic-md border border-accent-primary/35 bg-surface text-accent-primary">
            <oneiros-illustration name="crescent-moon" size="sm" />
          </div>

          <div class="flex min-w-0 flex-col gap-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center rounded-organic-pill border border-accent-primary/40 bg-accent-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-accent-primary">
                {{ "liminar.badge" | transloco }}
              </span>
              <time
                class="text-xs font-medium text-secondary"
                data-testid="liminar-today-date"
                [attr.datetime]="todayIsoDate()">
                {{ formattedTodayDate() }}
              </time>
            </div>

            <h1 class="oneiros-prose-title text-2xl font-semibold text-primary">
              {{ "liminar.title" | transloco }}
            </h1>
            <p class="text-sm text-secondary">
              {{ "liminar.subtitle" | transloco }}
            </p>
          </div>
        </div>

        <a
          data-testid="liminar-exit-link"
          class="inline-flex min-h-11 shrink-0 items-center rounded-organic-sm border border-border-subtle px-3.5 py-2 text-xs font-medium text-secondary transition-colors hover:bg-surface hover:text-primary"
          routerLink="/entries">
          {{ "liminar.exitToTimeline" | transloco }}
        </a>
      </header>

      @if (savedEntry(); as created) {
        <article
          data-testid="liminar-post-capture"
          class="flex flex-col items-center gap-5 rounded-organic-lg border border-border-subtle bg-surface px-6 py-8 text-center">
          <oneiros-illustration name="constellation" size="lg" />

          <div class="flex max-w-md flex-col gap-2">
            <h2 class="oneiros-prose-title text-xl font-semibold text-primary">
              {{ (savedStatus() === "DRAFT" ? "liminar.draftSavedTitle" : "liminar.publishedTitle") | transloco }}
            </h2>
            <p class="text-sm leading-relaxed text-secondary">
              {{ "liminar.postCaptureDescription" | transloco }}
            </p>
          </div>

          <div class="flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <button
              type="button"
              data-testid="liminar-new-capture"
              class="min-h-11 flex-1 rounded-organic-md border border-border-subtle bg-elevated px-4 py-3 text-sm font-medium text-primary transition-colors hover:border-accent-primary/60"
              (click)="onStartNewCapture()">
              {{ "liminar.backToRest" | transloco }}
            </button>

            <a
              data-testid="liminar-continue-reflective"
              class="inline-flex min-h-11 flex-1 items-center justify-center rounded-organic-md bg-accent-primary px-4 py-3 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
              [routerLink]="['/entries', created.id]">
              {{ "liminar.continueReflective" | transloco }}
            </a>
          </div>
        </article>
      } @else {
        <div class="flex flex-col gap-5">
          <oneiros-voice-capture-control
            [disabled]="saving()"
            (transcriptCommitted)="onTranscriptCommitted($event)"
            (statusChange)="onVoiceStatusChange($event)" />

          <form
            class="flex flex-col gap-4 rounded-organic-lg border border-border-subtle bg-surface p-5"
            [formGroup]="liminarFg"
            (ngSubmit)="onSave('DRAFT')">
            <oneiros-textarea-editorial
              formControlName="rawNarrative"
              [label]="'liminar.narrativeLabel' | transloco"
              [placeholder]="'liminar.narrativePlaceholder' | transloco"
              [minRows]="5"
              [autoResize]="true"
              [error]="narrativeError()" />

            <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-secondary">
              <div class="min-h-5">
                @if (localDraftState() === "restored") {
                  <span data-testid="liminar-draft-indicator" class="text-accent-primary" role="status">
                    {{ "liminar.localDraftRestored" | transloco }}
                  </span>
                } @else if (localDraftState() === "saved") {
                  <span data-testid="liminar-draft-indicator" role="status">
                    {{ "liminar.localDraftSaved" | transloco }}
                  </span>
                }
              </div>

              @if (hasNarrativeText()) {
                <button
                  type="button"
                  data-testid="liminar-clear-draft"
                  class="inline-flex min-h-11 items-center rounded-organic-sm px-2.5 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
                  [disabled]="saving()"
                  (click)="onClearDraft()">
                  {{ "liminar.clearLocalDraft" | transloco }}
                </button>
              }
            </div>

            <div class="flex flex-col gap-2 border-t border-border-subtle/60 pt-4">
              <div class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <span class="text-xs font-medium text-secondary">
                  {{ "liminar.entryTypeLabel" | transloco }}
                </span>
                <div class="w-full sm:w-56">
                  <oneiros-segmented-control formControlName="entryType" [options]="entryTypeOptions()" />
                </div>
              </div>
            </div>

            <div class="flex flex-col gap-3 pt-1 sm:flex-row">
              <button
                type="submit"
                data-testid="liminar-save-draft"
                class="min-h-12 flex-1 rounded-organic-md bg-accent-primary px-5 py-3 text-sm font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="saving()">
                {{ (saving() && activeSaveStatus() === "DRAFT" ? "liminar.saving" : "liminar.saveDraft") | transloco }}
              </button>

              <button
                type="button"
                data-testid="liminar-publish"
                class="min-h-12 flex-1 rounded-organic-md border border-accent-primary/50 bg-elevated px-5 py-3 text-sm font-medium text-primary transition-colors hover:border-accent-primary disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="saving()"
                (click)="onSave('PUBLISHED')">
                {{
                  (saving() && activeSaveStatus() === "PUBLISHED" ? "liminar.saving" : "liminar.publish") | transloco
                }}
              </button>
            </div>
          </form>
        </div>
      }

      <aside
        data-testid="liminar-recall-card"
        class="flex flex-col gap-3 rounded-organic-lg border border-border-subtle/80 bg-surface/80 p-5">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-col gap-1 min-w-0">
            <h2 class="text-sm font-medium text-primary">
              {{ "liminar.recallSectionTitle" | transloco }}
            </h2>
            <p class="text-xs leading-relaxed text-secondary">
              {{ "liminar.recallHint" | transloco }}
            </p>
          </div>

          @if (isTodayRecallMarked()) {
            @if (todayRecallLog(); as recallLog) {
              <button
                type="button"
                data-testid="liminar-undo-recall-button"
                class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-md border border-border-subtle bg-elevated px-4 py-2 text-xs font-medium text-primary transition-colors hover:border-accent-warm disabled:cursor-not-allowed disabled:opacity-50"
                [disabled]="recallLoading()"
                (click)="onUndoRecallLog(recallLog.id)">
                {{ "liminar.recallUndo" | transloco }}
              </button>
            }
          } @else {
            <button
              type="button"
              data-testid="liminar-no-recall-button"
              class="inline-flex min-h-11 shrink-0 items-center justify-center rounded-organic-md border border-accent-warm/45 bg-elevated px-4 py-2.5 text-sm font-medium text-accent-warm transition-colors hover:bg-accent-warm/15 disabled:cursor-not-allowed disabled:opacity-50"
              [disabled]="recallLoading()"
              (click)="onMarkNoRecallToday()">
              {{ "liminar.recallButton" | transloco }}
            </button>
          }
        </div>

        @if (recallNoticeMessage(); as notice) {
          <p
            data-testid="liminar-recall-notice"
            class="rounded-organic-sm border px-3.5 py-2.5 text-xs"
            role="status"
            [ngClass]="{
              'border-status-success/45 bg-status-success-bg text-status-success':
                recallNotice() === 'recorded' || recallNotice() === 'already-recorded' || recallNotice() === 'undone',
              'border-status-error/45 bg-status-error-bg text-status-error':
                recallNotice() === 'error' || recallNotice() === 'undo-error',
            }">
            {{ notice }}
          </p>
        }
      </aside>
    </section>
  `,
  host: {
    class: "block w-full",
  },
})
export class LiminarCaptureComponent extends BaseComponent implements OnInit, OnDestroy {
  todayIsoDate = signal<string>(formatLocalIsoDate());
  saving = signal<boolean>(false);
  activeSaveStatus = signal<EntryStatus | null>(null);
  savedEntry = signal<IEntryDto | null>(null);
  savedStatus = signal<EntryStatus>("DRAFT");
  showNarrativeError = signal<boolean>(false);
  localDraftState = signal<LocalDraftState>("idle");
  narrativeText = signal<string>("");

  todayRecallLog = signal<IRecallLogDto | null>(null);
  recallAlreadyLogged = signal<boolean>(false);
  recallLoading = signal<boolean>(false);
  recallNotice = signal<RecallNotice>(null);

  readonly #entryService = inject(EntryService);
  readonly #recallLogService = inject(RecallLogService);
  readonly #themeService = inject(ThemeService);
  readonly #storage = inject(PreferenceStorageService);
  readonly #transloco = inject(TranslocoService);
  readonly #injectedHaptics = inject(HAPTICS_ADAPTER, { optional: true });
  readonly #defaultHaptics = inject(WebHapticsAdapter);
  readonly #haptics = this.#injectedHaptics ?? this.#defaultHaptics;
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  liminarFg = this.fb.group({
    rawNarrative: this.fb.control<string>(""),
    entryType: this.fb.control<EntryType>("DREAM", { nonNullable: true }),
  });

  hasNarrativeText = computed<boolean>(() => this.narrativeText().trim().length > 0);
  isTodayRecallMarked = computed<boolean>(() => this.todayRecallLog() !== null || this.recallAlreadyLogged());

  narrativeError = computed<string | null>(() => {
    if (!this.showNarrativeError() || this.hasNarrativeText()) return null;

    return this.#transloco.translate("liminar.narrativeRequired");
  });

  entryTypeOptions = computed<ISegmentedOption<EntryType>[]>(() => {
    this.#activeLang();

    return [
      { value: "DREAM", label: this.#transloco.translate("entry.dream") },
      { value: "REFLECTION", label: this.#transloco.translate("entry.reflection") },
    ];
  });

  formattedTodayDate = computed<string>(() => {
    const lang = this.#activeLang() || "pt-BR";
    const [year, month, day] = this.todayIsoDate().split("-").map(Number);
    const localDate = new Date(year, month - 1, day);

    try {
      return new Intl.DateTimeFormat(lang, {
        weekday: "short",
        day: "2-digit",
        month: "short",
      }).format(localDate);
    } catch {
      return this.todayIsoDate();
    }
  });

  recallNoticeMessage = computed<string | null>(() => {
    this.#activeLang();

    switch (this.recallNotice()) {
      case "recorded":
        return this.#transloco.translate("liminar.recallRecorded");
      case "already-recorded":
        return this.#transloco.translate("liminar.recallAlreadyRecorded");
      case "undone":
        return this.#transloco.translate("liminar.recallUndone");
      case "error":
        return this.#transloco.translate("liminar.recallError");
      case "undo-error":
        return this.#transloco.translate("liminar.recallUndoError");
      default:
        return null;
    }
  });

  ngOnInit(): void {
    this.#themeService.setTemporaryTheme("liminar");
    this.#setupRestoreLocalDraft();
    this.#setupLocalDraftAutosave();
    this.#setupLoadTodayRecallLog();
  }

  ngOnDestroy(): void {
    this.#themeService.clearTemporaryTheme();
  }

  onTranscriptCommitted(transcript: string): void {
    const current = this.liminarFg.controls.rawNarrative.value ?? "";
    const merged = appendTranscriptSegment(current, transcript);
    if (merged === current) return;

    this.liminarFg.controls.rawNarrative.setValue(merged);
    this.showNarrativeError.set(false);
    this.#haptics.impact("light");
  }

  onVoiceStatusChange(status: VoiceCaptureStatus): void {
    if (status === "listening" || status === "idle") {
      this.#haptics.impact("light");
    }
  }

  onSave(status: EntryStatus): void {
    if (this.saving()) return;

    const rawNarrative = (this.liminarFg.controls.rawNarrative.value ?? "").trim();
    if (!rawNarrative) {
      this.showNarrativeError.set(true);
      this.#haptics.impact("warning");
      return;
    }

    this.showNarrativeError.set(false);
    this.saving.set(true);
    this.activeSaveStatus.set(status);
    this.liminarFg.disable({ emitEvent: false });

    const payload: IQuickEntryForm = {
      title: null,
      entryType: this.liminarFg.controls.entryType.value,
      entryStatus: status,
      occurredAt: this.todayIsoDate(),
      rawNarrative,
    };

    this.#entryService
      .create$(payload)
      .pipe(
        finalize(() => {
          this.saving.set(false);
          this.activeSaveStatus.set(null);
          this.liminarFg.enable({ emitEvent: false });
        }),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (entry) => {
          this.#clearLocalDraftStorage();
          this.liminarFg.reset({ rawNarrative: "", entryType: "DREAM" }, { emitEvent: false });
          this.narrativeText.set("");
          this.localDraftState.set("idle");
          this.savedStatus.set(status);
          this.savedEntry.set(entry);
          this.#haptics.impact("success");
        },
        error: (error) => {
          this.#haptics.impact("warning");
          this.errorHandler.handleError(error);
        },
      });
  }

  onStartNewCapture(): void {
    this.savedEntry.set(null);
    this.showNarrativeError.set(false);
    this.liminarFg.reset({ rawNarrative: "", entryType: "DREAM" }, { emitEvent: false });
    this.narrativeText.set("");
    this.localDraftState.set("idle");
  }

  onClearDraft(): void {
    this.liminarFg.controls.rawNarrative.setValue("");
    this.narrativeText.set("");
    this.showNarrativeError.set(false);
    this.localDraftState.set("idle");
    this.#clearLocalDraftStorage();
  }

  onMarkNoRecallToday(): void {
    if (this.recallLoading() || this.isTodayRecallMarked()) return;

    this.recallLoading.set(true);
    this.recallNotice.set(null);

    this.#recallLogService
      .recordDay$(this.todayIsoDate())
      .pipe(
        finalize(() => this.recallLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: (result) => {
          this.todayRecallLog.set(result.log);
          this.recallAlreadyLogged.set(true);
          this.recallNotice.set(result.alreadyExists ? "already-recorded" : "recorded");
          this.#haptics.impact(result.alreadyExists ? "light" : "success");
        },
        error: () => {
          this.recallNotice.set("error");
          this.#haptics.impact("warning");
        },
      });
  }

  onUndoRecallLog(id: string): void {
    if (this.recallLoading()) return;

    this.recallLoading.set(true);
    this.recallNotice.set(null);

    this.#recallLogService
      .delete$(id)
      .pipe(
        finalize(() => this.recallLoading.set(false)),
        takeUntilDestroyed(this.#destroyRef)
      )
      .subscribe({
        next: () => {
          this.todayRecallLog.set(null);
          this.recallAlreadyLogged.set(false);
          this.recallNotice.set("undone");
          this.#haptics.impact("light");
        },
        error: () => {
          this.recallNotice.set("undo-error");
          this.#haptics.impact("warning");
        },
      });
  }

  #setupRestoreLocalDraft(): void {
    const rawStored = this.#storage.get(LIMINAR_DRAFT_STORAGE_KEY);
    if (!rawStored) return;

    try {
      const parsed = JSON.parse(rawStored) as Partial<ILiminarLocalDraft>;
      const restoredNarrative = typeof parsed.rawNarrative === "string" ? parsed.rawNarrative : "";
      const restoredType: EntryType = parsed.entryType === "REFLECTION" ? "REFLECTION" : "DREAM";

      if (!restoredNarrative.trim()) {
        this.#clearLocalDraftStorage();
        return;
      }

      this.liminarFg.patchValue(
        {
          rawNarrative: restoredNarrative,
          entryType: restoredType,
        },
        { emitEvent: false }
      );
      this.narrativeText.set(restoredNarrative);
      this.localDraftState.set("restored");
    } catch {
      this.#clearLocalDraftStorage();
    }
  }

  #setupLocalDraftAutosave(): void {
    this.liminarFg.valueChanges.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((value) => {
      const rawNarrative = value.rawNarrative ?? "";
      const entryType: EntryType = value.entryType === "REFLECTION" ? "REFLECTION" : "DREAM";

      this.narrativeText.set(rawNarrative);

      if (!rawNarrative.trim()) {
        this.#clearLocalDraftStorage();
        this.localDraftState.set("idle");
        return;
      }

      this.showNarrativeError.set(false);

      const draft: ILiminarLocalDraft = {
        rawNarrative,
        entryType,
        savedAt: new Date().toISOString(),
      };
      this.#storage.set(LIMINAR_DRAFT_STORAGE_KEY, JSON.stringify(draft));
      this.localDraftState.set("saved");
    });
  }

  #setupLoadTodayRecallLog(): void {
    this.#recallLogService
      .findByDate$(this.todayIsoDate())
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: (log) => {
          if (!log) return;

          this.todayRecallLog.set(log);
          this.recallAlreadyLogged.set(true);
          this.recallNotice.set("already-recorded");
        },
        error: () => {},
      });
  }

  #clearLocalDraftStorage(): void {
    this.#storage.remove(LIMINAR_DRAFT_STORAGE_KEY);
  }
}
