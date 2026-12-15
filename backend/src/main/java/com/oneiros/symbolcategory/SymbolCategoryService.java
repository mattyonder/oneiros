package com.oneiros.symbolcategory;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.dto.PaginationUtils;
import com.oneiros.common.exception.SymbolCategoryAlreadyExistsException;
import com.oneiros.common.exception.SymbolCategoryInUseException;
import com.oneiros.common.exception.SymbolCategoryNotFoundException;
import com.oneiros.symbol.SymbolRepository;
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
public class SymbolCategoryService {

    private static final Map<String, List<String>> ALLOWED_SORT_COLUMNS = Map.of(
            "name", List.of("name"),
            "createdAt", List.of("created_at")
    );
    private static final List<String> DEFAULT_SORT_COLUMNS = List.of("name");

    private final SymbolCategoryRepository symbolCategoryRepository;
    private final SymbolRepository symbolRepository;

    @Transactional(readOnly = true)
    public PageResponse<SymbolCategoryResponse> list(
            UUID userId,
            SymbolCategoryFilter filter,
            Pageable pageable
    ) {
        SymbolCategoryFilter normalizedFilter = (filter != null ? filter : SymbolCategoryFilter.empty()).normalized();
        Pageable effectivePageable = PaginationUtils.resolve(
                pageable,
                Sort.Direction.ASC,
                ALLOWED_SORT_COLUMNS,
                DEFAULT_SORT_COLUMNS
        );

        Page<SymbolCategory> page = symbolCategoryRepository.searchByUserId(userId, normalizedFilter, effectivePageable);
        List<SymbolCategoryResponse> content = page.getContent().stream()
                .map(SymbolCategoryResponse::from)
                .toList();

        return PageResponse.of(content, page);
    }

    @Transactional(readOnly = true)
    public SymbolCategoryResponse getById(UUID userId, UUID id) {
        SymbolCategory category = symbolCategoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolCategoryNotFoundException::new);

        return SymbolCategoryResponse.from(category);
    }

    @Transactional
    public SymbolCategoryResponse create(UUID userId, SymbolCategoryRequest request) {
        String normalizedName = request.name().trim();

        if (symbolCategoryRepository.existsByUserIdAndNameIgnoreCase(userId, normalizedName)) {
            throw new SymbolCategoryAlreadyExistsException();
        }

        SymbolCategory category = SymbolCategory.builder()
                .userId(userId)
                .name(normalizedName)
                .description(normalizeOptionalText(request.description()))
                .build();

        SymbolCategory savedCategory = symbolCategoryRepository.save(category);
        return SymbolCategoryResponse.from(savedCategory);
    }

    @Transactional
    public SymbolCategoryResponse update(UUID userId, UUID id, SymbolCategoryRequest request) {
        SymbolCategory existingCategory = symbolCategoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolCategoryNotFoundException::new);

        String normalizedName = request.name().trim();
        if (symbolCategoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, normalizedName, id)) {
            throw new SymbolCategoryAlreadyExistsException();
        }

        String normalizedDescription = normalizeOptionalText(request.description());
        existingCategory.updateDetails(normalizedName, normalizedDescription);

        int updatedRows = symbolCategoryRepository.updateByIdAndUserId(
                id,
                userId,
                existingCategory.getName(),
                existingCategory.getDescription()
        );

        if (updatedRows == 0) {
            throw new SymbolCategoryNotFoundException();
        }

        SymbolCategory updatedCategory = symbolCategoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolCategoryNotFoundException::new);

        return SymbolCategoryResponse.from(updatedCategory);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        symbolCategoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolCategoryNotFoundException::new);

        if (symbolRepository.existsByCategoryIdAndUserId(id, userId)) {
            throw new SymbolCategoryInUseException();
        }

        int deletedRows = symbolCategoryRepository.deleteByIdAndUserId(id, userId);
        if (deletedRows == 0) {
            throw new SymbolCategoryNotFoundException();
        }
    }

    private String normalizeOptionalText(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
