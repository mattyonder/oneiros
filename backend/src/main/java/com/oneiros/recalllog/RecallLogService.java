package com.oneiros.recalllog;

import com.oneiros.common.dto.PageResponse;
import com.oneiros.common.dto.PaginationUtils;
import com.oneiros.common.exception.FieldValidationException;
import com.oneiros.common.exception.RecallLogAlreadyExistsException;
import com.oneiros.common.exception.RecallLogNotFoundException;
import java.time.LocalDate;
import java.time.ZoneOffset;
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
public class RecallLogService {

    private static final Map<String, List<String>> ALLOWED_SORT_COLUMNS = Map.of(
            "loggedDate", List.of("logged_date", "created_at"),
            "logged_date", List.of("logged_date", "created_at"),
            "createdAt", List.of("created_at")
    );
    private static final List<String> DEFAULT_SORT_COLUMNS = List.of("logged_date", "created_at");

    private final RecallLogRepository recallLogRepository;

    @Transactional(readOnly = true)
    public PageResponse<RecallLogResponse> list(UUID userId, RecallLogFilter filter, Pageable pageable) {
        RecallLogFilter normalizedFilter = (filter != null ? filter : RecallLogFilter.empty()).normalized();
        validateDateRange(normalizedFilter.startDate(), normalizedFilter.endDate());

        Pageable effectivePageable = PaginationUtils.resolve(
                pageable,
                Sort.Direction.DESC,
                ALLOWED_SORT_COLUMNS,
                DEFAULT_SORT_COLUMNS
        );

        Page<RecallLog> page = recallLogRepository.searchByUserId(userId, normalizedFilter, effectivePageable);
        List<RecallLogResponse> content = page.getContent().stream()
                .map(RecallLogResponse::from)
                .toList();

        return PageResponse.of(content, page);
    }

    @Transactional
    public RecallLogResponse create(UUID userId, RecallLogRequest request) {
        LocalDate effectiveDate = request != null && request.loggedDate() != null
                ? request.loggedDate()
                : LocalDate.now(ZoneOffset.UTC);

        if (recallLogRepository.existsByUserIdAndLoggedDate(userId, effectiveDate)) {
            throw new RecallLogAlreadyExistsException();
        }

        RecallLog recallLog = RecallLog.builder()
                .userId(userId)
                .loggedDate(effectiveDate)
                .build();

        RecallLog saved = recallLogRepository.save(recallLog);
        return RecallLogResponse.from(saved);
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        int deletedRows = recallLogRepository.deleteByIdAndUserId(id, userId);
        if (deletedRows == 0) {
            throw new RecallLogNotFoundException();
        }
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new FieldValidationException("startDate", "entry.error.invalidDateRange");
        }
    }
}
