package com.oneiros.common.exception;

public class SymbolNotFoundException extends ResourceNotFoundException {

    public SymbolNotFoundException() {
        super("symbol.error.notFound");
    }
}
