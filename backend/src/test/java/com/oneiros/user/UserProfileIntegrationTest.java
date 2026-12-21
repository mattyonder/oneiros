package com.oneiros.user;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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
class UserProfileIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void deveBloquearConsultaEAtualizacaoDePerfilSemToken() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(patch("/api/users/me")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Sem Token"
                                }
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveConsultarEAtualizarNomeIdiomaESenhaDoUsuarioAutenticado() throws Exception {
        String token = registerAndExtractToken("Mateus Perfil", "perfil.t04@oneiros.dev", "SenhaInicial1", "pt-BR");

        mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mateus Perfil"))
                .andExpect(jsonPath("$.email").value("perfil.t04@oneiros.dev"))
                .andExpect(jsonPath("$.preferredLanguage").value("pt-BR"))
                .andExpect(jsonPath("$.preferredTheme").value("NOCTURNE"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty());

        mockMvc.perform(patch("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Mateus Atualizado",
                                  "preferredLanguage": "en-US",
                                  "preferredTheme": "LIMINAR"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mateus Atualizado"))
                .andExpect(jsonPath("$.preferredLanguage").value("en-US"))
                .andExpect(jsonPath("$.preferredTheme").value("LIMINAR"));

        mockMvc.perform(get("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mateus Atualizado"))
                .andExpect(jsonPath("$.preferredLanguage").value("en-US"))
                .andExpect(jsonPath("$.preferredTheme").value("LIMINAR"));

        mockMvc.perform(patch("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "SenhaInicial1",
                                  "newPassword": "NovaSenhaForte2"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Mateus Atualizado"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "perfil.t04@oneiros.dev",
                                  "password": "SenhaInicial1"
                                }
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "perfil.t04@oneiros.dev",
                                  "password": "NovaSenhaForte2"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void deveValidarEntradasESenhaAtualNaAtualizacaoDePerfil() throws Exception {
        String token = registerAndExtractToken("Ana Teste", "validacao.t04@oneiros.dev", "SenhaInicial1", "pt-BR");

        mockMvc.perform(patch("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "   ",
                                  "preferredLanguage": "es-ES",
                                  "newPassword": "fraca"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome é obrigatório."))
                .andExpect(jsonPath("$.fieldErrors.preferredLanguage").value("O idioma preferido deve ser pt-BR ou en-US."))
                .andExpect(jsonPath("$.fieldErrors.newPassword").isNotEmpty());

        mockMvc.perform(patch("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "currentPassword": "WrongPassword1",
                                  "newPassword": "NovaSenhaForte2"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.currentPassword").value("Current password is incorrect."));
    }

    private String registerAndExtractToken(
            String name,
            String email,
            String password,
            String preferredLanguage
    ) throws Exception {
        String payload = """
                {
                  "name": "%s",
                  "email": "%s",
                  "password": "%s",
                  "preferredLanguage": "%s"
                }
                """.formatted(name, email, password, preferredLanguage);

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString()).get("token").asString();
    }
}
