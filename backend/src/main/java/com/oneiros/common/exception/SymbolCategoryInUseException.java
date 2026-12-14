package com.oneiros.common.exception;

public class SymbolCategoryInUseException extends ResourceConflictException {

    public SymbolCategoryInUseException() {
        super("symbolCategory.error.inUse");
    }
}
