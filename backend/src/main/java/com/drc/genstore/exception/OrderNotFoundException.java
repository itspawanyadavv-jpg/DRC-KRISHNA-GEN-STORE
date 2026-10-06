package com.drc.genstore.exception;

import org.springframework.http.HttpStatus;

public class OrderNotFoundException extends ApiException {
    public OrderNotFoundException() { super(HttpStatus.NOT_FOUND, "Order not found"); }
}
