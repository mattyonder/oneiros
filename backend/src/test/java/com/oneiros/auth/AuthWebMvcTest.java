package com.oneiros.auth;

import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.oneiros.common.config.LocaleConfig;
import com.oneiros.common.exception.GlobalExceptionHandler;
import com.oneiros.common.exception.InvalidRefreshTokenException;
import com.oneiros.security.AuthenticatedUser;
import com.oneiros.security.JwtAuthenticationFilter;
import com.oneiros.security.JwtService;
import com.oneiros.security.RestAuthenticationEntryPoint;
import com.oneiros.security.SecurityConfig;
import com.oneiros.user.UserRepository;
import jakarta.servlet.http.Cookie;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AuthController.class)
@Import({
        GlobalExceptionHandler.class,
        LocaleConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class
})
class AuthWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void deveEmitirCookieHttpOnlyNoLoginERegistro() throws Exception {
        AuthResponse response = sampleAuthResponse("access-token-1", "refresh-token-1");

        when(authService.login(any(LoginRequest.class), eq("OneirosWeb/2.0"))).thenReturn(response);

        mockMvc.perform(post("/api/auth/login")
                        .header(HttpHeaders.USER_AGENT, "OneirosWeb/2.0")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "mateus@oneiros.dev",
                                  "password": "StrongPassword1"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(header().string(
                        HttpHeaders.SET_COOKIE,
                        allOf(
                                containsString("oneiros_refresh_token=refresh-token-1"),
                                containsString("HttpOnly"),
                                containsString("Path=/api/auth"),
                                containsString("SameSite=Lax"),
                                containsString("Max-Age=2592000")
                        )
                ))
                .andExpect(jsonPath("$.token").value("access-token-1"))
                .andExpect(jsonPath("$.refreshToken").value("refresh-token-1"))
                .andExpect(jsonPath("$.refreshExpiresIn").value(2592000));
    }

    @Test
    void deveRenovarSessaoViaCookieHttpOnlyOuCorpoMobile() throws Exception {
        AuthResponse webRotated = sampleAuthResponse("web-access-2", "web-refresh-2");
        AuthResponse mobileRotated = sampleAuthResponse("mobile-access-2", "mobile-refresh-2");

        when(authService.refresh("web-refresh-1", null, "Mozilla/5.0")).thenReturn(webRotated);
        when(authService.refresh("mobile-refresh-1", "Capacitor Android", null)).thenReturn(mobileRotated);

        mockMvc.perform(post("/api/auth/refresh")
                        .header(HttpHeaders.USER_AGENT, "Mozilla/5.0")
                        .cookie(new Cookie("oneiros_refresh_token", "web-refresh-1")))
                .andExpect(status().isOk())
                .andExpect(header().string(
                        HttpHeaders.SET_COOKIE,
                        allOf(
                                containsString("oneiros_refresh_token=web-refresh-2"),
                                containsString("HttpOnly"),
                                containsString("Path=/api/auth")
                        )
                ))
                .andExpect(jsonPath("$.token").value("web-access-2"))
                .andExpect(jsonPath("$.refreshToken").value("web-refresh-2"));

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refreshToken": "mobile-refresh-1",
                                  "deviceInfo": "Capacitor Android"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("mobile-access-2"))
                .andExpect(jsonPath("$.refreshToken").value("mobile-refresh-2"));
    }

    @Test
    void deveRetornarMensagensBilinguesQuandoRefreshFalhar() throws Exception {
        when(authService.refresh("reused-token", null, null))
                .thenThrow(new InvalidRefreshTokenException("auth.error.refreshTokenReused"));

        mockMvc.perform(post("/api/auth/refresh")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .cookie(new Cookie("oneiros_refresh_token", "reused-token")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message")
                        .value("Reutilização de token detectada. Todas as sessões foram revogadas por segurança."));

        mockMvc.perform(post("/api/auth/refresh")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .cookie(new Cookie("oneiros_refresh_token", "reused-token")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message")
                        .value("Token reuse detected. All sessions have been revoked for security."));
    }

    @Test
    void deveRevogarTokenELimparCookieNoLogout() throws Exception {
        mockMvc.perform(post("/api/auth/logout")
                        .cookie(new Cookie("oneiros_refresh_token", "active-cookie-token")))
                .andExpect(status().isNoContent())
                .andExpect(header().string(
                        HttpHeaders.SET_COOKIE,
                        allOf(
                                containsString("oneiros_refresh_token="),
                                containsString("Max-Age=0"),
                                containsString("HttpOnly"),
                                containsString("Path=/api/auth")
                        )
                ));

        verify(authService).logout("active-cookie-token");

        mockMvc.perform(post("/api/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "refreshToken": "mobile-body-token"
                                }
                                """))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));

        verify(authService).logout("mobile-body-token");
    }

    @Test
    void deveExigirAutenticacaoNoLogoutAllELimparCookieQuandoAutenticado() throws Exception {
        mockMvc.perform(post("/api/auth/logout-all"))
                .andExpect(status().isUnauthorized());

        UUID userId = UUID.randomUUID();
        AuthenticatedUser user = new AuthenticatedUser(userId, "mateus@oneiros.dev", "Mateus", "pt-BR");
        when(jwtService.extractUser("valid-jwt-logout-all")).thenReturn(Optional.of(user));

        mockMvc.perform(post("/api/auth/logout-all")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer valid-jwt-logout-all"))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("Max-Age=0")));

        verify(authService).logoutAll(userId);
    }

    private AuthResponse sampleAuthResponse(String token, String refreshToken) {
        return new AuthResponse(
                token,
                refreshToken,
                "Bearer",
                900L,
                2592000L,
                new AuthUserResponse(UUID.randomUUID(), "Mateus", "mateus@oneiros.dev", "pt-BR")
        );
    }
}
