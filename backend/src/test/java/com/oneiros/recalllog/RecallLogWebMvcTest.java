package com.oneiros.recalllog;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.oneiros.common.config.LocaleConfig;
import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.GlobalExceptionHandler;
import com.oneiros.common.exception.RecallLogAlreadyExistsException;
import com.oneiros.common.exception.RecallLogNotFoundException;
import com.oneiros.security.AuthenticatedUser;
import com.oneiros.security.JwtAuthenticationFilter;
import com.oneiros.security.JwtService;
import com.oneiros.security.RestAuthenticationEntryPoint;
import com.oneiros.security.SecurityConfig;
import com.oneiros.user.UserRepository;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = RecallLogController.class)
@Import({
        GlobalExceptionHandler.class,
        LocaleConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class
})
class RecallLogWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RecallLogService recallLogService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void deveRetornarUnauthorizedSemToken() throws Exception {
        mockMvc.perform(get("/api/recall-logs"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveExecutarOperacoesHttpDeRecallLogs() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-recall-crud");
        UUID logId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 21);
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        RecallLogResponse response = new RecallLogResponse(logId, date, now);
        Pageable defaultPageable = PageRequest.of(0, 31, Sort.by(Sort.Direction.DESC, "loggedDate"));
        PageResponse<RecallLogResponse> page = new PageResponse<>(List.of(response), 0, 31, 1, 1, true, true);

        when(recallLogService.create(eq(user.id()), eq(new RecallLogRequest(date)))).thenReturn(response);
        when(recallLogService.list(user.id(), RecallLogFilter.empty(), defaultPageable)).thenReturn(page);

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-recall-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "loggedDate": "2026-12-21"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(logId.toString()))
                .andExpect(jsonPath("$.loggedDate").value("2026-12-21"));

        mockMvc.perform(get("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-recall-crud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].loggedDate").value("2026-12-21"))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(delete("/api/recall-logs/" + logId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-recall-crud"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveRetornarMensagensBilinguesParaDuplicidadeENotFound() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-recall-err");
        UUID missingId = UUID.randomUUID();

        when(recallLogService.create(eq(user.id()), any()))
                .thenThrow(new RecallLogAlreadyExistsException());
        doThrow(new RecallLogNotFoundException()).when(recallLogService).delete(user.id(), missingId);

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-recall-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Já existe um registro de dia sem lembrança para esta data."));

        mockMvc.perform(post("/api/recall-logs")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-recall-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("A no-recall log already exists for this date."));

        mockMvc.perform(delete("/api/recall-logs/" + missingId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-recall-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("No-recall log not found."));
    }

    private AuthenticatedUser mockAuthenticatedUser(String token) {
        AuthenticatedUser user = new AuthenticatedUser(
                UUID.randomUUID(),
                "mateus@oneiros.dev",
                "Mateus",
                "pt-BR"
        );
        when(jwtService.extractUser(token)).thenReturn(Optional.of(user));
        return user;
    }
}
