package com.oneiros.analytics;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.oneiros.common.config.LocaleConfig;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.GlobalExceptionHandler;
import com.oneiros.security.AuthenticatedUser;
import com.oneiros.security.JwtAuthenticationFilter;
import com.oneiros.security.JwtService;
import com.oneiros.security.RestAuthenticationEntryPoint;
import com.oneiros.security.SecurityConfig;
import com.oneiros.user.UserRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = AnalyticsController.class)
@Import({
        GlobalExceptionHandler.class,
        LocaleConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class
})
class AnalyticsWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AnalyticsService analyticsService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void deveBloquearEndpointsDeAnalyticsSemToken() throws Exception {
        mockMvc.perform(get("/api/analytics/summary"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/analytics/graph"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveRetornarResumoEGrafoComFiltrosDePeriodo() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-analytics");
        UUID symbolId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        AnalyticsFilter expectedFilter = new AnalyticsFilter(
                LocalDate.of(2026, 1, 1),
                LocalDate.of(2026, 12, 31),
                TimelinePeriod.WEEK
        );

        AnalyticsSummaryResponse summaryResponse = new AnalyticsSummaryResponse(
                5,
                3,
                2,
                60.0,
                40.0,
                List.of(new RankingItemResponse(symbolId, "Mar", 3, null, "Natureza")),
                List.of(new RankingItemResponse(emotionId, "Calma", 2, "#38BDF8", null)),
                List.of(),
                TimelinePeriod.WEEK,
                List.of(new TimelinePointResponse(LocalDate.of(2026, 12, 7), 5, 3, 2))
        );

        CooccurrenceGraphResponse graphResponse = new CooccurrenceGraphResponse(
                List.of(
                        new GraphNodeResponse(symbolId, "Mar", GraphNodeType.SYMBOL, 3, null, "Natureza"),
                        new GraphNodeResponse(emotionId, "Calma", GraphNodeType.EMOTION, 2, "#38BDF8", null)
                ),
                List.of(new GraphEdgeResponse(symbolId, emotionId, 2))
        );

        when(analyticsService.getSummary(user.id(), expectedFilter)).thenReturn(summaryResponse);
        when(analyticsService.getGraph(
                user.id(),
                new AnalyticsFilter(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31), null)
        )).thenReturn(graphResponse);

        mockMvc.perform(get("/api/analytics/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-analytics")
                        .param("startDate", "2026-01-01")
                        .param("endDate", "2026-12-31")
                        .param("period", "WEEK"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEntries").value(5))
                .andExpect(jsonPath("$.dreamCount").value(3))
                .andExpect(jsonPath("$.reflectionCount").value(2))
                .andExpect(jsonPath("$.dreamPercentage").value(60.0))
                .andExpect(jsonPath("$.topSymbols[0].name").value("Mar"))
                .andExpect(jsonPath("$.topEmotions[0].colorHex").value("#38BDF8"))
                .andExpect(jsonPath("$.timelinePeriod").value("WEEK"))
                .andExpect(jsonPath("$.timeline[0].periodStart").value("2026-12-07"));

        mockMvc.perform(get("/api/analytics/graph")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-analytics")
                        .param("startDate", "2026-01-01")
                        .param("endDate", "2026-12-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nodes.length()").value(2))
                .andExpect(jsonPath("$.nodes[0].nodeType").value("SYMBOL"))
                .andExpect(jsonPath("$.edges.length()").value(1))
                .andExpect(jsonPath("$.edges[0].sharedEntriesCount").value(2));
    }

    @Test
    void deveRetornarBadRequestParaIntervaloDeDatasInvalidoEmPortuguesEIngles() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-analytics-err");

        when(analyticsService.getSummary(eq(user.id()), any(AnalyticsFilter.class)))
                .thenThrow(new FieldValidationException("startDate", "entry.error.invalidDateRange"));

        mockMvc.perform(get("/api/analytics/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-analytics-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .param("startDate", "2026-12-31")
                        .param("endDate", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.startDate")
                        .value("A data inicial não pode ser posterior à data final."));

        mockMvc.perform(get("/api/analytics/graph")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-analytics-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .param("startDate", "invalid-date"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.startDate").isNotEmpty());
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
