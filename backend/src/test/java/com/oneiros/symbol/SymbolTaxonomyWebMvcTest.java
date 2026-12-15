package com.oneiros.symbol;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.oneiros.common.config.LocaleConfig;
import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.exception.GlobalExceptionHandler;
import com.oneiros.common.exception.SymbolAlreadyExistsException;
import com.oneiros.common.exception.SymbolCategoryAlreadyExistsException;
import com.oneiros.common.exception.SymbolCategoryInUseException;
import com.oneiros.common.exception.SymbolCategoryNotFoundException;
import com.oneiros.common.exception.SymbolNotFoundException;
import com.oneiros.security.AuthenticatedUser;
import com.oneiros.security.JwtAuthenticationFilter;
import com.oneiros.security.JwtService;
import com.oneiros.security.RestAuthenticationEntryPoint;
import com.oneiros.security.SecurityConfig;
import com.oneiros.symbolcategory.SymbolCategoryController;
import com.oneiros.symbolcategory.SymbolCategoryFilter;
import com.oneiros.symbolcategory.SymbolCategoryRequest;
import com.oneiros.symbolcategory.SymbolCategoryResponse;
import com.oneiros.symbolcategory.SymbolCategoryService;
import com.oneiros.user.UserRepository;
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

@WebMvcTest(controllers = {SymbolCategoryController.class, SymbolController.class})
@Import({
        GlobalExceptionHandler.class,
        LocaleConfig.class,
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class
})
class SymbolTaxonomyWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SymbolCategoryService symbolCategoryService;

    @MockitoBean
    private SymbolService symbolService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void deveRetornarUnauthorizedSemToken() throws Exception {
        mockMvc.perform(get("/api/symbol-categories"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/symbols"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deveValidarCamposDeCategoriaDeSimboloEmPortuguesEIngles() throws Exception {
        mockAuthenticatedUser("token-validacao");
        String longName = "a".repeat(81);

        mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-validacao")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "   "
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome da categoria é obrigatório."));

        mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-validacao")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "%s"
                                }
                                """.formatted(longName)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.name").value("Category name must be at most 80 characters."));

        verify(jwtService, atLeastOnce()).extractUser("token-validacao");
    }

    @Test
    void deveValidarCamposDeSimboloERetornarErrosBilingues() throws Exception {
        mockAuthenticatedUser("token-symbol-val");

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-symbol-val")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.categoryId").value("A categoria do símbolo é obrigatória."))
                .andExpect(jsonPath("$.fieldErrors.name").value("O nome do símbolo é obrigatório."));

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-symbol-val")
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

    @Test
    void deveRetornarStatusAdequadosParaOperacoesDeCategoria() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-cat");
        UUID categoryId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        SymbolCategoryResponse response = new SymbolCategoryResponse(categoryId, "Natureza", "Elementos", now);

        Pageable defaultPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "name"));
        PageResponse<SymbolCategoryResponse> pageResponse = new PageResponse<>(
                List.of(response),
                0,
                20,
                1,
                1,
                true,
                true
        );

        when(symbolCategoryService.create(eq(user.id()), any(SymbolCategoryRequest.class))).thenReturn(response);
        when(symbolCategoryService.list(user.id(), SymbolCategoryFilter.empty(), defaultPageable))
                .thenReturn(pageResponse);
        when(symbolCategoryService.getById(user.id(), categoryId)).thenReturn(response);
        when(symbolCategoryService.update(eq(user.id()), eq(categoryId), any(SymbolCategoryRequest.class)))
                .thenReturn(response);

        mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-cat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Natureza",
                                  "description": "Elementos"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(categoryId.toString()))
                .andExpect(jsonPath("$.name").value("Natureza"));

        mockMvc.perform(get("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-cat"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Natureza"))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(put("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-cat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Natureza",
                                  "description": "Elementos"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(categoryId.toString()));

        mockMvc.perform(delete("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-cat"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveRetornarStatusAdequadosParaOperacoesDeSimbolo() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-sym");
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        SymbolResponse response = new SymbolResponse(
                symbolId,
                categoryId,
                "Natureza",
                "Rio",
                "Anotação pessoal livre",
                now,
                now
        );

        Pageable defaultPageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "name"));
        PageResponse<SymbolResponse> pageResponse = new PageResponse<>(
                List.of(response),
                0,
                20,
                1,
                1,
                true,
                true
        );

        when(symbolService.create(eq(user.id()), any(SymbolRequest.class))).thenReturn(response);
        when(symbolService.list(user.id(), new SymbolFilter(null, categoryId), defaultPageable))
                .thenReturn(pageResponse);
        when(symbolService.getById(user.id(), symbolId)).thenReturn(response);
        when(symbolService.update(eq(user.id()), eq(symbolId), any(SymbolRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-sym")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Rio",
                                  "personalNotes": "Anotação pessoal livre"
                                }
                                """.formatted(categoryId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(symbolId.toString()))
                .andExpect(jsonPath("$.categoryId").value(categoryId.toString()))
                .andExpect(jsonPath("$.categoryName").value("Natureza"))
                .andExpect(jsonPath("$.name").value("Rio"))
                .andExpect(jsonPath("$.personalNotes").value("Anotação pessoal livre"));

        mockMvc.perform(get("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-sym")
                        .param("categoryId", categoryId.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].name").value("Rio"))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-sym"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(symbolId.toString()));

        mockMvc.perform(put("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-sym")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Rio",
                                  "personalNotes": "Anotação pessoal livre"
                                }
                                """.formatted(categoryId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(symbolId.toString()));

        mockMvc.perform(delete("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-sym"))
                .andExpect(status().isNoContent());
    }

    @Test
    void deveRetornarConflictENotFoundParaRegrasDeCategoriaESimbolo() throws Exception {
        AuthenticatedUser user = mockAuthenticatedUser("token-err");
        UUID categoryId = UUID.randomUUID();
        UUID symbolId = UUID.randomUUID();

        when(symbolCategoryService.create(eq(user.id()), any(SymbolCategoryRequest.class)))
                .thenThrow(new SymbolCategoryAlreadyExistsException());
        doThrow(new SymbolCategoryInUseException()).when(symbolCategoryService).delete(user.id(), categoryId);
        when(symbolService.create(eq(user.id()), any(SymbolRequest.class)))
                .thenThrow(new SymbolAlreadyExistsException());
        when(symbolService.getById(user.id(), symbolId))
                .thenThrow(new SymbolNotFoundException());
        when(symbolCategoryService.getById(user.id(), categoryId))
                .thenThrow(new SymbolCategoryNotFoundException());

        mockMvc.perform(post("/api/symbol-categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Natureza"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Já existe uma categoria de símbolo com este nome."));

        mockMvc.perform(delete("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("Cannot delete this category because symbols are linked to it."));

        mockMvc.perform(post("/api/symbols")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "categoryId": "%s",
                                  "name": "Água"
                                }
                                """.formatted(categoryId)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Já existe um símbolo com este nome."));

        mockMvc.perform(get("/api/symbols/" + symbolId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "en-US"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Symbol not found."));

        mockMvc.perform(get("/api/symbol-categories/" + categoryId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Categoria de símbolo não encontrada."));

        mockMvc.perform(get("/api/symbols/uuid-invalido")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer token-err")
                        .header(HttpHeaders.ACCEPT_LANGUAGE, "pt-BR"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Um parâmetro da requisição é inválido."));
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
