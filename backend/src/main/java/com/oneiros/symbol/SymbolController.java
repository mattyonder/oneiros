package com.oneiros.symbol;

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
@RequestMapping("/api/symbols")
@RequiredArgsConstructor
public class SymbolController extends AuthenticatedController {

    private final SymbolService symbolService;

    @GetMapping
    public ResponseEntity<PageResponse<SymbolResponse>> list(
            @ModelAttribute SymbolFilter filter,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(symbolService.list(currentUserId(), filter, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SymbolResponse> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(symbolService.getById(currentUserId(), id));
    }

    @PostMapping
    public ResponseEntity<SymbolResponse> create(@Valid @RequestBody SymbolRequest request) {
        SymbolResponse response = symbolService.create(currentUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SymbolResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody SymbolRequest request
    ) {
        return ResponseEntity.ok(symbolService.update(currentUserId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        symbolService.delete(currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
