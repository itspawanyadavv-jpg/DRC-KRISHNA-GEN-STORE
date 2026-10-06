package com.drc.genstore.exception;

import org.springframework.http.HttpStatus;

public class InsufficientStockException extends ApiException {
    public InsufficientStockException(String productName, int available) {
        super(HttpStatus.CONFLICT, "Not enough stock for " + productName + " (available: " + available + ")");
    }
}
