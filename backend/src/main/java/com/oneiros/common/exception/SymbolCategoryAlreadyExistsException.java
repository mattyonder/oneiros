package com.oneiros.common.exception;

public class SymbolCategoryAlreadyExistsException extends ResourceConflictException {

    public SymbolCategoryAlreadyExistsException() {
        super("symbolCategory.error.alreadyExists");
    }
}
