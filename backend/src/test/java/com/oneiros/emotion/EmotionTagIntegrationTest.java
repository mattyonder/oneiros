package com.oneiros.emotion;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
class EmotionTagIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveExecutarCrudCompletoDeEmocoesETagsComCorPadraoEUnicidade() throws Exception {
        String token = registerAndExtractToken("Usuario Um", "emocoes.t06@oneiros.dev", "SenhaForte1");

        MvcResult createEmotionResult = mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Serenidade"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Serenidade"))
                .andExpect(jsonPath("$.colorHex").value("#64748B"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn();

        String emotionId = objectMapper.readTree(createEmotionResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "serenidade",
                                  "colorHex": "#38BDF8"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Já existe uma emoção com este nome."));

        mockMvc.perform(put("/api/emotions/" + emotionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Serenidade Profunda",
                                  "colorHex": "#38bdf8"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Serenidade Profunda"))
                .andExpect(jsonPath("$.colorHex").value("#38BDF8"));

        mockMvc.perform(delete("/api/emotions/" + emotionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());

        MvcResult createTagResult = mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Infância"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Infância"))
                .andReturn();

        String tagId = objectMapper.readTree(createTagResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "infância"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("A tag with this name already exists."));

        mockMvc.perform(put("/api/tags/" + tagId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Memórias de Infância"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Memórias de Infância"));

        mockMvc.perform(delete("/api/tags/" + tagId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveGarantirIsolamentoEntreContasEPermitirMesmosNomesEmUsuariosDistintos() throws Exception {
        String tokenA = registerAndExtractToken("Usuario A", "isolamento.a.t06@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Usuario B", "isolamento.b.t06@oneiros.dev", "SenhaForte1");

        MvcResult emotionAResult = mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Assombro",
                                  "colorHex": "#6366F1"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String emotionAId = objectMapper.readTree(emotionAResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        MvcResult tagAResult = mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Labirinto"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String tagAId = objectMapper.readTree(tagAResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(get("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/emotions/" + emotionAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/emotions/" + emotionAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/tags/" + tagAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/tags/" + tagAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Assombro"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.colorHex").value("#64748B"));

        mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Labirinto"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Labirinto"));
    }

    @Test
    void devePersistirQuadranteGlifoEImportarPresetsSemSobrescreverExistentes() throws Exception {
        String token = registerAndExtractToken("Usuario Presets", "presets.t20@oneiros.dev", "SenhaForte1");

        MvcResult created = mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Êxtase / Assombro",
                                  "colorHex": "#112233",
                                  "quadrant": "HIGH_ENERGY_POSITIVE",
                                  "glyph": "star"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.quadrant").value("HIGH_ENERGY_POSITIVE"))
                .andExpect(jsonPath("$.glyph").value("star"))
                .andExpect(jsonPath("$.colorHex").value("#112233"))
                .andReturn();

        String emotionId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asString();

        mockMvc.perform(get("/api/emotions/presets")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8))
                .andExpect(jsonPath("$[6].name").value("Serenity / Peace"))
                .andExpect(jsonPath("$[6].glyph").value("circle"))
                .andExpect(jsonPath("$[6].colorHex").value("#67C9B1"));

        mockMvc.perform(post("/api/emotions/presets/import")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(7));

        mockMvc.perform(get("/api/emotions/" + emotionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.colorHex").value("#112233"));

        mockMvc.perform(get("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("quadrant", "LOW_ENERGY_POSITIVE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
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
