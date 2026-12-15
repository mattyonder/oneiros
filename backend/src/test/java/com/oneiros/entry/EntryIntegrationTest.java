package com.oneiros.entry;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
class EntryIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveExecutarCrudDeEntradasComVinculosIsoladosESeparacaoDeAssociacoesLivres() throws Exception {
        String tokenA = registerAndExtractToken("Usuario A", "entries.a.t07@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Usuario B", "entries.b.t07@oneiros.dev", "SenhaForte1");

        String categoryId = createAndExtractId(
                tokenA,
                "/api/symbol-categories",
                """
                        {
                          "name": "Natureza"
                        }
                        """
        );
        String symbolId = createAndExtractId(
                tokenA,
                "/api/symbols",
                """
                        {
                          "categoryId": "%s",
                          "name": "Rio"
                        }
                        """.formatted(categoryId)
        );
        String emotionId = createAndExtractId(
                tokenA,
                "/api/emotions",
                """
                        {
                          "name": "Serenidade",
                          "colorHex": "#38BDF8"
                        }
                        """
        );
        String tagId = createAndExtractId(
                tokenA,
                "/api/tags",
                """
                        {
                          "name": "Travessia"
                        }
                        """
        );

        MvcResult createEntryResult = mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Margem do rio",
                                  "entryType": "DREAM",
                                  "dreamSubtype": "LUCID",
                                  "clarityLevel": 4,
                                  "language": "PT",
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Caminhava pela margem de um rio silencioso.",
                                  "freeAssociations": "Associação inicial",
                                  "symbolIds": ["%s"],
                                  "emotionIds": ["%s"],
                                  "tagIds": ["%s"]
                                }
                                """.formatted(symbolId, emotionId, tagId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.entryType").value("DREAM"))
                .andExpect(jsonPath("$.dreamSubtype").value("LUCID"))
                .andExpect(jsonPath("$.clarityLevel").value(4))
                .andExpect(jsonPath("$.rawNarrative").value("Caminhava pela margem de um rio silencioso."))
                .andExpect(jsonPath("$.freeAssociations").value("Associação inicial"))
                .andExpect(jsonPath("$.symbols[0].name").value("Rio"))
                .andExpect(jsonPath("$.emotions[0].name").value("Serenidade"))
                .andExpect(jsonPath("$.tags[0].name").value("Travessia"))
                .andReturn();

        String entryId = objectMapper.readTree(createEntryResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(patch("/api/entries/" + entryId + "/free-associations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "freeAssociations": "Associação posterior mantendo relato bruto intacto."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rawNarrative").value("Caminhava pela margem de um rio silencioso."))
                .andExpect(jsonPath("$.freeAssociations")
                        .value("Associação posterior mantendo relato bruto intacto."));

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Tentativa com símbolo alheio",
                                  "entryType": "DREAM",
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Relato",
                                  "symbolIds": ["%s"]
                                }
                                """.formatted(symbolId)))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Reflexão sobre o rio",
                                  "entryType": "REFLECTION",
                                  "language": "PT",
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Reflexão descritiva.",
                                  "freeAssociations": "Nova nota.",
                                  "symbolIds": [],
                                  "emotionIds": [],
                                  "tagIds": []
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entryType").value("REFLECTION"))
                .andExpect(jsonPath("$.dreamSubtype").isEmpty())
                .andExpect(jsonPath("$.clarityLevel").isEmpty())
                .andExpect(jsonPath("$.symbols.length()").value(0));

        mockMvc.perform(delete("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk());
    }

    @Test
    void deveExecutarBuscaTextualBilingueComFiltrosCombinadosPaginacaoEOrdenacao() throws Exception {
        String tokenA = registerAndExtractToken("Busca A", "busca.a.t08@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Busca B", "busca.b.t08@oneiros.dev", "SenhaForte1");

        String categoryId = createAndExtractId(
                tokenA,
                "/api/symbol-categories",
                """
                        {
                          "name": "Natureza"
                        }
                        """
        );
        String symbolId = createAndExtractId(
                tokenA,
                "/api/symbols",
                """
                        {
                          "categoryId": "%s",
                          "name": "Floresta"
                        }
                        """.formatted(categoryId)
        );
        String emotionId = createAndExtractId(
                tokenA,
                "/api/emotions",
                """
                        {
                          "name": "Assombro",
                          "colorHex": "#6366F1"
                        }
                        """
        );
        String tagId = createAndExtractId(
                tokenA,
                "/api/tags",
                """
                        {
                          "name": "Noturno"
                        }
                        """
        );

        createAndExtractId(
                tokenA,
                "/api/entries",
                """
                        {
                          "title": "Caminhando pela floresta",
                          "entryType": "DREAM",
                          "dreamSubtype": "LUCID",
                          "clarityLevel": 5,
                          "language": "PT",
                          "occurredAt": "2026-12-10",
                          "rawNarrative": "Caminhava entre árvores altas sob neblina densa.",
                          "freeAssociations": "Sensação de amplitude.",
                          "symbolIds": ["%s"],
                          "emotionIds": ["%s"],
                          "tagIds": ["%s"]
                        }
                        """.formatted(symbolId, emotionId, tagId)
        );

        createAndExtractId(
                tokenA,
                "/api/entries",
                """
                        {
                          "title": "Walking near the shore",
                          "entryType": "REFLECTION",
                          "language": "EN",
                          "occurredAt": "2026-12-12",
                          "rawNarrative": "Reflecting on recurring walking images after waking up.",
                          "freeAssociations": "Calm morning notes."
                        }
                        """
        );

        createAndExtractId(
                tokenB,
                "/api/entries",
                """
                        {
                          "title": "Floresta de outro usuário",
                          "entryType": "DREAM",
                          "dreamSubtype": "LUCID",
                          "clarityLevel": 4,
                          "language": "PT",
                          "occurredAt": "2026-12-10",
                          "rawNarrative": "Caminhando em outra conta."
                        }
                        """
        );

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .param("query", "caminhar")
                        .param("entryType", "DREAM")
                        .param("dreamSubtype", "LUCID")
                        .param("symbolId", symbolId)
                        .param("categoryId", categoryId)
                        .param("emotionId", emotionId)
                        .param("tagId", tagId)
                        .param("startDate", "2026-12-01")
                        .param("endDate", "2026-12-15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Caminhando pela floresta"));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .param("query", "walked"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].title").value("Walking near the shore"));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .param("page", "0")
                        .param("size", "1")
                        .param("sort", "occurredAt,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content[0].title").value("Walking near the shore"));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .param("page", "0")
                        .param("size", "1")
                        .param("sort", "occurredAt,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Caminhando pela floresta"));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .param("query", "walked"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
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
