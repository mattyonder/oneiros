import { HttpClient, HttpParams, HttpResponse } from "@angular/common/http";
import { inject, Injectable } from "@angular/core";
import { map, Observable } from "rxjs";
import { EntryType } from "../../features/entries/models/entry-dto";
import { IEntryFilter } from "../../features/entries/models/entry-filter";
import { API_CONFIG } from "../config/api.config";
import { FILE_DOWNLOAD_ADAPTER } from "./file-download.adapter";

export interface IDossierExportOptions {
  startDate?: string | null;
  endDate?: string | null;
  includeDrafts?: boolean;
  includeFreeAssociations?: boolean;
  entryType?: EntryType | null;
}

export function extractFilenameFromDisposition(contentDisposition: string | null, fallback: string): string {
  if (!contentDisposition) return fallback;

  const utf8Match = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(contentDisposition);
  if (utf8Match?.[1]) {
    try {
      const decoded = sanitizeFilename(decodeURIComponent(utf8Match[1].trim()));
      if (decoded) return decoded;
    } catch {
      const raw = sanitizeFilename(utf8Match[1].trim());
      if (raw) return raw;
    }
  }

  const quotedMatch = /filename\s*=\s*"([^"]+)"/i.exec(contentDisposition);
  if (quotedMatch?.[1]) {
    const cleaned = sanitizeFilename(quotedMatch[1]);
    if (cleaned) return cleaned;
  }

  const plainMatch = /filename\s*=\s*([^;\s]+)/i.exec(contentDisposition);
  if (plainMatch?.[1]) {
    const cleaned = sanitizeFilename(plainMatch[1]);
    if (cleaned) return cleaned;
  }

  return fallback;
}

function sanitizeFilename(value: string): string {
  return value.replace(/[/\\:*?"<>|]/g, "").trim();
}

function formatCurrentIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

@Injectable({
  providedIn: "root",
})
export class ExportService {
  readonly #http = inject(HttpClient);
  readonly #apiConfig = inject(API_CONFIG);
  readonly #downloadAdapter = inject(FILE_DOWNLOAD_ADAPTER);

  exportEntryMarkdown$(entryId: string): Observable<string> {
    const fallback = `oneiros-entry-${formatCurrentIsoDate()}.md`;

    return this.#http
      .get(`${this.#apiConfig.apiUrl}/exports/entries/${entryId}/markdown`, {
        responseType: "blob",
        observe: "response",
      })
      .pipe(map((response) => this.#handleBlobDownload(response, fallback)));
  }

  exportEntriesMarkdownZip$(filters: IEntryFilter = {}): Observable<string> {
    const params = this.#buildExportFilterParams(filters);
    const fallback = `oneiros-obsidian-${formatCurrentIsoDate()}.zip`;

    return this.#http
      .get(`${this.#apiConfig.apiUrl}/exports/entries/markdown`, {
        params,
        responseType: "blob",
        observe: "response",
      })
      .pipe(map((response) => this.#handleBlobDownload(response, fallback)));
  }

  exportBackupJson$(): Observable<string> {
    const fallback = `oneiros-backup-${formatCurrentIsoDate()}.json`;

    return this.#http
      .get(`${this.#apiConfig.apiUrl}/exports/backup/json`, {
        responseType: "blob",
        observe: "response",
      })
      .pipe(map((response) => this.#handleBlobDownload(response, fallback)));
  }

  exportDossierPdf$(options: IDossierExportOptions = {}): Observable<string> {
    const params = this.#buildDossierFilterParams(options);
    const fallback = `oneiros-dossier-${formatCurrentIsoDate()}.pdf`;

    return this.#http
      .get(`${this.#apiConfig.apiUrl}/exports/dossier/pdf`, {
        params,
        responseType: "blob",
        observe: "response",
      })
      .pipe(map((response) => this.#handleBlobDownload(response, fallback)));
  }

  #handleBlobDownload(response: HttpResponse<Blob>, fallbackFilename: string): string {
    const filename = extractFilenameFromDisposition(response.headers.get("Content-Disposition"), fallbackFilename);
    const blob = response.body ?? new Blob();
    this.#downloadAdapter.download(blob, filename);
    return filename;
  }

  #buildDossierFilterParams(options: IDossierExportOptions): HttpParams {
    let params = new HttpParams();

    if (options.startDate) {
      params = params.set("startDate", options.startDate);
    }
    if (options.endDate) {
      params = params.set("endDate", options.endDate);
    }
    if (typeof options.includeDrafts === "boolean") {
      params = params.set("includeDrafts", String(options.includeDrafts));
    }
    if (typeof options.includeFreeAssociations === "boolean") {
      params = params.set("includeFreeAssociations", String(options.includeFreeAssociations));
    }
    if (options.entryType) {
      params = params.set("entryType", options.entryType);
    }

    return params;
  }

  #buildExportFilterParams(filters: IEntryFilter): HttpParams {
    let params = new HttpParams();

    const entries: Array<[string, string | undefined]> = [
      ["q", filters.query?.trim() || undefined],
      ["entryType", filters.entryType],
      ["entryStatus", filters.status],
      ["dreamSubtype", filters.dreamSubtype],
      ["symbolId", filters.symbolId],
      ["categoryId", filters.categoryId],
      ["emotionId", filters.emotionId],
      ["tagId", filters.tagId],
      ["startDate", filters.startDate],
      ["endDate", filters.endDate],
    ];

    for (const [key, value] of entries) {
      if (value) {
        params = params.set(key, value);
      }
    }

    return params;
  }
}
