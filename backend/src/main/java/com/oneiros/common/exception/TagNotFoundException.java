package com.oneiros.common.exception;

public class TagNotFoundException extends ResourceNotFoundException {

    public TagNotFoundException() {
        super("tag.error.notFound");
    }
}
