package com.oneiros.analytics;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class AnalyticsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveCalcularResumoEGrafoDeCoocorrenciaComRecorteTemporalEIsolamentoEntreContas() throws Exception {
        String tokenA = registerAndExtractToken("Analytics A", "analytics.a.t09@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Analytics B", "analytics.b.t09@oneiros.dev", "SenhaForte1");

        String categoryId = createAndExtractId(tokenA, "/api/symbol-categories", """
                {
                  "name": "Natureza"
                }
                """);
        String oceanId = createAndExtractId(tokenA, "/api/symbols", """
                {
                  "categoryId": "%s",
                  "name": "Oceano"
                }
                """.formatted(categoryId));
        String calmId = createAndExtractId(tokenA, "/api/emotions", """
                {
                  "name": "Calma",
                  "colorHex": "#38BDF8"
                }
                """);
        String crossingId = createAndExtractId(tokenA, "/api/tags", """
                {
                  "name": "Travessia"
                }
                """);

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Primeiro sonho no oceano",
                  "entryType": "DREAM",
                  "dreamSubtype": "LUCID",
                  "clarityLevel": 5,
                  "occurredAt": "2026-11-10",
                  "rawNarrative": "Oceano calmo ao amanhecer.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"],
                  "tagIds": ["%s"]
                }
                """.formatted(oceanId, calmId, crossingId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Segundo sonho no oceano",
                  "entryType": "DREAM",
                  "dreamSubtype": "RECURRENT",
                  "clarityLevel": 4,
                  "occurredAt": "2026-12-10",
                  "rawNarrative": "Retorno ao mesmo oceano.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"]
                }
                """.formatted(oceanId, calmId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Reflexão de dezembro",
                  "entryType": "REFLECTION",
                  "occurredAt": "2026-12-12",
                  "rawNarrative": "Anotação descritiva sobre o mês.",
                  "tagIds": ["%s"]
                }
                """.formatted(crossingId));

        createAndExtractId(tokenB, "/api/entries", """
                {
                  "title": "Entrada isolada de outra conta",
                  "entryType": "DREAM",
                  "occurredAt": "2026-12-10",
                  "rawNarrative": "Não deve aparecer para o usuário A."
                }
                """);

        mockMvc.perform(get("/api/analytics/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(3))
                .andExpect(jsonPath("$.dreamCount").value(2))
                .andExpect(jsonPath("$.reflectionCount").value(1))
                .andExpect(jsonPath("$.topSymbols[0].name").value("Oceano"))
                .andExpect(jsonPath("$.topSymbols[0].occurrenceCount").value(2))
                .andExpect(jsonPath("$.topEmotions[0].name").value("Calma"))
                .andExpect(jsonPath("$.topTags[0].name").value("Travessia"))
                .andExpect(jsonPath("$.timeline.length()").value(2));

        mockMvc.perform(get("/api/analytics/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .param("startDate", "2026-12-01")
                        .param("endDate", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(2))
                .andExpect(jsonPath("$.dreamCount").value(1))
                .andExpect(jsonPath("$.reflectionCount").value(1));

        mockMvc.perform(get("/api/analytics/graph")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes.length()").value(3))
                .andExpect(jsonPath("$.edges.length()").value(3))
                .andExpect(jsonPath("$.edges[0].sharedEntriesCount").value(2));

        mockMvc.perform(get("/api/analytics/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(1))
                .andExpect(jsonPath("$.topSymbols.length()").value(0));

        mockMvc.perform(get("/api/analytics/graph")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes.length()").value(0))
                .andExpect(jsonPath("$.edges.length()").value(0));
    }

    @Test
    void deveCalcularClimaOniricoMensalEResumoSemanalComQuadrantesDraftsRecallLogsEIsolamento() throws Exception {
        String tokenA = registerAndExtractToken("Clima A", "clima.a.t29@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Clima B", "clima.b.t29@oneiros.dev", "SenhaForte1");

        String categoryId = createAndExtractId(tokenA, "/api/symbol-categories", """
                {
                  "name": "Natureza"
                }
                """);
        String oceanId = createAndExtractId(tokenA, "/api/symbols", """
                {
                  "categoryId": "%s",
                  "name": "Oceano"
                }
                """.formatted(categoryId));
        String serenityId = createAndExtractId(tokenA, "/api/emotions", """
                {
                  "name": "Serenidade",
                  "colorHex": "#67C9B1",
                  "quadrant": "LOW_ENERGY_POSITIVE",
                  "glyph": "circle"
                }
                """);
        String tensionId = createAndExtractId(tokenA, "/api/emotions", """
                {
                  "name": "Tensão",
                  "colorHex": "#D88FC8",
                  "quadrant": "HIGH_ENERGY_NEGATIVE",
                  "glyph": "diamond"
                }
                """);

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Semana anterior",
                  "entryType": "DREAM",
                  "entryStatus": "PUBLISHED",
                  "clarityLevel": 3,
                  "occurredAt": "2026-12-10",
                  "rawNarrative": "Registro na semana anterior.",
                  "emotionIds": ["%s"]
                }
                """.formatted(tensionId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Primeiro sonho da semana",
                  "entryType": "DREAM",
                  "entryStatus": "PUBLISHED",
                  "clarityLevel": 5,
                  "occurredAt": "2026-12-15",
                  "rawNarrative": "Oceano calmo sob estrelas.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"]
                }
                """.formatted(oceanId, serenityId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Segundo sonho da semana",
                  "entryType": "DREAM",
                  "entryStatus": "PUBLISHED",
                  "clarityLevel": 4,
                  "occurredAt": "2026-12-16",
                  "rawNarrative": "Retorno ao oceano tranquilo.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"]
                }
                """.formatted(oceanId, serenityId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "entryType": "DREAM",
                  "entryStatus": "DRAFT",
                  "occurredAt": "2026-12-17",
                  "rawNarrative": "Rascunho liminar."
                }
                """);

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-18"
                                }
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/analytics/climate")
                        .param("month", "2026-12")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value("2026-12"))
                .andExpect(jsonPath("$.totalEntries").value(3))
                .andExpect(jsonPath("$.totalRecallLogs").value(1))
                .andExpect(jsonPath("$.activeDays").value(4))
                .andExpect(jsonPath("$.days.length()").value(4))
                .andExpect(jsonPath("$.days[1].dominantQuadrant").value("LOW_ENERGY_POSITIVE"))
                .andExpect(jsonPath("$.days[1].dominantEmotion.glyph").value("circle"))
                .andExpect(jsonPath("$.days[3].hasRecallLog").value(true));

        mockMvc.perform(get("/api/analytics/climate")
                        .param("month", "2026-12")
                        .param("includeDrafts", "true")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(4))
                .andExpect(jsonPath("$.activeDays").value(5));

        mockMvc.perform(get("/api/analytics/climate")
                        .param("month", "2026-99")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.month").value("O mês informado deve estar no formato YYYY-MM."));

        mockMvc.perform(get("/api/analytics/weekly-summary")
                        .param("weekStart", "2026-12-17")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.startDate").value("2026-12-14"))
                .andExpect(jsonPath("$.endDate").value("2026-12-20"))
                .andExpect(jsonPath("$.totalEntries").value(2))
                .andExpect(jsonPath("$.dreamCount").value(2))
                .andExpect(jsonPath("$.recallLogCount").value(1))
                .andExpect(jsonPath("$.activeDaysCount").value(3))
                .andExpect(jsonPath("$.averageClarity").value(4.5))
                .andExpect(jsonPath("$.previousWeekTotalEntries").value(1))
                .andExpect(jsonPath("$.entriesDelta").value(1))
                .andExpect(jsonPath("$.topSymbols[0].name").value("Oceano"))
                .andExpect(jsonPath("$.recurrences.length()").value(2));

        mockMvc.perform(get("/api/analytics/climate")
                        .param("month", "2026-12")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(0))
                .andExpect(jsonPath("$.activeDays").value(0));

        mockMvc.perform(get("/api/analytics/weekly-summary")
                        .param("weekStart", "2026-12-14")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(0))
                .andExpect(jsonPath("$.recurrences.length()").value(0));
    }

    @Test
    void deveRetornarConstelacaoCentradaDePrimeiroESegundoGrauComEntradasVinculadasEIsolamento() throws Exception {
        String tokenA = registerAndExtractToken("Constelacao A", "constelacao.a.t30@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Constelacao B", "constelacao.b.t30@oneiros.dev", "SenhaForte1");

        String categoryId = createAndExtractId(tokenA, "/api/symbol-categories", """
                {
                  "name": "Lugares"
                }
                """);
        String farolId = createAndExtractId(tokenA, "/api/symbols", """
                {
                  "categoryId": "%s",
                  "name": "Farol"
                }
                """.formatted(categoryId));
        String ponteId = createAndExtractId(tokenA, "/api/symbols", """
                {
                  "categoryId": "%s",
                  "name": "Ponte"
                }
                """.formatted(categoryId));
        String serenidadeId = createAndExtractId(tokenA, "/api/emotions", """
                {
                  "name": "Serenidade",
                  "colorHex": "#67C9B1",
                  "quadrant": "LOW_ENERGY_POSITIVE",
                  "glyph": "circle"
                }
                """);
        String noturnoId = createAndExtractId(tokenA, "/api/tags", """
                {
                  "name": "Noturno"
                }
                """);

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Farol e calma 1",
                  "entryType": "DREAM",
                  "entryStatus": "PUBLISHED",
                  "occurredAt": "2026-12-10",
                  "rawNarrative": "Farol iluminado sobre a água.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"]
                }
                """.formatted(farolId, serenidadeId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Farol e calma 2",
                  "entryType": "DREAM",
                  "entryStatus": "PUBLISHED",
                  "occurredAt": "2026-12-12",
                  "rawNarrative": "Outro registro no farol.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"]
                }
                """.formatted(farolId, serenidadeId));

        createAndExtractId(tokenA, "/api/entries", """
                {
                  "title": "Ponte noturna serena",
                  "entryType": "DREAM",
                  "entryStatus": "PUBLISHED",
                  "occurredAt": "2026-12-14",
                  "rawNarrative": "Atravessava uma ponte sob o céu calmo.",
                  "symbolIds": ["%s"],
                  "emotionIds": ["%s"],
                  "tagIds": ["%s"]
                }
                """.formatted(ponteId, serenidadeId, noturnoId));

        mockMvc.perform(get("/api/analytics/graph")
                        .param("centerType", "SYMBOL")
                        .param("centerId", farolId)
                        .param("depth", "1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.center.referenceId").value(farolId))
                .andExpect(jsonPath("$.center.degree").value(0))
                .andExpect(jsonPath("$.nodes.length()").value(2))
                .andExpect(jsonPath("$.nodes[1].label").value("Serenidade"))
                .andExpect(jsonPath("$.nodes[1].degree").value(1))
                .andExpect(jsonPath("$.nodes[1].glyph").value("circle"))
                .andExpect(jsonPath("$.edges.length()").value(1))
                .andExpect(jsonPath("$.edges[0].weight").value(2));

        mockMvc.perform(get("/api/analytics/graph")
                        .param("centerType", "SYMBOL")
                        .param("centerId", farolId)
                        .param("depth", "2")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes.length()").value(4))
                .andExpect(jsonPath("$.nodes[2].degree").value(2))
                .andExpect(jsonPath("$.nodes[3].degree").value(2));

        mockMvc.perform(get("/api/analytics/graph")
                        .param("centerType", "SYMBOL")
                        .param("centerId", farolId)
                        .param("depth", "1")
                        .param("minFrequency", "3")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.center.referenceId").value(farolId))
                .andExpect(jsonPath("$.nodes.length()").value(1))
                .andExpect(jsonPath("$.edges.length()").value(0));

        mockMvc.perform(get("/api/analytics/graph/entries")
                        .param("nodeType", "SYMBOL")
                        .param("nodeId", farolId)
                        .param("connectedNodeType", "EMOTION")
                        .param("connectedNodeId", serenidadeId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Farol e calma 2"))
                .andExpect(jsonPath("$[1].title").value("Farol e calma 1"));

        mockMvc.perform(get("/api/analytics/graph")
                        .param("centerType", "SYMBOL")
                        .param("centerId", farolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/analytics/graph")
                        .param("depth", "3")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.depth").isNotEmpty());
    }

    private String createAndExtractId(String token, String path, String body) throws Exception {
        MvcResult result = mockMvc.perform(post(path)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("id").asString();
    }

    private String registerAndExtractToken(String name, String email, String password) throws Exception {
        String payload = """
                {
                  "name": "%s",
                  "email": "%s",
                  "password": "%s",
                  "preferredLanguage": "pt-BR"
                }
                """.formatted(name, email, password);

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
