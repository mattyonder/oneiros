import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { DOCUMENT, provideZonelessChangeDetection, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideTransloco, Translation, TranslocoLoader } from "@jsverse/transloco";
import { Observable, of, Subject } from "rxjs";
import { API_CONFIG, LIMINAR_DRAFT_STORAGE_KEY, THEME_STORAGE_KEY } from "../../../core/config/api.config";
import { HAPTICS_ADAPTER, HapticFeedbackKind, IHapticsAdapter } from "../../../core/haptics/haptics.adapter";
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from "../../../core/i18n/supported-language.type";
import { ThemeService } from "../../../core/theme/theme.service";
import { IVoiceRecognitionAdapter, VOICE_RECOGNITION_ADAPTER, VoiceCaptureStatus } from "../../../shared/ui";
import { formatLocalIsoDate } from "../../../shared/utils/local-date.util";
import { LiminarCaptureComponent } from "./liminar-capture.component";

class LiminarTranslocoLoader implements TranslocoLoader {
  readonly #translations: Record<string, Translation> = {
    "pt-BR": {
      entry: {
        dream: "Sonho",
        reflection: "Reflexão",
      },
      domain: {
        voice: {
          start: "Iniciar ditado por voz",
          stop: "Parar ditado por voz",
          listening: "Ouvindo em tempo real... fale com calma.",
          idleHint: "Toque no microfone para transcrever sem gravar áudio.",
          unsupported: "O ditado por voz não está disponível neste navegador.",
          permissionDenied: "Permissão negada.",
          error: "Erro na transcrição.",
        },
      },
      liminar: {
        badge: "Modo Liminar · Luz quente",
        title: "Capturar ao acordar",
        subtitle: "Fale ou escreva livremente antes que os detalhes se dissolvam.",
        exitToTimeline: "Voltar ao diário",
        narrativeLabel: "Relato livre",
        narrativePlaceholder: "Solte fragmentos, imagens ou sensações...",
        entryTypeLabel: "Tipo opcional",
        saveDraft: "Salvar rascunho",
        publish: "Publicar agora",
        saving: "Guardando...",
        narrativeRequired: "Escreva ou dite ao menos um fragmento antes de salvar.",
        localDraftRestored: "Rascunho local recuperado automaticamente.",
        localDraftSaved: "Salvo temporariamente neste aparelho.",
        clearLocalDraft: "Limpar texto",
        draftSavedTitle: "Rascunho guardado com calma",
        publishedTitle: "Relato registrado com calma",
        postCaptureDescription: "Seu texto já está seguro.",
        backToRest: "Voltar a descansar / Nova captura",
        continueReflective: "Continuar no Modo Reflexivo",
        recallSectionTitle: "Sem lembrança hoje?",
        recallButton: "Não lembrei hoje",
        recallHint: "Registrar dias sem lembrança mantém o hábito vivo, sem culpa.",
        recallRecorded: "Dia sem lembrança registrado com tranquilidade.",
        recallAlreadyRecorded: "Hoje já está registrado como dia sem lembrança.",
        recallUndo: "Desfazer",
        recallUndone: "Registro de hoje desfeito.",
        recallError: "Não foi possível registrar este dia agora.",
        recallUndoError: "Não foi possível desfazer o registro agora.",
      },
    },
  };

  getTranslation(lang: string): Observable<Translation> {
    return of(this.#translations[lang] ?? {});
  }
}

class FakeVoiceAdapter implements IVoiceRecognitionAdapter {
  #status = signal<VoiceCaptureStatus>("idle");
  status = this.#status.asReadonly();

  #interim = signal<string>("");
  interimTranscript = this.#interim.asReadonly();

  #errorCode = signal<string | null>(null);
  errorCode = this.#errorCode.asReadonly();

  #final$ = new Subject<string>();
  finalTranscript$ = this.#final$.asObservable();

  isSupported(): boolean {
    return true;
  }

  start(): void {
    this.#status.set("listening");
  }

  stop(): void {
    this.#status.set("idle");
  }

  destroy(): void {
    this.#final$.complete();
  }

  emitTranscript(text: string): void {
    this.#final$.next(text);
  }
}

class FakeHapticsAdapter implements IHapticsAdapter {
  impacts: HapticFeedbackKind[] = [];

  impact(kind: HapticFeedbackKind = "light"): void {
    this.impacts.push(kind);
  }
}

describe("LiminarCaptureComponent", () => {
  let httpMock: HttpTestingController;
  let themeService: ThemeService;
  let doc: Document;
  let voiceAdapter: FakeVoiceAdapter;
  let hapticsAdapter: FakeHapticsAdapter;
  const todayIso = formatLocalIsoDate();

  beforeEach(async () => {
    localStorage.clear();
    voiceAdapter = new FakeVoiceAdapter();
    hapticsAdapter = new FakeHapticsAdapter();

    await TestBed.configureTestingModule({
      imports: [LiminarCaptureComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_CONFIG, useValue: { apiUrl: "http://localhost:8080/api" } },
        { provide: VOICE_RECOGNITION_ADAPTER, useValue: voiceAdapter },
        { provide: HAPTICS_ADAPTER, useValue: hapticsAdapter },
        provideTransloco({
          config: {
            availableLangs: [...SUPPORTED_LANGUAGES],
            defaultLang: DEFAULT_LANGUAGE,
            reRenderOnLangChange: true,
          },
          loader: LiminarTranslocoLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    themeService = TestBed.inject(ThemeService);
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    doc.documentElement.removeAttribute("data-theme");
  });

  function flushInitialRecallLookup(content: Array<{ id: string; loggedDate: string; createdAt: string }> = []): void {
    const req = httpMock.expectOne(
      `http://localhost:8080/api/recall-logs?page=0&size=1&sort=loggedDate,desc&startDate=${todayIso}&endDate=${todayIso}`
    );
    expect(req.request.method).toBe("GET");
    req.flush({
      content,
      page: 0,
      size: 1,
      totalElements: content.length,
      totalPages: content.length > 0 ? 1 : 0,
      first: true,
      last: true,
    });
  }

  it("deve aplicar tema liminar temporariamente ao entrar e restaurar o tema anterior ao sair", async () => {
    themeService.hydrateFromProfile("PERGAMINHO");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");

    const fixture = TestBed.createComponent(LiminarCaptureComponent);
    await fixture.whenStable();
    flushInitialRecallLookup();

    expect(themeService.resolvedTheme()).toBe("liminar");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("liminar");
    expect(themeService.preference()).toBe("PERGAMINHO");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("PERGAMINHO");

    fixture.destroy();

    expect(themeService.resolvedTheme()).toBe("pergaminho");
    expect(doc.documentElement.getAttribute("data-theme")).toBe("pergaminho");
    expect(themeService.preference()).toBe("PERGAMINHO");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("PERGAMINHO");
  });

  it("deve salvar captura livre sem título como DRAFT e como PUBLISHED com a data local atual", async () => {
    const fixture = TestBed.createComponent(LiminarCaptureComponent);
    await fixture.whenStable();
    flushInitialRecallLookup();

    const component = fixture.componentInstance;
    const compiled = fixture.nativeElement as HTMLElement;

    component.liminarFg.controls.rawNarrative.setValue("Escada suspensa sobre mar calmo");
    await fixture.whenStable();

    const draftButton = compiled.querySelector('[data-testid="liminar-save-draft"]') as HTMLButtonElement;
    draftButton.click();

    const draftReq = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(draftReq.request.method).toBe("POST");
    expect(draftReq.request.body).toEqual({
      title: null,
      entryType: "DREAM",
      entryStatus: "DRAFT",
      occurredAt: todayIso,
      rawNarrative: "Escada suspensa sobre mar calmo",
    });
    draftReq.flush({
      id: "entry-draft-1",
      title: null,
      entryType: "DREAM",
      dreamSubtype: null,
      clarityLevel: null,
      entryStatus: "DRAFT",
      version: 0,
      occurredAt: todayIso,
      rawNarrative: "Escada suspensa sobre mar calmo",
      freeAssociations: null,
      symbols: [],
      emotions: [],
      tags: [],
      createdAt: "2026-12-21T06:00:00Z",
      updatedAt: "2026-12-21T06:00:00Z",
    });
    await fixture.whenStable();

    expect(compiled.querySelector('[data-testid="liminar-post-capture"]')?.textContent).toContain(
      "Rascunho guardado com calma"
    );
    const reflectiveLink = compiled.querySelector('[data-testid="liminar-continue-reflective"]') as HTMLAnchorElement;
    expect(reflectiveLink.getAttribute("href")).toBe("/entries/entry-draft-1");
    expect(hapticsAdapter.impacts).toContain("success");

    const newCaptureButton = compiled.querySelector('[data-testid="liminar-new-capture"]') as HTMLButtonElement;
    newCaptureButton.click();
    await fixture.whenStable();

    component.liminarFg.controls.rawNarrative.setValue("Lanterna acesa no corredor silencioso");
    await fixture.whenStable();

    const publishButton = compiled.querySelector('[data-testid="liminar-publish"]') as HTMLButtonElement;
    publishButton.click();

    const publishReq = httpMock.expectOne("http://localhost:8080/api/entries");
    expect(publishReq.request.method).toBe("POST");
    expect(publishReq.request.body).toEqual({
      title: null,
      entryType: "DREAM",
      entryStatus: "PUBLISHED",
      occurredAt: todayIso,
      rawNarrative: "Lanterna acesa no corredor silencioso",
    });
    publishReq.flush({
      id: "entry-pub-1",
      title: null,
      entryType: "DREAM",
      dreamSubtype: null,
      clarityLevel: null,
      entryStatus: "PUBLISHED",
      version: 0,
      occurredAt: todayIso,
      rawNarrative: "Lanterna acesa no corredor silencioso",
      freeAssociations: null,
      symbols: [],
      emotions: [],
      tags: [],
      createdAt: "2026-12-21T06:05:00Z",
      updatedAt: "2026-12-21T06:05:00Z",
    });
    await fixture.whenStable();

    expect(compiled.querySelector('[data-testid="liminar-post-capture"]')?.textContent).toContain(
      "Relato registrado com calma"
    );
  });

  it("deve anexar transcrição confirmada do ditado por voz sem sobrescrever o texto já digitado", async () => {
    const fixture = TestBed.createComponent(LiminarCaptureComponent);
    await fixture.whenStable();
    flushInitialRecallLookup();

    const component = fixture.componentInstance;
    component.liminarFg.controls.rawNarrative.setValue("Caminhava por uma ponte antiga");

    voiceAdapter.emitTranscript("com lanternas acesas nas margens");
    await fixture.whenStable();

    expect(component.liminarFg.controls.rawNarrative.value).toBe(
      "Caminhava por uma ponte antiga com lanternas acesas nas margens"
    );
    expect(hapticsAdapter.impacts).toContain("light");
  });

  it("deve recuperar rascunho local salvo ao abrir e limpar o storage após salvar no backend", async () => {
    localStorage.setItem(
      LIMINAR_DRAFT_STORAGE_KEY,
      JSON.stringify({
        rawNarrative: "Texto recuperado após recarregar",
        entryType: "DREAM",
        savedAt: "2026-12-21T05:40:00Z",
      })
    );

    const fixture = TestBed.createComponent(LiminarCaptureComponent);
    await fixture.whenStable();
    flushInitialRecallLookup();

    const component = fixture.componentInstance;
    const compiled = fixture.nativeElement as HTMLElement;

    expect(component.liminarFg.controls.rawNarrative.value).toBe("Texto recuperado após recarregar");
    expect(compiled.querySelector('[data-testid="liminar-draft-indicator"]')?.textContent).toContain(
      "Rascunho local recuperado automaticamente."
    );

    const saveButton = compiled.querySelector('[data-testid="liminar-save-draft"]') as HTMLButtonElement;
    saveButton.click();

    const req = httpMock.expectOne("http://localhost:8080/api/entries");
    req.flush({
      id: "entry-restored-1",
      title: null,
      entryType: "DREAM",
      dreamSubtype: null,
      clarityLevel: null,
      entryStatus: "DRAFT",
      version: 0,
      occurredAt: todayIso,
      rawNarrative: "Texto recuperado após recarregar",
      freeAssociations: null,
      symbols: [],
      emotions: [],
      tags: [],
      createdAt: "2026-12-21T06:00:00Z",
      updatedAt: "2026-12-21T06:00:00Z",
    });
    await fixture.whenStable();

    expect(localStorage.getItem(LIMINAR_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it("deve registrar dia sem lembrança, evitar duplicidade e permitir desfazer o registro", async () => {
    const fixture = TestBed.createComponent(LiminarCaptureComponent);
    await fixture.whenStable();
    flushInitialRecallLookup();

    const compiled = fixture.nativeElement as HTMLElement;
    const noRecallButton = compiled.querySelector('[data-testid="liminar-no-recall-button"]') as HTMLButtonElement;
    noRecallButton.click();

    const postReq = httpMock.expectOne("http://localhost:8080/api/recall-logs");
    expect(postReq.request.method).toBe("POST");
    expect(postReq.request.body).toEqual({ loggedDate: todayIso });
    postReq.flush({
      id: "rl-today-1",
      loggedDate: todayIso,
      createdAt: "2026-12-21T06:10:00Z",
    });
    await fixture.whenStable();

    expect(compiled.querySelector('[data-testid="liminar-no-recall-button"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="liminar-recall-notice"]')?.textContent).toContain(
      "Dia sem lembrança registrado com tranquilidade."
    );

    const undoButton = compiled.querySelector('[data-testid="liminar-undo-recall-button"]') as HTMLButtonElement;
    expect(undoButton).not.toBeNull();
    undoButton.click();

    const deleteReq = httpMock.expectOne("http://localhost:8080/api/recall-logs/rl-today-1");
    expect(deleteReq.request.method).toBe("DELETE");
    deleteReq.flush(null);
    await fixture.whenStable();

    expect(compiled.querySelector('[data-testid="liminar-recall-notice"]')?.textContent).toContain(
      "Registro de hoje desfeito."
    );
    expect(compiled.querySelector('[data-testid="liminar-no-recall-button"]')).not.toBeNull();
  });

  it("deve exibir estado já registrado ao carregar dia com recall log existente", async () => {
    const fixture = TestBed.createComponent(LiminarCaptureComponent);
    await fixture.whenStable();
    flushInitialRecallLookup([
      {
        id: "rl-already-1",
        loggedDate: todayIso,
        createdAt: "2026-12-21T04:00:00Z",
      },
    ]);
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('[data-testid="liminar-no-recall-button"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="liminar-undo-recall-button"]')).not.toBeNull();
    expect(compiled.querySelector('[data-testid="liminar-recall-notice"]')?.textContent).toContain(
      "Hoje já está registrado como dia sem lembrança."
    );
  });
});
