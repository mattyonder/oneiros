package com.oneiros.symbol;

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
class SymbolTaxonomyIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveBloquearAcessoSemTokenAosEndpointsDeCategoriasESimbolos() throws Exception {
        mockMvc.perform(get("/api/symbol-categories"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/symbols"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveExecutarCrudCompletoDeCategoriasESimbolosComValidacaoEUnicidade() throws Exception {
        String token = registerAndExtractToken("Usuario Um", "taxonomy1.t05@oneiros.dev", "SenhaForte1");

        MvcResult createCategoryResult = mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Natureza",
                                  "description": "Elementos naturais recorrentes"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.name").value("Natureza"))
                .andExpect(jsonPath("$.description").value("Elementos naturais recorrentes"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andReturn();

        String categoryId = objectMapper.readTree(createCategoryResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "natureza"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Já existe uma categoria de símbolo com este nome."));

        mockMvc.perform(put("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Elementos Naturais",
                                  "description": "Água, vento e paisagens"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Elementos Naturais"))
                .andExpect(jsonPath("$.description").value("Água, vento e paisagens"));

        MvcResult createSymbolResult = mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Oceano",
                                  "personalNotes": "Costuma aparecer em sonhos de travessia."
                                }
                                """.formatted(categoryId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.categoryId").value(categoryId))
                .andExpect(jsonPath("$.categoryName").value("Elementos Naturais"))
                .andExpect(jsonPath("$.name").value("Oceano"))
                .andExpect(jsonPath("$.personalNotes").value("Costuma aparecer em sonhos de travessia."))
                .andReturn();

        String symbolId = objectMapper.readTree(createSymbolResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "oceano"
                                }
                                """.formatted(categoryId)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("A symbol with this name already exists."));

        mockMvc.perform(get("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .param("categoryId", categoryId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].name").value("Oceano"));

        mockMvc.perform(put("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Oceano Calmo",
                                  "personalNotes": "Nota atualizada livremente."
                                }
                                """.formatted(categoryId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Oceano Calmo"))
                .andExpect(jsonPath("$.personalNotes").value("Nota atualizada livremente."));

        mockMvc.perform(delete("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Não é possível remover a categoria pois existem símbolos vinculados a ela."));

        mockMvc.perform(delete("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveGarantirIsolamentoEntreContasEPermitirMesmoNomeEmUsuariosDistintos() throws Exception {
        String tokenA = registerAndExtractToken("Usuario A", "isolamento.a.t05@oneiros.dev", "SenhaForte1");
        String tokenB = registerAndExtractToken("Usuario B", "isolamento.b.t05@oneiros.dev", "SenhaForte1");

        MvcResult categoryAResult = mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Arquétipos"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        String categoryAId = objectMapper.readTree(categoryAResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        MvcResult symbolAResult = mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Espelho",
                                  "personalNotes": "Anotação privada do usuário A"
                                }
                                """.formatted(categoryAId)))
                .andExpect(status().isCreated())
                .andReturn();
        String symbolAId = objectMapper.readTree(symbolAResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(get("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/symbol-categories/" + categoryAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/symbol-categories/" + categoryAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Tentativa Externa"
                                }
                                """))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/symbol-categories/" + categoryAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Espelho"
                                }
                                """.formatted(categoryAId)))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/symbols/" + symbolAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/symbols/" + symbolAId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        MvcResult categoryBResult = mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Arquétipos"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Arquétipos"))
                .andReturn();
        String categoryBId = objectMapper.readTree(categoryBResult.getResponse().getContentAsString())
                .get("id")
                .asString();

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Espelho",
                                  "personalNotes": "Anotação própria do usuário B"
                                }
                                """.formatted(categoryBId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Espelho"))
                .andExpect(jsonPath("$.personalNotes").value("Anotação própria do usuário B"));
    }

    @Test
    void deveValidarEntradasObrigatoriasComBeanValidationBilingue() throws Exception {
        String token = registerAndExtractToken("Usuario Validacao", "validacao.t05@oneiros.dev", "SenhaForte1");

        mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "   "
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome da categoria é obrigatório."));

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.categoryId").value("Symbol category is required."))
                .andExpect(jsonPath("$.fieldErrors.name").value("Symbol name is required."));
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
