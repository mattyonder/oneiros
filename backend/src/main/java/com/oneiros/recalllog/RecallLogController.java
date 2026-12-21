package com.oneiros.recalllog;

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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/recall-logs")
@RequiredArgsConstructor
public class RecallLogController extends AuthenticatedController {

    private final RecallLogService recallLogService;

    @GetMapping
    public ResponseEntity<PageResponse<RecallLogResponse>> list(
            @ModelAttribute RecallLogFilter filter,
            @PageableDefault(size = 31, sort = "loggedDate", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(recallLogService.list(currentUserId(), filter, pageable));
    }

    @PostMapping
    public ResponseEntity<RecallLogResponse> create(@Valid @RequestBody(required = false) RecallLogRequest request) {
        RecallLogResponse response = recallLogService.create(currentUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        recallLogService.delete(currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
