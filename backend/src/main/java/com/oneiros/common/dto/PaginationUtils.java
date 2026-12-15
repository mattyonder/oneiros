package com.oneiros.common.dto;

import com.oneiros.common.exception.FieldValidationException;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public final class PaginationUtils {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    private PaginationUtils() {
    }

    public static Pageable resolve(
            Pageable pageable,
            Sort.Direction defaultDirection,
            Map<String, List<String>> allowedSortColumns,
            List<String> defaultSortColumns
    ) {
        if (pageable == null || pageable.isUnpaged()) {
            return PageRequest.of(
                    0,
                    DEFAULT_PAGE_SIZE,
                    Sort.by(defaultDirection, defaultSortColumns.toArray(String[]::new))
            );
        }

        int page = pageable.getPageNumber();
        int size = pageable.getPageSize();

        if (page < 0) {
            throw new FieldValidationException("page", "pagination.error.invalidPage");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new FieldValidationException("size", "pagination.error.invalidSize");
        }

        List<Sort.Order> resolvedOrders = pageable.getSort().stream()
                .flatMap(order -> {
                    List<String> columns = allowedSortColumns.get(order.getProperty());
                    if (columns == null) {
                        return Stream.empty();
                    }
                    return columns.stream().map(column -> new Sort.Order(order.getDirection(), column));
                })
                .toList();

        Sort resolvedSort = resolvedOrders.isEmpty()
                ? Sort.by(defaultDirection, defaultSortColumns.toArray(String[]::new))
                : Sort.by(resolvedOrders);

        return PageRequest.of(page, size, resolvedSort);
    }
}
