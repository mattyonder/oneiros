package com.oneiros.emotion;

import com.oneiros.common.exception.EmotionAlreadyExistsException;
import com.oneiros.common.exception.EmotionNotFoundException;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class EmotionService {

    private final EmotionRepository emotionRepository;

    @Transactional(readOnly = true)
    public List<EmotionResponse> list(UUID userId) {
        return emotionRepository.findAllByUserId(userId)
                .stream()
                .map(EmotionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public EmotionResponse getById(UUID userId, UUID id) {
        Emotion emotion = emotionRepository.findByIdAndUserId(id, userId)
                .orElseThrow(EmotionNotFoundException::new);

        return EmotionResponse.from(emotion);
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
        existingEmotion.updateDetails(normalizedName, normalizedColorHex);

        int updatedRows = emotionRepository.updateByIdAndUserId(
                id,
                userId,
                existingEmotion.getName(),
                existingEmotion.getColorHex()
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
}
