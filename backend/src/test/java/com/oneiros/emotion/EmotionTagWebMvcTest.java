package com.oneiros.emotion;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.oneiros.common.config.LocaleConfig;
import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.EmotionAlreadyExistsException;
import com.oneiros.common.exception.EmotionNotFoundException;
import com.oneiros.common.exception.GlobalExceptionHandler;
import com.oneiros.common.exception.TagAlreadyExistsException;
import com.oneiros.common.exception.TagNotFoundException;
import com.oneiros.security.AuthenticatedUser;
import com.oneiros.security.JwtAuthenticationFilter;
import com.oneiros.security.JwtService;
import com.oneiros.security.RestAuthenticationEntryPoint;
import com.oneiros.security.SecurityConfig;
import com.oneiros.tag.TagController;
import com.oneiros.tag.TagFilter;
import com.oneiros.tag.TagRequest;
import com.oneiros.tag.TagResponse;
import com.oneiros.tag.TagService;
import com.oneiros.user.UserRepository;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Locale;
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

@WebMvcTest(controllers = {EmotionController.class, TagController.class})
@Import({
        GlobalExceptionHandler.class,
        LocaleConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class
})
class EmotionTagWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private EmotionService emotionService;

    @MockitoBean
    private TagService tagService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void deveRetornarUnauthorizedSemToken() throws Exception {
        mockMvc.perform(get("/api/emotions"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/tags"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveValidarCamposDeEmocaoEFormatoHexadecimalEmPortuguesEIngles() throws Exception {
        mockAuthenticatedUser("token-emotion-val");

        mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-emotion-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "   ",
                                  "colorHex": "azul"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome da emoção é obrigatório."))
                .andExpect(jsonPath("$.fieldErrors.colorHex").value("A cor deve estar no formato hexadecimal #RRGGBB."));

        mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-emotion-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Joy",
                                  "colorHex": "#FFF"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.colorHex")
                        .value("Color must follow the hexadecimal #RRGGBB format."));
    }

    @Test
    void deveValidarCamposDeTagEmPortuguesEIngles() throws Exception {
        mockAuthenticatedUser("token-tag-val");
        String longName = "a".repeat(81);

        mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-tag-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome da tag é obrigatório."));

        mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-tag-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "%s"
                                }
                                """.formatted(longName)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("Tag name must be at most 80 characters."));
    }

    @Test
    void deveRetornarStatusAdequadosParaOperacoesDeEmocaoETag() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-crud");
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        EmotionResponse emotionResponse = new EmotionResponse(emotionId, "Calma", "#64748B", null, null, now);
        TagResponse tagResponse = new TagResponse(tagId, "Infância", now);

        Pageable defaultPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "name"));
        PageResponse<EmotionResponse> emotionPage = new PageResponse<>(
                List.of(emotionResponse),
                0,
                20,
                1,
                1,
                true,
                true
        );
        PageResponse<TagResponse> tagPage = new PageResponse<>(
                List.of(tagResponse),
                0,
                20,
                1,
                1,
                true,
                true
        );

        when(emotionService.create(eq(user.id()), eq(new EmotionRequest("Calma", null)))).thenReturn(emotionResponse);
        when(emotionService.list(user.id(), EmotionFilter.empty(), defaultPageable)).thenReturn(emotionPage);
        when(emotionService.getById(user.id(), emotionId)).thenReturn(emotionResponse);
        when(emotionService.update(eq(user.id()), eq(emotionId), any(EmotionRequest.class)))
                .thenReturn(emotionResponse);

        when(tagService.create(eq(user.id()), eq(new TagRequest("Infância")))).thenReturn(tagResponse);
        when(tagService.list(user.id(), TagFilter.empty(), defaultPageable)).thenReturn(tagPage);
        when(tagService.getById(user.id(), tagId)).thenReturn(tagResponse);
        when(tagService.update(eq(user.id()), eq(tagId), any(TagRequest.class))).thenReturn(tagResponse);

        mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Calma"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(emotionId.toString()))
                .andExpect(jsonPath("$.colorHex").value("#64748B"));

        mockMvc.perform(get("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Calma"))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(put("/api/emotions/" + emotionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Calma",
                                  "colorHex": "#64748B"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(emotionId.toString()));

        mockMvc.perform(delete("/api/emotions/" + emotionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud"))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Infância"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(tagId.toString()))
                .andExpect(jsonPath("$.name").value("Infância"));

        mockMvc.perform(get("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Infância"))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(put("/api/tags/" + tagId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Infância"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(tagId.toString()));

        mockMvc.perform(delete("/api/tags/" + tagId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-crud"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveRetornarConflictENotFoundParaEmocoesETags() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-errors");
        UUID emotionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();

        when(emotionService.create(eq(user.id()), any(EmotionRequest.class)))
                .thenThrow(new EmotionAlreadyExistsException());
        when(emotionService.getById(user.id(), emotionId))
                .thenThrow(new EmotionNotFoundException());
        when(tagService.create(eq(user.id()), any(TagRequest.class)))
                .thenThrow(new TagAlreadyExistsException());
        when(tagService.getById(user.id(), tagId))
                .thenThrow(new TagNotFoundException());

        mockMvc.perform(post("/api/emotions")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-errors")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Calma"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Já existe uma emoção com este nome."));

        mockMvc.perform(get("/api/emotions/" + emotionId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-errors")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Emotion not found."));

        mockMvc.perform(post("/api/tags")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-errors")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Infância"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("A tag with this name already exists."));

        mockMvc.perform(get("/api/tags/" + tagId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-errors")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Tag não encontrada."));
    }

    @Test
    void deveListarEImportarPresetsDeEmocoesRespeitandoAcceptLanguage() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-presets");
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);

        when(emotionService.listPresets(any(Locale.class)))
                .thenAnswer(invocation -> EmotionPresetCatalog.forLocale(invocation.getArgument(0)));
        when(emotionService.importPresets(eq(user.id()), any(Locale.class)))
                .thenReturn(List.of(new EmotionResponse(
                        UUID.randomUUID(),
                        "Serenidade / Paz",
                        "#67C9B1",
                        EmotionQuadrant.LOW_ENERGY_POSITIVE,
                        "circle",
                        now
                )));

        mockMvc.perform(get("/api/emotions/presets")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-presets")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8))
                .andExpect(jsonPath("$[0].name").value("Êxtase / Assombro"))
                .andExpect(jsonPath("$[0].quadrant").value("HIGH_ENERGY_POSITIVE"))
                .andExpect(jsonPath("$[0].glyph").value("star"))
                .andExpect(jsonPath("$[0].colorHex").value("#ECBC5E"));

        mockMvc.perform(get("/api/emotions/presets")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-presets")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Ecstasy / Wonder"));

        mockMvc.perform(post("/api/emotions/presets/import")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-presets")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].quadrant").value("LOW_ENERGY_POSITIVE"))
                .andExpect(jsonPath("$[0].glyph").value("circle"));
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
