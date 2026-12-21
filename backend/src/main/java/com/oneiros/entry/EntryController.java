package com.oneiros.entry;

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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/entries")
@RequiredArgsConstructor
public class EntryController extends AuthenticatedController {

    private final EntryService entryService;

    @GetMapping
    public ResponseEntity<PageResponse<EntryResponse>> list(
            @ModelAttribute EntryFilter filter,
            @PageableDefault(size = 20, sort = "occurredAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(entryService.search(currentUserId(), filter, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EntryResponse> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(entryService.getById(currentUserId(), id));
    }

    @PostMapping
    public ResponseEntity<EntryResponse> create(@Valid @RequestBody EntryRequest request) {
        EntryResponse response = entryService.create(currentUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EntryResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody EntryRequest request
    ) {
        return ResponseEntity.ok(entryService.update(currentUserId(), id, request));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<EntryResponse> patch(
            @PathVariable UUID id,
            @Valid @RequestBody PatchEntryRequest request
    ) {
        return ResponseEntity.ok(entryService.patch(currentUserId(), id, request));
    }

    @PatchMapping("/{id}/free-associations")
    public ResponseEntity<EntryResponse> updateFreeAssociations(
            @PathVariable UUID id,
            @RequestBody UpdateFreeAssociationsRequest request
    ) {
        return ResponseEntity.ok(entryService.updateFreeAssociations(currentUserId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        entryService.delete(currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
