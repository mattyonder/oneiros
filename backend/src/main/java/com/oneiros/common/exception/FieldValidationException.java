package com.oneiros.common.exception;

import lombok.Getter;

@Getter
public class FieldValidationException extends RuntimeException {

    private final String field;

    public FieldValidationException(String field, String messageCode) {
        super(messageCode);
        this.field = field;
    }
}
