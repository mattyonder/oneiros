package com.oneiros.entry;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.oneiros.common.config.LocaleConfig;
import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.EntryNotFoundException;
import com.oneiros.common.exception.EntryVersionConflictException;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.GlobalExceptionHandler;
import com.oneiros.common.exception.SymbolNotFoundException;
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

@WebMvcTest(controllers = EntryController.class)
@Import({
        GlobalExceptionHandler.class,
        LocaleConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class
})
class EntryWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EntryService entryService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void deveRetornarUnauthorizedSemToken() throws Exception {
        mockMvc.perform(get("/api/entries"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveValidarEntradasObrigatoriasEFaixaDeClarezaEmPortuguesEIngles() throws Exception {
        mockAuthenticatedUser("token-entry-val");

        String oversizedTitle = "a".repeat(201);

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "clarityLevel": 6,
                                  "rawNarrative": ""
                                }
                                """.formatted(oversizedTitle)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.title").value("O título da entrada deve ter no máximo 200 caracteres."))
                .andExpect(jsonPath("$.fieldErrors.entryType").value("O tipo da entrada é obrigatório."))
                .andExpect(jsonPath("$.fieldErrors.occurredAt").value("A data do ocorrido é obrigatória."))
                .andExpect(jsonPath("$.fieldErrors.rawNarrative").value("O relato descritivo é obrigatório."))
                .andExpect(jsonPath("$.fieldErrors.clarityLevel").value("O nível de clareza deve estar entre 1 e 5."));

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Dream",
                                  "entryType": "DREAM",
                                  "clarityLevel": 0,
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Narrative"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.clarityLevel").value("Clarity level must be between 1 and 5."));
    }

    @Test
    void deveExecutarFluxoHttpCompletoDeEntradasEAssociacoesLivres() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-entry-crud");
        UUID entryId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        EntryResponse response = new EntryResponse(
                entryId,
                "Sonho da ponte",
                EntryType.DREAM,
                DreamSubtype.LUCID,
                5,
                EntryStatus.PUBLISHED,
                0L,
                LocalDate.of(2026, 12, 12),
                "Atravessava uma ponte suspensa sobre a neblina.",
                "Lembra uma decisão recente.",
                List.of(new EntrySymbolResponse(UUID.randomUUID(), UUID.randomUUID(), "Lugares", "Ponte")),
                List.of(new EntryEmotionResponse(UUID.randomUUID(), "Calma", "#64748B")),
                List.of(new EntryTagResponse(UUID.randomUUID(), "Travessia")),
                now,
                now
        );

        PageResponse<EntryResponse> pageResponse = new PageResponse<>(
                List.of(response),
                0,
                20,
                1,
                1,
                true,
                true
        );

        Pageable defaultPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "occurredAt"));

        when(entryService.create(eq(user.id()), any(EntryRequest.class))).thenReturn(response);
        when(entryService.search(user.id(), EntryFilter.empty(), defaultPageable)).thenReturn(pageResponse);
        when(entryService.getById(user.id(), entryId)).thenReturn(response);
        when(entryService.update(eq(user.id()), eq(entryId), any(EntryRequest.class))).thenReturn(response);
        when(entryService.updateFreeAssociations(
                eq(user.id()),
                eq(entryId),
                any(UpdateFreeAssociationsRequest.class)
        )).thenReturn(response);

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Sonho da ponte",
                                  "entryType": "DREAM",
                                  "dreamSubtype": "LUCID",
                                  "clarityLevel": 5,
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Atravessava uma ponte suspensa sobre a neblina.",
                                  "freeAssociations": "Lembra uma decisão recente."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(entryId.toString()))
                .andExpect(jsonPath("$.rawNarrative").value("Atravessava uma ponte suspensa sobre a neblina."))
                .andExpect(jsonPath("$.freeAssociations").value("Lembra uma decisão recente."));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-crud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Sonho da ponte"))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.totalPages").value(1));

        mockMvc.perform(get("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-crud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(entryId.toString()));

        mockMvc.perform(put("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Sonho da ponte",
                                  "entryType": "DREAM",
                                  "dreamSubtype": "LUCID",
                                  "clarityLevel": 5,
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Atravessava uma ponte suspensa sobre a neblina.",
                                  "freeAssociations": "Lembra uma decisão recente."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(entryId.toString()));

        mockMvc.perform(patch("/api/entries/" + entryId + "/free-associations")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "freeAssociations": "Lembra uma decisão recente."
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.freeAssociations").value("Lembra uma decisão recente."));

        mockMvc.perform(delete("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-crud"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveRetornarErrosDeRegraDeDominioENotFoundBilingues() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-entry-err");
        UUID entryId = UUID.randomUUID();

        when(entryService.create(eq(user.id()), any(EntryRequest.class)))
                .thenThrow(new FieldValidationException("dreamSubtype", "entry.error.dreamSubtypeOnlyForDream"))
                .thenThrow(new SymbolNotFoundException());
        when(entryService.getById(user.id(), entryId))
                .thenThrow(new EntryNotFoundException());

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Reflexão",
                                  "entryType": "REFLECTION",
                                  "dreamSubtype": "COMMON",
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Relato"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.dreamSubtype")
                        .value("O subtipo de sonho só pode ser informado quando o tipo da entrada for DREAM."));

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Dream",
                                  "entryType": "DREAM",
                                  "occurredAt": "2026-12-12",
                                  "rawNarrative": "Narrative",
                                  "symbolIds": ["%s"]
                                }
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Symbol not found."));

        mockMvc.perform(get("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Entry not found."));
    }

    @Test
    void deveRepassarFiltrosCombinadosEPaginacaoNaListagemDeEntradas() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-entry-filter");
        UUID symbolId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        EntryFilter expectedFilter = new EntryFilter(
                "oceano",
                EntryType.DREAM,
                DreamSubtype.LUCID,
                symbolId,
                categoryId,
                emotionId,
                tagId,
                LocalDate.of(2026, 1, 1),
                LocalDate.of(2026, 12, 31)
        );
        Pageable expectedPageable = PageRequest.of(2, 15, Sort.by(Sort.Direction.ASC, "occurredAt"));
        PageResponse<EntryResponse> emptyPage = new PageResponse<>(List.of(), 2, 15, 0, 0, false, true);

        when(entryService.search(user.id(), expectedFilter, expectedPageable)).thenReturn(emptyPage);

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-filter")
                        .param("query", "oceano")
                        .param("entryType", "DREAM")
                        .param("dreamSubtype", "LUCID")
                        .param("symbolId", symbolId.toString())
                        .param("categoryId", categoryId.toString())
                        .param("emotionId", emotionId.toString())
                        .param("tagId", tagId.toString())
                        .param("startDate", "2026-01-01")
                        .param("endDate", "2026-12-31")
                        .param("page", "2")
                        .param("size", "15")
                        .param("sort", "occurredAt,asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.page").value(2))
                .andExpect(jsonPath("$.size").value(15));
    }

    @Test
    void deveRetornarBadRequestQuandoIntervaloDeDatasOuPaginacaoForemInvalidos() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-entry-invalid-filter");

        when(entryService.search(eq(user.id()), any(EntryFilter.class), any(Pageable.class)))
                .thenThrow(new FieldValidationException("startDate", "entry.error.invalidDateRange"));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-invalid-filter")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .param("startDate", "2026-12-31")
                        .param("endDate", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.startDate")
                        .value("A data inicial não pode ser posterior à data final."));

        mockMvc.perform(get("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-invalid-filter")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .param("startDate", "data-invalida"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.startDate").isNotEmpty());
    }

    @Test
    void deveRetornarConflictBilingueQuandoVersaoDaEntradaDivergir() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-entry-conflict");
        UUID entryId = UUID.randomUUID();

        when(entryService.patch(eq(user.id()), eq(entryId), any(PatchEntryRequest.class)))
                .thenThrow(new EntryVersionConflictException());

        mockMvc.perform(patch("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-conflict")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "entryStatus": "PUBLISHED",
                                  "version": 0
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("A entrada foi alterada por outra sessão. Recarregue os dados e tente novamente."));

        mockMvc.perform(patch("/api/entries/" + entryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-conflict")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "entryStatus": "PUBLISHED",
                                  "version": 0
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("This entry was modified by another session. Reload the latest data and try again."));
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
