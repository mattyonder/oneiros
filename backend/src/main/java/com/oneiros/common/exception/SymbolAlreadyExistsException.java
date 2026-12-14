package com.oneiros.common.exception;

public class SymbolAlreadyExistsException extends ResourceConflictException {

    public SymbolAlreadyExistsException() {
        super("symbol.error.alreadyExists");
    }
}
