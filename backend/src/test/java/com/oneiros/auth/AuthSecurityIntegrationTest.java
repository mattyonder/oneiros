package com.oneiros.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Test
    void deveBloquearAcessoARotaProtegidaSemToken() throws Exception {
        mockMvc.perform(get("/api/entries").header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Autenticação obrigatória para acessar este recurso."));
    }

    @Test
    void deveBloquearAcessoARotaProtegidaComTokenInvalido() throws Exception {
        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication is required to access this resource."));
    }

    @Test
    void deveValidarCamposNoRegistroRespeitandoAcceptLanguage() throws Exception {
        String invalidPayload = """
                {
                  "name": "",
                  "email": "invalid-email",
                  "password": "weak"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome é obrigatório."))
                .andExpect(jsonPath("$.fieldErrors.email").value("Informe um e-mail válido."))
                .andExpect(jsonPath("$.fieldErrors.password").isNotEmpty());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .content(invalidPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("Name is required."))
                .andExpect(jsonPath("$.fieldErrors.email").value("Please provide a valid email address."))
                .andExpect(jsonPath("$.fieldErrors.password").isNotEmpty());
    }

    @Test
    void deveRegistrarAutenticarEAceitarTokenEmRotaProtegida() throws Exception {
        String registerPayload = """
                {
                  "name": "Mateus Santos",
                  "email": "mateus.t03@oneiros.dev",
                  "password": "StrongPassword1",
                  "preferredLanguage": "pt-BR"
                }
                """;

        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.email").value("mateus.t03@oneiros.dev"))
                .andExpect(jsonPath("$.user.preferredLanguage").value("pt-BR"))
                .andReturn();

        String duplicateUpperEmailPayload = """
                {
                  "name": "Mateus Santos",
                  "email": "MATEUS.T03@ONEIROS.DEV",
                  "password": "StrongPassword1",
                  "preferredLanguage": "pt-BR"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(duplicateUpperEmailPayload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        String loginPayload = """
                {
                  "email": "Mateus.T03@Oneiros.dev",
                  "password": "StrongPassword1"
                }
                """;

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andReturn();

        String wrongPasswordPayload = """
                {
                  "email": "mateus.t03@oneiros.dev",
                  "password": "WrongPassword1"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongPasswordPayload))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        JsonNode registerJson = objectMapper.readTree(registerResult.getResponse().getContentAsString());
        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String token = loginJson.get("token").asString();

        assertThat(registerJson.get("token").asString()).isNotBlank();
        assertThat(token).isNotBlank();

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());
    }

    @Test
    void deveExecutarFluxoCompletoDeRefreshTokenRotacaoReutilizacaoELogout() throws Exception {
        MvcResult registerResult = mockMvc.perform(post("/api/auth/register")
                        .header(HttpHeaders.USER_AGENT, "Chrome Web Client")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Sessao V2",
                                  "email": "sessao.t19@oneiros.dev",
                                  "password": "StrongPassword1",
                                  "preferredLanguage": "pt-BR"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string(
                        HttpHeaders.SET_COOKIE,
                        allOf(
                                containsString("oneiros_refresh_token="),
                                containsString("HttpOnly"),
                                containsString("Path=/api/auth"),
                                containsString("SameSite=Lax")
                        )
                ))
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();

        JsonNode registerJson = objectMapper.readTree(registerResult.getResponse().getContentAsString());
        UUID userId = UUID.fromString(registerJson.get("user").get("id").asString());
        String firstRefreshToken = registerJson.get("refreshToken").asString();

        List<RefreshToken> persistedAfterRegister = refreshTokenRepository.findAllByUserId(userId);
        assertThat(persistedAfterRegister).hasSize(1);
        assertThat(persistedAfterRegister.getFirst().getTokenHash())
                .isEqualTo(RefreshTokenHasher.sha256Hex(firstRefreshToken))
                .isNotEqualTo(firstRefreshToken);
        assertThat(persistedAfterRegister.getFirst().getDeviceInfo()).isEqualTo("Chrome Web Client");

        MvcResult webRefreshResult = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(new Cookie("oneiros_refresh_token", firstRefreshToken)))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("oneiros_refresh_token=")))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();

        JsonNode webRefreshJson = objectMapper.readTree(webRefreshResult.getResponse().getContentAsString());
        String secondRefreshToken = webRefreshJson.get("refreshToken").asString();
        assertThat(secondRefreshToken).isNotEqualTo(firstRefreshToken);

        RefreshToken oldTokenEntity = refreshTokenRepository
                .findByTokenHash(RefreshTokenHasher.sha256Hex(firstRefreshToken))
                .orElseThrow();
        assertThat(oldTokenEntity.isRevoked()).isTrue();

        MvcResult mobileLoginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "sessao.t19@oneiros.dev",
                                  "password": "StrongPassword1",
                                  "deviceInfo": "Oneiros Mobile iOS"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode mobileLoginJson = objectMapper.readTree(mobileLoginResult.getResponse().getContentAsString());
        String mobileRefreshToken = mobileLoginJson.get("refreshToken").asString();

        MvcResult mobileRefreshResult = mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refreshToken": "%s"
                                }
                                """.formatted(mobileRefreshToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();

        String rotatedMobileRefreshToken = objectMapper
                .readTree(mobileRefreshResult.getResponse().getContentAsString())
                .get("refreshToken")
                .asString();
        assertThat(rotatedMobileRefreshToken).isNotEqualTo(mobileRefreshToken);

        mockMvc.perform(post("/api/auth/refresh")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .cookie(new Cookie("oneiros_refresh_token", firstRefreshToken)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message")
                        .value("Reutilização de token detectada. Todas as sessões foram revogadas por segurança."));

        List<RefreshToken> allTokensAfterReuse = refreshTokenRepository.findAllByUserId(userId);
        assertThat(allTokensAfterReuse).allMatch(RefreshToken::isRevoked);

        mockMvc.perform(post("/api/auth/refresh")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refreshToken": "%s"
                                }
                                """.formatted(rotatedMobileRefreshToken)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message")
                        .value("Token reuse detected. All sessions have been revoked for security."));

        MvcResult freshLoginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "sessao.t19@oneiros.dev",
                                  "password": "StrongPassword1",
                                  "deviceInfo": "Logout Session"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode freshLoginJson = objectMapper.readTree(freshLoginResult.getResponse().getContentAsString());
        String freshAccessToken = freshLoginJson.get("token").asString();
        String freshRefreshToken = freshLoginJson.get("refreshToken").asString();

        mockMvc.perform(post("/api/auth/logout")
                        .cookie(new Cookie("oneiros_refresh_token", freshRefreshToken)))
                .andExpect(status().isNoContent())
                .andExpect(header().string(
                        HttpHeaders.SET_COOKIE,
                        allOf(containsString("oneiros_refresh_token="), containsString("Max-Age=0"))
                ));

        RefreshToken loggedOutToken = refreshTokenRepository
                .findByTokenHash(RefreshTokenHasher.sha256Hex(freshRefreshToken))
                .orElseThrow();
        assertThat(loggedOutToken.isRevoked()).isTrue();

        MvcResult anotherLoginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "sessao.t19@oneiros.dev",
                                  "password": "StrongPassword1"
                                }
                                """))
                .andExpect(status().isOk())
                .andReturn();

        String anotherRefreshToken = objectMapper
                .readTree(anotherLoginResult.getResponse().getContentAsString())
                .get("refreshToken")
                .asString();

        mockMvc.perform(post("/api/auth/logout-all")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + freshAccessToken))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));

        RefreshToken revokedByLogoutAll = refreshTokenRepository
                .findByTokenHash(RefreshTokenHasher.sha256Hex(anotherRefreshToken))
                .orElseThrow();
        assertThat(revokedByLogoutAll.isRevoked()).isTrue();
    }
}
