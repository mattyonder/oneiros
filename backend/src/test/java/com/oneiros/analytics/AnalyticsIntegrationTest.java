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
                  "language": "PT",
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
                  "language": "PT",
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
                  "language": "PT",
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
