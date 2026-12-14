package com.oneiros.symbolcategory;

import com.oneiros.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/symbol-categories")
@RequiredArgsConstructor
public class SymbolCategoryController {

    private final SymbolCategoryService symbolCategoryService;

    @GetMapping
    public ResponseEntity<List<SymbolCategoryResponse>> list(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser
    ) {
        return ResponseEntity.ok(symbolCategoryService.list(authenticatedUser.id()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SymbolCategoryResponse> getById(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @PathVariable UUID id
    ) {
        return ResponseEntity.ok(symbolCategoryService.getById(authenticatedUser.id(), id));
    }

    @PostMapping
    public ResponseEntity<SymbolCategoryResponse> create(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @Valid @RequestBody SymbolCategoryRequest request
    ) {
        SymbolCategoryResponse response = symbolCategoryService.create(authenticatedUser.id(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SymbolCategoryResponse> update(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @PathVariable UUID id,
            @Valid @RequestBody SymbolCategoryRequest request
    ) {
        return ResponseEntity.ok(symbolCategoryService.update(authenticatedUser.id(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser authenticatedUser,
            @PathVariable UUID id
    ) {
        symbolCategoryService.delete(authenticatedUser.id(), id);
        return ResponseEntity.noContent().build();
    }
}
