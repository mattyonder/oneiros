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
import com.oneiros.common.exception.EntryNotFoundException;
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

        mockMvc.perform(post("/api/entries")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-entry-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "   ",
                                  "clarityLevel": 6,
                                  "rawNarrative": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.title").value("O título da entrada é obrigatório."))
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
                EntryLanguage.PT,
                LocalDate.of(2026, 12, 12),
                "Atravessava uma ponte suspensa sobre a neblina.",
                "Lembra uma decisão recente.",
                List.of(new EntrySymbolResponse(UUID.randomUUID(), UUID.randomUUID(), "Lugares", "Ponte")),
                List.of(new EntryEmotionResponse(UUID.randomUUID(), "Calma", "#64748B")),
                List.of(new EntryTagResponse(UUID.randomUUID(), "Travessia")),
                now,
                now
        );

        when(entryService.create(eq(user.id()), any(EntryRequest.class))).thenReturn(response);
        when(entryService.list(user.id())).thenReturn(List.of(response));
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
                                  "language": "PT",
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
                .andExpect(jsonPath("$[0].title").value("Sonho da ponte"));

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
                                  "language": "PT",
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
