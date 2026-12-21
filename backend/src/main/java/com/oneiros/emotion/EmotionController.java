package com.oneiros.emotion;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.security.AuthenticatedController;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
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
@RequestMapping("/api/emotions")
@RequiredArgsConstructor
public class EmotionController extends AuthenticatedController {

    private final EmotionService emotionService;

    @GetMapping
    public ResponseEntity<PageResponse<EmotionResponse>> list(
            @ModelAttribute EmotionFilter filter,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(emotionService.list(currentUserId(), filter, pageable));
    }

    @GetMapping("/presets")
    public ResponseEntity<List<EmotionPresetResponse>> listPresets(Locale locale) {
        return ResponseEntity.ok(emotionService.listPresets(locale));
    }

    @PostMapping("/presets/import")
    public ResponseEntity<List<EmotionResponse>> importPresets(Locale locale) {
        return ResponseEntity.ok(emotionService.importPresets(currentUserId(), locale));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EmotionResponse> getById(@PathVariable UUID id) {
        return ResponseEntity.ok(emotionService.getById(currentUserId(), id));
    }

    @PostMapping
    public ResponseEntity<EmotionResponse> create(@Valid @RequestBody EmotionRequest request) {
        EmotionResponse response = emotionService.create(currentUserId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EmotionResponse> update(
            @PathVariable UUID id,
            @Valid @RequestBody EmotionRequest request
    ) {
        return ResponseEntity.ok(emotionService.update(currentUserId(), id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        emotionService.delete(currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
