package com.oneiros.recalllog;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
class RecallLogIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveRegistrarListarFiltrarExcluirEgarantirIsolamentoDeRecallLogs() throws Exception {
        String tokenA = registerAndExtractToken("Usuario A", "recall.a.t20@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Usuario B", "recall.b.t20@oneiros.dev", "SenhaForte1");

        MvcResult firstResult = mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-18"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.loggedDate").value("2026-12-18"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn();

        String firstLogId = objectMapper.readTree(firstResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-20"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.loggedDate").value("2026-12-20"));

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-18"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Já existe um registro de dia sem lembrança para esta data."));

        mockMvc.perform(get("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .param("startDate", "2026-12-18")
                        .param("endDate", "2026-12-20"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].loggedDate").value("2026-12-20"))
                .andExpect(jsonPath("$.content[1].loggedDate").value("2026-12-18"));

        mockMvc.perform(get("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(delete("/api/recall-logs/" + firstLogId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-18"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.loggedDate").value("2026-12-18"));

        mockMvc.perform(delete("/api/recall-logs/" + firstLogId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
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
