package com.drc.genstore.service;

import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.dto.payment.PaymentResponse;
import com.drc.genstore.dto.payment.VerifyPaymentRequest;
import com.drc.genstore.entity.User;

public interface PaymentService {
    /** Step 1 of online payment: create the Razorpay order the frontend will pay. */
    PaymentResponse createRazorpayOrder(User user, Long orderId);
    /** Step 2: frontend sends the payment result; we verify the signature on the server. */
    OrderResponse verifyPayment(User user, VerifyPaymentRequest request);
    /** Razorpay calls this by itself, so payments are confirmed even if the customer closes the page. */
    void handleWebhook(String rawBody, String signature);

    OrderResponse markCodPaid(Long orderId);
    OrderResponse markRefunded(Long orderId);
}
