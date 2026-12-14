package com.oneiros.symbol;

import com.oneiros.common.exception.SymbolAlreadyExistsException;
import com.oneiros.common.exception.SymbolCategoryNotFoundException;
import com.oneiros.common.exception.SymbolNotFoundException;
import com.oneiros.symbolcategory.SymbolCategory;
import com.oneiros.symbolcategory.SymbolCategoryRepository;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SymbolService {

    private final SymbolRepository symbolRepository;
    private final SymbolCategoryRepository symbolCategoryRepository;

    @Transactional(readOnly = true)
    public List<SymbolResponse> list(UUID userId, UUID categoryId) {
        List<Symbol> symbols = categoryId != null
                ? symbolRepository.findAllByUserIdAndCategoryId(userId, categoryId)
                : symbolRepository.findAllByUserId(userId);

        if (symbols.isEmpty()) {
            return List.of();
        }

        Map<UUID, String> categoryNamesById = symbolCategoryRepository.findAllByUserId(userId)
                .stream()
                .collect(Collectors.toMap(SymbolCategory::getId, SymbolCategory::getName));

        return symbols.stream()
                .map(symbol -> SymbolResponse.from(symbol, categoryNamesById.get(symbol.getCategoryId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public SymbolResponse getById(UUID userId, UUID id) {
        Symbol symbol = symbolRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolNotFoundException::new);

        String categoryName = symbolCategoryRepository.findByIdAndUserId(symbol.getCategoryId(), userId)
                .map(SymbolCategory::getName)
                .orElse(null);

        return SymbolResponse.from(symbol, categoryName);
    }

    @Transactional
    public SymbolResponse create(UUID userId, SymbolRequest request) {
        SymbolCategory category = symbolCategoryRepository.findByIdAndUserId(request.categoryId(), userId)
                .orElseThrow(SymbolCategoryNotFoundException::new);

        String normalizedName = request.name().trim();
        if (symbolRepository.existsByUserIdAndNameIgnoreCase(userId, normalizedName)) {
            throw new SymbolAlreadyExistsException();
        }

        Symbol symbol = Symbol.builder()
                .userId(userId)
                .categoryId(category.getId())
                .name(normalizedName)
                .personalNotes(normalizeOptionalText(request.personalNotes()))
                .build();

        Symbol savedSymbol = symbolRepository.save(symbol);
        return SymbolResponse.from(savedSymbol, category.getName());
    }

    @Transactional
    public SymbolResponse update(UUID userId, UUID id, SymbolRequest request) {
        Symbol existingSymbol = symbolRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolNotFoundException::new);

        SymbolCategory category = symbolCategoryRepository.findByIdAndUserId(request.categoryId(), userId)
                .orElseThrow(SymbolCategoryNotFoundException::new);

        String normalizedName = request.name().trim();
        if (symbolRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, normalizedName, id)) {
            throw new SymbolAlreadyExistsException();
        }

        String normalizedNotes = normalizeOptionalText(request.personalNotes());
        existingSymbol.updateDetails(category.getId(), normalizedName, normalizedNotes);

        int updatedRows = symbolRepository.updateByIdAndUserId(
                id,
                userId,
                existingSymbol.getCategoryId(),
                existingSymbol.getName(),
                existingSymbol.getPersonalNotes()
        );

        if (updatedRows == 0) {
            throw new SymbolNotFoundException();
        }

        Symbol updatedSymbol = symbolRepository.findByIdAndUserId(id, userId)
                .orElseThrow(SymbolNotFoundException::new);

        return SymbolResponse.from(updatedSymbol, category.getName());
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        int deletedRows = symbolRepository.deleteByIdAndUserId(id, userId);
        if (deletedRows == 0) {
            throw new SymbolNotFoundException();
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
