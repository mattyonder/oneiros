package com.oneiros.common.exception;

public class ConstellationNodeNotFoundException extends ResourceNotFoundException {

    public ConstellationNodeNotFoundException() {
        super("analytics.error.nodeNotFound");
    }
}
