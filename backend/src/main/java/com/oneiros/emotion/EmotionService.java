package com.oneiros.emotion;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.dto.PaginationUtils;
import com.oneiros.common.exception.EmotionAlreadyExistsException;
import com.oneiros.common.exception.EmotionNotFoundException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EmotionService {

    private static final Map<String, List<String>> ALLOWED_SORT_COLUMNS = Map.of(
            "name", List.of("name"),
            "createdAt", List.of("created_at")
    );
    private static final List<String> DEFAULT_SORT_COLUMNS = List.of("name");

    private final EmotionRepository emotionRepository;

    @Transactional(readOnly = true)
    public PageResponse<EmotionResponse> list(UUID userId, EmotionFilter filter, Pageable pageable) {
        EmotionFilter normalizedFilter = (filter != null ? filter : EmotionFilter.empty()).normalized();
        Pageable effectivePageable = PaginationUtils.resolve(
                pageable,
                Sort.Direction.ASC,
                ALLOWED_SORT_COLUMNS,
                DEFAULT_SORT_COLUMNS
        );

        Page<Emotion> page = emotionRepository.searchByUserId(userId, normalizedFilter, effectivePageable);
        List<EmotionResponse> content = page.getContent().stream()
                .map(EmotionResponse::from)
                .toList();

        return PageResponse.of(content, page);
    }

    @Transactional(readOnly = true)
    public EmotionResponse getById(UUID userId, UUID id) {
        Emotion emotion = emotionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EmotionNotFoundException::new);

        return EmotionResponse.from(emotion);
    }

    public List<EmotionPresetResponse> listPresets(Locale locale) {
        return EmotionPresetCatalog.forLocale(locale);
    }

    @Transactional
    public List<EmotionResponse> importPresets(UUID userId, Locale locale) {
        List<EmotionPresetResponse> presets = EmotionPresetCatalog.forLocale(locale);
        List<EmotionResponse> created = new ArrayList<>();

        for (EmotionPresetResponse preset : presets) {
            if (emotionRepository.existsByUserIdAndNameIgnoreCase(userId, preset.name())) {
                continue;
            }

            Emotion emotion = Emotion.builder()
                    .userId(userId)
                    .name(preset.name())
                    .colorHex(preset.colorHex())
                    .quadrant(preset.quadrant())
                    .glyph(preset.glyph())
                    .build();

            created.add(EmotionResponse.from(emotionRepository.save(emotion)));
        }

        return created;
    }

    @Transactional
    public EmotionResponse create(UUID userId, EmotionRequest request) {
        String normalizedName = request.name().trim();

        if (emotionRepository.existsByUserIdAndNameIgnoreCase(userId, normalizedName)) {
            throw new EmotionAlreadyExistsException();
        }

        Emotion emotion = Emotion.builder()
                .userId(userId)
                .name(normalizedName)
                .colorHex(normalizeColorHex(request.colorHex()))
                .quadrant(request.quadrant())
                .glyph(normalizeGlyph(request.glyph()))
                .build();

        Emotion savedEmotion = emotionRepository.save(emotion);
        return EmotionResponse.from(savedEmotion);
    }

    @Transactional
    public EmotionResponse update(UUID userId, UUID id, EmotionRequest request) {
        Emotion existingEmotion = emotionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EmotionNotFoundException::new);

        String normalizedName = request.name().trim();
        if (emotionRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, normalizedName, id)) {
            throw new EmotionAlreadyExistsException();
        }

        String normalizedColorHex = normalizeColorHex(request.colorHex());
        String normalizedGlyph = normalizeGlyph(request.glyph());
        existingEmotion.updateDetails(normalizedName, normalizedColorHex, request.quadrant(), normalizedGlyph);

        int updatedRows = emotionRepository.updateByIdAndUserId(
                id,
                userId,
                existingEmotion.getName(),
                existingEmotion.getColorHex(),
                existingEmotion.getQuadrant() != null ? existingEmotion.getQuadrant().name() : null,
                existingEmotion.getGlyph()
        );

        if (updatedRows == 0) {
            throw new EmotionNotFoundException();
        }

        Emotion updatedEmotion = emotionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EmotionNotFoundException::new);

        return EmotionResponse.from(updatedEmotion);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        int deletedRows = emotionRepository.deleteByIdAndUserId(id, userId);
        if (deletedRows == 0) {
            throw new EmotionNotFoundException();
        }
    }

    private String normalizeColorHex(String colorHex) {
        if (colorHex == null || colorHex.isBlank()) {
            return Emotion.DEFAULT_COLOR_HEX;
        }
        return colorHex.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeGlyph(String glyph) {
        if (glyph == null || glyph.isBlank()) {
            return null;
        }
        return glyph.trim();
    }
}
