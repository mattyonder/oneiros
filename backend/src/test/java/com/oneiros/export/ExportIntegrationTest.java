package com.oneiros.export;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.lowagie.text.pdf.PdfReader;
import com.lowagie.text.pdf.parser.PdfTextExtractor;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ExportIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveExportarMarkdownIndividualLoteZipEBackupJsonComIsolamentoECors() throws Exception {
        String tokenA = registerAndExtractToken("Ana Export", "ana.export.t27@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Bruno Export", "bruno.export.t27@oneiros.dev", "SenhaForte1");

        String categoryId = createResourceAndExtractId(
                tokenA,
                "/api/symbol-categories",
                """
                        {
                          "name": "Arquitetura",
                          "description": "Espaços e construções"
                        }
                        """
        );

        String symbolId = createResourceAndExtractId(
                tokenA,
                "/api/symbols",
                """
                        {
                          "categoryId": "%s",
                          "name": "Farol",
                          "personalNotes": "Luz intermitente na neblina"
                        }
                        """.formatted(categoryId)
        );

        String emotionId = createResourceAndExtractId(
                tokenA,
                "/api/emotions",
                """
                        {
                          "name": "Serenidade",
                          "colorHex": "#67C9B1",
                          "quadrant": "LOW_ENERGY_POSITIVE",
                          "glyph": "circle"
                        }
                        """
        );

        String tagId = createResourceAndExtractId(
                tokenA,
                "/api/tags",
                """
                        {
                          "name": "Mar Noturno"
                        }
                        """
        );

        String entryId = createResourceAndExtractId(
                tokenA,
                "/api/entries",
                """
                        {
                          "title": "Farol na neblina",
                          "entryType": "DREAM",
                          "entryStatus": "PUBLISHED",
                          "dreamSubtype": "LUCID",
                          "clarityLevel": 5,
                          "occurredAt": "2026-12-20",
                          "rawNarrative": "Via um farol silencioso no fim do cais.",
                          "freeAssociations": "Lembrou a viagem para o litoral.",
                          "symbolIds": ["%s"],
                          "emotionIds": ["%s"],
                          "tagIds": ["%s"]
                        }
                        """.formatted(symbolId, emotionId, tagId)
        );

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-19"
                                }
                                """))
                .andExpect(status().isCreated());

        MvcResult markdownResult = mockMvc.perform(get("/api/exports/entries/{id}/markdown", entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .header(HttpHeaders.ORIGIN, "http://localhost:4200")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "text/markdown;charset=UTF-8"))
                .andExpect(header().string(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"2026-12-20-farol-na-neblina.md\""
                ))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, "Content-Disposition"))
                .andReturn();

        String markdownBody = markdownResult.getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(markdownBody)
                .contains("title: \"Farol na neblina\"")
                .contains("## Relato Descritivo")
                .contains("## Associações Livres")
                .contains("[[Farol]] (Arquitetura)")
                .contains("#mar-noturno");

        mockMvc.perform(get("/api/exports/entries/{id}/markdown", entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        MvcResult zipResult = mockMvc.perform(get("/api/exports/entries/markdown")
                        .param("q", "farol")
                        .param("entryStatus", "PUBLISHED")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "application/zip"))
                .andReturn();

        Map<String, String> zipEntries = new LinkedHashMap<>();
        try (ZipInputStream zis = new ZipInputStream(
                new ByteArrayInputStream(zipResult.getResponse().getContentAsByteArray()),
                StandardCharsets.UTF_8
        )) {
            ZipEntry zipEntry;
            while ((zipEntry = zis.getNextEntry()) != null) {
                zipEntries.put(zipEntry.getName(), new String(zis.readAllBytes(), StandardCharsets.UTF_8));
                zis.closeEntry();
            }
        }
        assertThat(zipEntries.keySet()).anyMatch(name -> name.startsWith("entries/2026-12-20-farol-na-neblina-"));
        assertThat(zipEntries).containsKey("symbols/Farol.md");
        assertThat(zipEntries.get("symbols/Farol.md")).contains("Luz intermitente na neblina");

        MvcResult backupResult = mockMvc.perform(get("/api/exports/backup/json")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "application/json;charset=UTF-8"))
                .andExpect(jsonPath("$.schemaVersion").value("2.0"))
                .andExpect(jsonPath("$.source").value("oneiros"))
                .andExpect(jsonPath("$.user.email").value("ana.export.t27@oneiros.dev"))
                .andExpect(jsonPath("$.symbolCategories.length()").value(1))
                .andExpect(jsonPath("$.symbols.length()").value(1))
                .andExpect(jsonPath("$.emotions.length()").value(1))
                .andExpect(jsonPath("$.tags.length()").value(1))
                .andExpect(jsonPath("$.entries.length()").value(1))
                .andExpect(jsonPath("$.recallLogs.length()").value(1))
                .andReturn();

        String backupBody = backupResult.getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat(backupBody)
                .doesNotContain("passwordHash")
                .doesNotContain("refreshTokens")
                .doesNotContain("tokenHash");

        MvcResult dossierResult = mockMvc.perform(get("/api/exports/dossier/pdf")
                        .param("startDate", "2026-12-01")
                        .param("endDate", "2026-12-31")
                        .param("includeDrafts", "false")
                        .param("includeFreeAssociations", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .header(HttpHeaders.ORIGIN, "http://localhost:4200")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, "Content-Disposition"))
                .andReturn();

        byte[] dossierBytes = dossierResult.getResponse().getContentAsByteArray();
        assertThat(new String(dossierBytes, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        try (PdfReader reader = new PdfReader(dossierBytes)) {
            PdfTextExtractor extractor = new PdfTextExtractor(reader);
            StringBuilder pdfText = new StringBuilder();
            for (int page = 1; page <= reader.getNumberOfPages(); page++) {
                pdfText.append(extractor.getTextFromPage(page)).append('\n');
            }
            assertThat(pdfText.toString())
                    .contains("Dossiê de Repertório Onírico")
                    .contains("Ana Export")
                    .contains("Farol na neblina")
                    .contains("Associações Livres")
                    .contains("Serenidade");
        }

        MvcResult dossierBResult = mockMvc.perform(get("/api/exports/dossier/pdf")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andReturn();

        try (PdfReader readerB = new PdfReader(dossierBResult.getResponse().getContentAsByteArray())) {
            String textB = new PdfTextExtractor(readerB).getTextFromPage(1);
            assertThat(textB)
                    .contains("Bruno Export")
                    .doesNotContain("Farol na neblina");
        }

        mockMvc.perform(get("/api/exports/dossier/pdf")
                        .param("startDate", "2026-12-31")
                        .param("endDate", "2026-12-01")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.startDate").isNotEmpty());
    }

    private String registerAndExtractToken(String name, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "%s",
                                  "email": "%s",
                                  "password": "%s",
                                  "preferredLanguage": "pt-BR"
                                }
                                """.formatted(name, email, password)))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }

    private String createResourceAndExtractId(String token, String path, String body) throws Exception {
        MvcResult result = mockMvc.perform(post(path)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asString();
    }
}
