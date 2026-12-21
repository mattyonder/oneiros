import { DOCUMENT, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  ISpeechRecognitionErrorEvent,
  ISpeechRecognitionEvent,
  ISpeechRecognitionInstance,
  WebSpeechVoiceAdapter,
} from "./web-speech-voice.adapter";

class FakeSpeechRecognition implements ISpeechRecognitionInstance {
  static lastInstance: FakeSpeechRecognition | null = null;

  lang = "";
  continuous = false;
  interimResults = false;
  started = false;
  stopped = false;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null = null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null = null;

  constructor() {
    FakeSpeechRecognition.lastInstance = this;
  }

  start(): void {
    this.started = true;
    this.onstart?.();
  }

  stop(): void {
    this.stopped = true;
    this.onend?.();
  }

  abort(): void {
    this.stopped = true;
  }
}

describe("WebSpeechVoiceAdapter", () => {
  afterEach(() => {
    FakeSpeechRecognition.lastInstance = null;
    delete (window as unknown as Record<string, unknown>)["SpeechRecognition"];
    delete (window as unknown as Record<string, unknown>)["webkitSpeechRecognition"];
  });

  it("deve reportar estado unsupported quando Web Speech API não estiver disponível", () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });

    const adapter = TestBed.inject(WebSpeechVoiceAdapter);

    expect(adapter.isSupported()).toBe(false);
    expect(adapter.status()).toBe("unsupported");
  });

  it("deve emitir transcrição parcial e final respeitando o idioma e tratar permissão negada e erro", () => {
    (window as unknown as Record<string, unknown>)["SpeechRecognition"] = FakeSpeechRecognition;

    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });

    const doc = TestBed.inject(DOCUMENT);
    expect(doc).toBeTruthy();

    const adapter = TestBed.inject(WebSpeechVoiceAdapter);
    const committed: string[] = [];
    adapter.finalTranscript$.subscribe((text) => committed.push(text));

    expect(adapter.isSupported()).toBe(true);

    adapter.start("en-US");
    const recognition = FakeSpeechRecognition.lastInstance!;
    expect(recognition.lang).toBe("en-US");
    expect(adapter.status()).toBe("listening");

    recognition.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: false, length: 1, 0: { transcript: "walking by the" } }],
    });
    expect(adapter.interimTranscript()).toBe("walking by the");

    recognition.onresult?.({
      resultIndex: 0,
      results: [{ isFinal: true, length: 1, 0: { transcript: "walking by the river" } }],
    });
    expect(committed).toEqual(["walking by the river"]);
    expect(adapter.interimTranscript()).toBe("");

    recognition.onerror?.({ error: "not-allowed" });
    expect(adapter.status()).toBe("permission-denied");

    adapter.start("pt-BR");
    const secondRecognition = FakeSpeechRecognition.lastInstance!;
    secondRecognition.onerror?.({ error: "network" });
    expect(adapter.status()).toBe("error");

    adapter.stop();
    expect(secondRecognition.stopped).toBe(true);
  });
});
