package com.oneiros.common.exception;

public class SymbolCategoryNotFoundException extends ResourceNotFoundException {

    public SymbolCategoryNotFoundException() {
        super("symbolCategory.error.notFound");
    }
}
