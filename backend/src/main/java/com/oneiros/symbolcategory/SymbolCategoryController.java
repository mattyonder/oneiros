package com.oneiros.symbolcategory;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.security.AuthenticatedController;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/symbol-categories")
@RequiredArgsConstructor
public class SymbolCategoryController extends AuthenticatedController {

    private final SymbolCategoryService symbolCategoryService;

    @GetMapping
    public ResponseEntity<PageResponse<SymbolCategoryResponse>> list(
            @ModelAttribute SymbolCategoryFilter filter,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(symbolCategoryService.list(currentUserId(), filter, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SymbolCategoryResponse> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(symbolCategoryService.getById(currentUserId(), id));
    }

    @PostMapping
    public ResponseEntity<SymbolCategoryResponse> create(@Valid @RequestBody SymbolCategoryRequest request) {
        SymbolCategoryResponse response = symbolCategoryService.create(currentUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SymbolCategoryResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody SymbolCategoryRequest request
    ) {
        return ResponseEntity.ok(symbolCategoryService.update(currentUserId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        symbolCategoryService.delete(currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
