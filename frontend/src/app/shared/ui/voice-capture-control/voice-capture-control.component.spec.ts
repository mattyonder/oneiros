import { Component, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Subject } from "rxjs";
import { IVoiceRecognitionAdapter, VOICE_RECOGNITION_ADAPTER, VoiceCaptureStatus } from "../models/domain-ui.types";
import { provideUiTestTransloco } from "../testing/ui-transloco-test.helper";
import { VoiceCaptureControlComponent } from "./voice-capture-control.component";

class MockVoiceAdapter implements IVoiceRecognitionAdapter {
  status = signal<VoiceCaptureStatus>("idle");
  interimTranscript = signal<string>("");
  errorCode = signal<string | null>(null);
  finalSubject = new Subject<string>();
  finalTranscript$ = this.finalSubject.asObservable();
  startedLanguages: string[] = [];
  stopCount = 0;

  isSupported(): boolean {
    return this.status() !== "unsupported";
  }

  start(language: string): void {
    this.startedLanguages.push(language);
    this.status.set("listening");
  }

  stop(): void {
    this.stopCount += 1;
    if (this.status() === "listening") {
      this.status.set("idle");
    }
  }

  destroy(): void {
    this.stop();
  }
}

@Component({
  standalone: true,
  imports: [VoiceCaptureControlComponent],
  template: ` <oneiros-voice-capture-control (transcriptCommitted)="committed.push($event)" /> `,
})
class VoiceCaptureHostComponent {
  committed: string[] = [];
}

describe("VoiceCaptureControlComponent", () => {
  let adapter: MockVoiceAdapter;

  beforeEach(async () => {
    adapter = new MockVoiceAdapter();

    await TestBed.configureTestingModule({
      imports: [VoiceCaptureHostComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideUiTestTransloco("pt-BR"),
        { provide: VOICE_RECOGNITION_ADAPTER, useValue: adapter },
      ],
    }).compileComponents();
  });

  it("deve iniciar e parar ditado no idioma ativo, exibir transcrição parcial e emitir texto final", async () => {
    const fixture = TestBed.createComponent(VoiceCaptureHostComponent);
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector("button") as HTMLButtonElement;
    expect(button.getAttribute("aria-pressed")).toBe("false");

    button.click();
    await fixture.whenStable();

    expect(adapter.startedLanguages).toEqual(["pt-BR"]);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(fixture.nativeElement.textContent).toContain("Ouvindo em tempo real...");

    adapter.interimTranscript.set("havia uma lanterna acesa");
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain("havia uma lanterna acesa");

    adapter.finalSubject.next("havia uma lanterna acesa na escada");
    await fixture.whenStable();
    expect(fixture.componentInstance.committed).toEqual(["havia uma lanterna acesa na escada"]);

    button.click();
    await fixture.whenStable();
    expect(adapter.stopCount).toBeGreaterThan(0);
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("deve exibir mensagens calmas para estados unsupported e permission-denied", async () => {
    const fixture = TestBed.createComponent(VoiceCaptureHostComponent);

    adapter.status.set("permission-denied");
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain("A permissão do microfone foi negada.");

    adapter.status.set("unsupported");
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain("O ditado por voz não está disponível neste navegador.");
    expect(fixture.nativeElement.querySelector("button")).toBeNull();
  });
});
