import { DOCUMENT, inject, Injectable, signal } from "@angular/core";
import { Subject } from "rxjs";
import { IVoiceRecognitionAdapter, VoiceCaptureStatus } from "../models/domain-ui.types";

export interface ISpeechRecognitionAlternative {
  readonly transcript: string;
}

export interface ISpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: ISpeechRecognitionAlternative;
}

export interface ISpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<ISpeechRecognitionResult>;
}

export interface ISpeechRecognitionErrorEvent {
  readonly error: string;
}

export interface ISpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechRecognitionConstructor = new () => ISpeechRecognitionInstance;

interface IWindowWithSpeechRecognition extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

@Injectable({
  providedIn: "root",
})
export class WebSpeechVoiceAdapter implements IVoiceRecognitionAdapter {
  readonly #document = inject(DOCUMENT);

  #status = signal<VoiceCaptureStatus>("idle");
  status = this.#status.asReadonly();

  #interimTranscript = signal<string>("");
  interimTranscript = this.#interimTranscript.asReadonly();

  #errorCode = signal<string | null>(null);
  errorCode = this.#errorCode.asReadonly();

  #finalTranscript$ = new Subject<string>();
  finalTranscript$ = this.#finalTranscript$.asObservable();

  #recognition: ISpeechRecognitionInstance | null = null;
  #stoppingIntentionally = false;

  constructor() {
    if (!this.isSupported()) {
      this.#status.set("unsupported");
    }
  }

  isSupported(): boolean {
    return this.#resolveConstructor() !== null;
  }

  start(language: string): void {
    const RecognitionCtor = this.#resolveConstructor();
    if (!RecognitionCtor) {
      this.#status.set("unsupported");
      return;
    }

    this.stop();

    const recognition = new RecognitionCtor();
    recognition.lang = language || "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;

    this.#stoppingIntentionally = false;
    this.#errorCode.set(null);
    this.#interimTranscript.set("");

    recognition.onstart = () => {
      this.#status.set("listening");
    };

    recognition.onresult = (event: ISpeechRecognitionEvent) => {
      let interimText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";
        if (!transcript) continue;

        if (result.isFinal) {
          const trimmed = transcript.trim();
          if (trimmed) {
            this.#finalTranscript$.next(trimmed);
          }
        } else {
          interimText += transcript;
        }
      }

      this.#interimTranscript.set(interimText.trim());
    };

    recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
      const code = event?.error ?? "unknown";
      this.#errorCode.set(code);
      this.#interimTranscript.set("");

      if (code === "not-allowed" || code === "service-not-allowed") {
        this.#status.set("permission-denied");
        return;
      }

      if (code === "aborted" && this.#stoppingIntentionally) {
        this.#status.set("idle");
        return;
      }

      this.#status.set("error");
    };

    recognition.onend = () => {
      this.#interimTranscript.set("");
      if (this.#status() === "listening") {
        this.#status.set("idle");
      }
      this.#stoppingIntentionally = false;
    };

    this.#recognition = recognition;

    try {
      this.#status.set("listening");
      recognition.start();
    } catch {
      this.#status.set("error");
      this.#errorCode.set("start-failed");
    }
  }

  stop(): void {
    if (!this.#recognition) return;

    this.#stoppingIntentionally = true;
    try {
      this.#recognition.stop();
    } catch {
      this.#recognition.abort();
    }
    this.#recognition.onstart = null;
    this.#recognition.onend = null;
    this.#recognition.onresult = null;
    this.#recognition.onerror = null;
    this.#recognition = null;
    this.#interimTranscript.set("");
    if (this.#status() === "listening") {
      this.#status.set("idle");
    }
  }

  destroy(): void {
    this.stop();
  }

  #resolveConstructor(): SpeechRecognitionConstructor | null {
    const win = this.#document.defaultView as IWindowWithSpeechRecognition | null;
    if (!win) return null;

    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }
}
