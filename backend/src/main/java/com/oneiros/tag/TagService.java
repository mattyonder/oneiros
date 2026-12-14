package com.oneiros.tag;

import com.oneiros.common.exception.TagAlreadyExistsException;
import com.oneiros.common.exception.TagNotFoundException;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TagService {

    private final TagRepository tagRepository;

    @Transactional(readOnly = true)
    public List<TagResponse> list(UUID userId) {
        return tagRepository.findAllByUserId(userId)
                .stream()
                .map(TagResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TagResponse getById(UUID userId, UUID id) {
        Tag tag = tagRepository.findByIdAndUserId(id, userId)
                .orElseThrow(TagNotFoundException::new);

        return TagResponse.from(tag);
    }

    @Transactional
    public TagResponse create(UUID userId, TagRequest request) {
        String normalizedName = request.name().trim();

        if (tagRepository.existsByUserIdAndNameIgnoreCase(userId, normalizedName)) {
            throw new TagAlreadyExistsException();
        }

        Tag tag = Tag.builder()
                .userId(userId)
                .name(normalizedName)
                .build();

        Tag savedTag = tagRepository.save(tag);
        return TagResponse.from(savedTag);
    }

    @Transactional
    public TagResponse update(UUID userId, UUID id, TagRequest request) {
        Tag existingTag = tagRepository.findByIdAndUserId(id, userId)
                .orElseThrow(TagNotFoundException::new);

        String normalizedName = request.name().trim();
        if (tagRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, normalizedName, id)) {
            throw new TagAlreadyExistsException();
        }

        existingTag.rename(normalizedName);

        int updatedRows = tagRepository.updateByIdAndUserId(id, userId, existingTag.getName());
        if (updatedRows == 0) {
            throw new TagNotFoundException();
        }

        Tag updatedTag = tagRepository.findByIdAndUserId(id, userId)
                .orElseThrow(TagNotFoundException::new);

        return TagResponse.from(updatedTag);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        int deletedRows = tagRepository.deleteByIdAndUserId(id, userId);
        if (deletedRows == 0) {
            throw new TagNotFoundException();
        }
    }
}
