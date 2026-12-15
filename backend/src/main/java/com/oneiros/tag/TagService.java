package com.oneiros.tag;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.dto.PaginationUtils;
import com.oneiros.common.exception.TagAlreadyExistsException;
import com.oneiros.common.exception.TagNotFoundException;
import java.util.List;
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
public class TagService {

    private static final Map<String, List<String>> ALLOWED_SORT_COLUMNS = Map.of(
            "name", List.of("name"),
            "createdAt", List.of("created_at")
    );
    private static final List<String> DEFAULT_SORT_COLUMNS = List.of("name");

    private final TagRepository tagRepository;

    @Transactional(readOnly = true)
    public PageResponse<TagResponse> list(UUID userId, TagFilter filter, Pageable pageable) {
        TagFilter normalizedFilter = (filter != null ? filter : TagFilter.empty()).normalized();
        Pageable effectivePageable = PaginationUtils.resolve(
                pageable,
                Sort.Direction.ASC,
                ALLOWED_SORT_COLUMNS,
                DEFAULT_SORT_COLUMNS
        );

        Page<Tag> page = tagRepository.searchByUserId(userId, normalizedFilter, effectivePageable);
        List<TagResponse> content = page.getContent().stream()
                .map(TagResponse::from)
                .toList();

        return PageResponse.of(content, page);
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
