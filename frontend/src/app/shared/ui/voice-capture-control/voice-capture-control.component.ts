import { NgClass } from "@angular/common";
import { booleanAttribute, Component, computed, DestroyRef, inject, input, OnInit, output } from "@angular/core";
import { takeUntilDestroyed, toSignal } from "@angular/core/rxjs-interop";
import { TranslocoPipe, TranslocoService } from "@jsverse/transloco";
import { VOICE_RECOGNITION_ADAPTER, VoiceCaptureStatus } from "../models/domain-ui.types";
import { WebSpeechVoiceAdapter } from "../voice/web-speech-voice.adapter";

@Component({
  selector: "oneiros-voice-capture-control",
  standalone: true,
  imports: [NgClass, TranslocoPipe],
  template: `
    <div
      class="flex flex-col items-center gap-3 rounded-organic-lg border border-border-subtle bg-surface p-5 font-sans">
      @if (status() === "unsupported") {
        <p class="text-center text-sm text-secondary" role="status">
          {{ "domain.voice.unsupported" | transloco }}
        </p>
      } @else {
        <button
          type="button"
          class="relative flex h-16 min-h-16 w-16 min-w-16 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="disabled()"
          [attr.aria-pressed]="isListening()"
          [attr.aria-label]="(isListening() ? 'domain.voice.stop' : 'domain.voice.start') | transloco"
          [ngClass]="{
            'border-accent-warm bg-accent-warm text-canvas shadow-lg': isListening(),
            'border-accent-primary/60 bg-elevated text-accent-primary hover:bg-accent-primary/15': !isListening(),
          }"
          (click)="onToggleCapture()">
          @if (isListening()) {
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />
            </svg>
          } @else {
            <svg
              class="h-7 w-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7" />
            </svg>
          }
        </button>

        @if (isListening()) {
          <div class="flex h-6 items-center gap-1.5 text-accent-warm" aria-hidden="true">
            @for (bar of waveBars; track bar.id) {
              <span
                class="oneiros-voice-bar block w-1 rounded-full bg-current"
                [style.height.px]="bar.height"
                [style.animation-delay]="bar.delay"></span>
            }
          </div>

          <span class="text-xs font-medium text-accent-warm" role="status" aria-live="polite">
            {{ "domain.voice.listening" | transloco }}
          </span>
        } @else {
          <span class="text-center text-xs text-secondary">
            {{ "domain.voice.idleHint" | transloco }}
          </span>
        }

        @if (interimTranscript(); as interim) {
          <p
            class="oneiros-prose w-full rounded-organic-md border border-border-subtle/70 bg-elevated px-4 py-3 text-center text-primary"
            aria-live="polite">
            {{ interim }}
          </p>
        }

        @if (status() === "permission-denied") {
          <p class="text-center text-xs text-status-warning" role="alert">
            {{ "domain.voice.permissionDenied" | transloco }}
          </p>
        } @else if (status() === "error") {
          <p class="text-center text-xs text-status-error" role="alert">
            {{ "domain.voice.error" | transloco }}
          </p>
        }
      }
    </div>
  `,
  host: {
    class: "block w-full",
  },
})
export class VoiceCaptureControlComponent implements OnInit {
  readonly waveBars = [
    { id: 1, height: 12, delay: "0ms" },
    { id: 2, height: 22, delay: "140ms" },
    { id: 3, height: 18, delay: "280ms" },
    { id: 4, height: 24, delay: "420ms" },
    { id: 5, height: 14, delay: "560ms" },
  ];

  language = input<string | null>(null);
  disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  transcriptCommitted = output<string>();
  statusChange = output<VoiceCaptureStatus>();

  readonly #injectedAdapter = inject(VOICE_RECOGNITION_ADAPTER, { optional: true });
  readonly #defaultAdapter = inject(WebSpeechVoiceAdapter);
  readonly #adapter = this.#injectedAdapter ?? this.#defaultAdapter;
  readonly #transloco = inject(TranslocoService);
  readonly #destroyRef = inject(DestroyRef);

  #activeLang = toSignal(this.#transloco.langChanges$, {
    initialValue: this.#transloco.getActiveLang() || "pt-BR",
  });

  effectiveLanguage = computed<string>(() => this.language() || this.#activeLang() || "pt-BR");
  status = this.#adapter.status;
  interimTranscript = this.#adapter.interimTranscript;
  isListening = computed<boolean>(() => this.status() === "listening");

  ngOnInit(): void {
    this.#setupFinalTranscriptSubscription();
    this.#destroyRef.onDestroy(() => this.#adapter.stop());
  }

  onToggleCapture(): void {
    if (this.disabled() || this.status() === "unsupported") return;

    if (this.isListening()) {
      this.#adapter.stop();
      this.statusChange.emit(this.status());
      return;
    }

    this.#adapter.start(this.effectiveLanguage());
    this.statusChange.emit(this.status());
  }

  #setupFinalTranscriptSubscription(): void {
    this.#adapter.finalTranscript$.pipe(takeUntilDestroyed(this.#destroyRef)).subscribe((transcript) => {
      const trimmed = transcript.trim();
      if (!trimmed) return;

      this.transcriptCommitted.emit(trimmed);
    });
  }
}
