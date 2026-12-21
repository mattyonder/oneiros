package com.oneiros.export;

import com.oneiros.security.AuthenticatedController;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/exports")
@RequiredArgsConstructor
public class ExportController extends AuthenticatedController {

    private static final MediaType JSON_UTF8 = new MediaType(MediaType.APPLICATION_JSON, StandardCharsets.UTF_8);

    private final ExportService exportService;

    @GetMapping("/entries/{id}/markdown")
    public ResponseEntity<byte[]> exportEntryMarkdown(@PathVariable UUID id, Locale locale) {
        ExportedFile file = exportService.exportEntryMarkdown(currentUserId(), id, locale);
        return ResponseEntity.ok()
                .contentType(file.mediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION, attachmentHeader(file.filename()))
                .body(file.content());
    }

    @GetMapping("/entries/markdown")
    public ResponseEntity<byte[]> exportEntriesMarkdownZip(
            @ModelAttribute ExportEntriesFilter filter,
            Locale locale
    ) {
        ExportedFile file = exportService.exportEntriesMarkdownZip(currentUserId(), filter, locale);
        return ResponseEntity.ok()
                .contentType(file.mediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION, attachmentHeader(file.filename()))
                .body(file.content());
    }

    @GetMapping("/backup/json")
    public ResponseEntity<JsonBackupResponse> exportBackupJson() {
        JsonBackupResponse backup = exportService.exportBackupJson(currentUserId());
        String filename = "oneiros-backup-" + LocalDate.now(ZoneOffset.UTC) + ".json";
        return ResponseEntity.ok()
                .contentType(JSON_UTF8)
                .header(HttpHeaders.CONTENT_DISPOSITION, attachmentHeader(filename))
                .body(backup);
    }

    @GetMapping("/dossier/pdf")
    public ResponseEntity<byte[]> exportDossierPdf(
            @ModelAttribute DossierExportFilter filter,
            Locale locale
    ) {
        ExportedFile file = exportService.exportDossierPdf(currentUserId(), filter, locale);
        return ResponseEntity.ok()
                .contentType(file.mediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION, attachmentHeader(file.filename()))
                .body(file.content());
    }

    private String attachmentHeader(String filename) {
        return ContentDisposition.attachment()
                .filename(filename)
                .build()
                .toString();
    }
}
