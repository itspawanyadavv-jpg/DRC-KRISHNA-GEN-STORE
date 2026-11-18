package com.drc.genstore;

import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.entity.Order;
import com.drc.genstore.entity.Payment;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.PaymentStatus;
import com.drc.genstore.exception.ApiException;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/** Order/payment state rules: idempotency, late payment, cancellation, and payment-vs-expiry race. */
class PaymentStateIntegrationTest extends IntegrationTestSupport {

    private static final String WEBHOOK_SECRET = "test-webhook-secret"; // same as application-test.properties

    // ---------- helpers ----------

    /** Pretends the customer reached the Razorpay step: gives the payment a gateway order id. */
    private String linkGatewayOrder(Long orderId) {
        Payment p = paymentOf(orderId);
        p.setGatewayOrderId("order_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14));
        payments.save(p);
        return p.getGatewayOrderId();
    }

    private static long paise(OrderResponse o) {
        return o.total().movePointRight(2).setScale(0, RoundingMode.HALF_UP).longValueExact();
    }

    private static String newPaymentId() {
        return "pay_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }

    private static String sign(String body) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(WEBHOOK_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(body.getBytes(StandardCharsets.UTF_8)));
    }

    private void send(String body) throws Exception {
        paymentService.handleWebhook(body, sign(body));
    }

    /** payment.captured: only payload.payment.entity */
    private static String capturedEvent(String gatewayOrderId, String paymentId, long paise) {
        return """
               {"event":"payment.captured","payload":{"payment":{"entity":
                 {"id":"%s","order_id":"%s","amount":%d,"currency":"INR","status":"captured"}}}}
               """.formatted(paymentId, gatewayOrderId, paise);
    }

    /** order.paid: payload.payment.entity AND payload.order.entity */
    private static String orderPaidEvent(String gatewayOrderId, String paymentId, long paise) {
        return """
               {"event":"order.paid","payload":{
                 "payment":{"entity":{"id":"%s","order_id":"%s","amount":%d,"status":"captured"}},
                 "order":{"entity":{"id":"%s","amount":%d,"amount_paid":%d,"status":"paid"}}}}
               """.formatted(paymentId, gatewayOrderId, paise, gatewayOrderId, paise, paise);
    }

    private void assertState(Long orderId, OrderStatus orderStatus, PaymentStatus paymentStatus) {
        Order o = orders.findById(orderId).orElseThrow();
        assertEquals(orderStatus, o.getStatus(), "order status");
        assertEquals(paymentStatus, o.getPaymentStatus(), "order.paymentStatus");
        assertEquals(paymentStatus, paymentOf(orderId).getStatus(), "payment.status");
    }

    // ---------- FIX 1: separate order and payment status ----------

    @Test
    void onlineOrderStartsAsPlacedWithPaymentPending() {
        OrderResponse o = placeOrder(newCustomer(), newProduct(5), 1, PaymentMethod.ONLINE);
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PENDING);
    }

    @Test
    void adminCannotAcceptAnUnpaidOnlineOrder() {
        OrderResponse o = placeOrder(newCustomer(), newProduct(5), 1, PaymentMethod.ONLINE);
        assertThrows(ApiException.class, () -> orderService.updateStatus(o.id(), OrderStatus.ACCEPTED));
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PENDING);
    }

    // ---------- FIX 3: idempotency ----------

    @Test
    void sameCapturedEventThreeTimes_staysPaid_andChangesNothingElse() throws Exception {
        Product product = newProduct(5);
        User user = newCustomer();
        OrderResponse o = placeOrder(user, product, 2, PaymentMethod.ONLINE);
        assertEquals(3, stockOf(product));

        String gw = linkGatewayOrder(o.id());
        String payId = newPaymentId();
        String event = capturedEvent(gw, payId, paise(o));
        send(event);
        send(event);
        send(event);

        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PAID);
        assertEquals(payId, paymentOf(o.id()).getGatewayPaymentId());
        assertEquals(3, stockOf(product), "stock must not change when payment is confirmed");
        assertEquals(1, payments.findAll().stream().filter(p -> gw.equals(p.getGatewayOrderId())).count());
        assertEquals(1, orders.findByUserIdOrderByCreatedAtDesc(user.getId()).size());
    }

    // ---------- FIX 7: event shapes and signature ----------

    @Test
    void orderPaidEventShapeIsHandled_andMixedEventsAreIdempotent() throws Exception {
        OrderResponse o = placeOrder(newCustomer(), newProduct(5), 1, PaymentMethod.ONLINE);
        String gw = linkGatewayOrder(o.id());
        String payId = newPaymentId();

        send(orderPaidEvent(gw, payId, paise(o)));
        send(capturedEvent(gw, payId, paise(o))); // Razorpay normally sends both events

        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PAID);
        assertEquals(payId, paymentOf(o.id()).getGatewayPaymentId());
    }

    @Test
    void invalidSignatureIsRejected_andNothingChanges() {
        OrderResponse o = placeOrder(newCustomer(), newProduct(5), 1, PaymentMethod.ONLINE);
        String gw = linkGatewayOrder(o.id());
        String body = capturedEvent(gw, newPaymentId(), paise(o));

        assertThrows(ApiException.class, () -> paymentService.handleWebhook(body, "bad-signature"));
        assertThrows(ApiException.class, () -> paymentService.handleWebhook(body, null));
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PENDING);
    }

    @Test
    void wrongAmountIsNotMarkedPaid() throws Exception {
        OrderResponse o = placeOrder(newCustomer(), newProduct(5), 1, PaymentMethod.ONLINE);
        String gw = linkGatewayOrder(o.id());
        send(capturedEvent(gw, newPaymentId(), 100)); // 1 rupee instead of the real total
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PENDING);
    }

    @Test
    void unrelatedEventsAndUnknownOrdersAreAcknowledgedAndIgnored() throws Exception {
        OrderResponse o = placeOrder(newCustomer(), newProduct(5), 1, PaymentMethod.ONLINE);
        send("{\"event\":\"payment.failed\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_x\",\"order_id\":\"order_x\"}}}}");
        send(capturedEvent("order_does_not_exist", newPaymentId(), 100));
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PENDING);
    }

    // ---------- FIX 4: late payment after cancellation ----------

    @Test
    void paymentArrivingAfterExpiry_becomesRefundPending_notPaid() throws Exception {
        Product product = newProduct(5);
        OrderResponse o = placeOrder(newCustomer(), product, 2, PaymentMethod.ONLINE);
        String gw = linkGatewayOrder(o.id());
        assertEquals(3, stockOf(product));

        Thread.sleep(20);
        orderService.cancelExpiredUnpaid(Duration.ZERO);
        assertState(o.id(), OrderStatus.CANCELLED, PaymentStatus.FAILED);
        assertEquals(5, stockOf(product), "expiry restores stock");

        String payId = newPaymentId();
        String event = capturedEvent(gw, payId, paise(o));
        send(event);
        send(event); // duplicate delivery

        assertState(o.id(), OrderStatus.CANCELLED, PaymentStatus.REFUND_PENDING);
        assertEquals(payId, paymentOf(o.id()).getGatewayPaymentId(), "gateway payment id must be kept");
        assertEquals(5, stockOf(product), "stock must not be restored a second time");
    }

    // ---------- FIX 1 / FIX 5: cancellation ----------

    @Test
    void cancellingTwice_restoresStockOnlyOnce() {
        Product product = newProduct(5);
        User user = newCustomer();
        OrderResponse o = placeOrder(user, product, 2, PaymentMethod.COD);
        assertEquals(3, stockOf(product));

        orderService.cancelMyOrder(user, o.id());
        orderService.cancelMyOrder(user, o.id());                       // repeat: harmless
        assertThrows(ApiException.class,
                () -> orderService.updateStatus(o.id(), OrderStatus.CANCELLED)); // admin cancel after cancel

        assertEquals(5, stockOf(product));
        assertEquals(OrderStatus.CANCELLED, orders.findById(o.id()).orElseThrow().getStatus());
    }

    @Test
    void cancellingAPaidOnlineOrder_becomesRefundPending_thenRefunded() throws Exception {
        Product product = newProduct(5);
        User user = newCustomer();
        OrderResponse o = placeOrder(user, product, 2, PaymentMethod.ONLINE);
        send(capturedEvent(linkGatewayOrder(o.id()), newPaymentId(), paise(o)));
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PAID);

        orderService.cancelMyOrder(user, o.id());
        assertState(o.id(), OrderStatus.CANCELLED, PaymentStatus.REFUND_PENDING);
        assertEquals(5, stockOf(product));
        assertEquals(1, orderService.refundPendingOrders().stream().filter(r -> r.id().equals(o.id())).count());

        paymentService.markRefunded(o.id());
        paymentService.markRefunded(o.id()); // repeat: harmless
        assertState(o.id(), OrderStatus.CANCELLED, PaymentStatus.REFUNDED);
    }

    @Test
    void cancellingAnUnpaidOnlineOrder_marksPaymentFailed() {
        User user = newCustomer();
        OrderResponse o = placeOrder(user, newProduct(5), 1, PaymentMethod.ONLINE);
        orderService.cancelMyOrder(user, o.id());
        assertState(o.id(), OrderStatus.CANCELLED, PaymentStatus.FAILED);
    }

    // ---------- FIX 2: payment and expiry at the same moment ----------

    /**
     * The customer's payment arrives at the same moment as the expiry job. Only two end states are allowed:
     *   payment first  -> order PLACED, payment PAID, stock still deducted
     *   expiry first   -> order CANCELLED, payment REFUND_PENDING (late payment), stock restored once
     * Never both, never a half-updated order.
     */
    @RepeatedTest(15)
    void paymentRacingWithExpiry_endsInExactlyOneValidState() throws Exception {
        Product product = newProduct(5);
        OrderResponse o = placeOrder(newCustomer(), product, 2, PaymentMethod.ONLINE);
        String gw = linkGatewayOrder(o.id());
        String payId = newPaymentId();
        String event = capturedEvent(gw, payId, paise(o));
        Thread.sleep(20); // the order must be older than the expiry cutoff

        List<Throwable> failures = runTogether(
                () -> send(event),
                () -> orderService.cancelExpiredUnpaid(Duration.ZERO));

        assertTrue(failures.isEmpty(), "neither side should fail: " + failures);

        Order order = orders.findById(o.id()).orElseThrow();
        Payment payment = paymentOf(o.id());
        int stock = stockOf(product);

        boolean paymentWon = order.getStatus() == OrderStatus.PLACED
                && order.getPaymentStatus() == PaymentStatus.PAID
                && payment.getStatus() == PaymentStatus.PAID && stock == 3;
        boolean expiryWon = order.getStatus() == OrderStatus.CANCELLED
                && order.getPaymentStatus() == PaymentStatus.REFUND_PENDING
                && payment.getStatus() == PaymentStatus.REFUND_PENDING && stock == 5;

        assertTrue(paymentWon || expiryWon, () -> "inconsistent final state: order=" + order.getStatus()
                + "/" + order.getPaymentStatus() + " payment=" + payment.getStatus() + " stock=" + stock);
        assertEquals(payId, payment.getGatewayPaymentId(), "payment id must never be lost");
    }

    @Test
    void benchmarkRazorpayWebhookReplayAndLatency() throws Exception {
        // 1. Replay the same webhook 50 times
        Product product = newProduct(100);
        User user = newCustomer();
        OrderResponse o = placeOrder(user, product, 1, PaymentMethod.ONLINE);

        String gw = linkGatewayOrder(o.id());
        String payId = newPaymentId();
        String event = capturedEvent(gw, payId, paise(o));

        int replayCount = 50;
        int successfulReplays = 0;
        for (int i = 0; i < replayCount; i++) {
            send(event);
            successfulReplays++;
        }

        // Assert exactly one payment record exists for this gateway order
        long paymentRecordCount = payments.findAll().stream()
                .filter(p -> gw.equals(p.getGatewayOrderId()))
                .count();

        assertEquals(1, paymentRecordCount, "Exactly one payment record must exist after 50 replays");
        assertState(o.id(), OrderStatus.PLACED, PaymentStatus.PAID);

        // 2. Invalid HMAC signature rejection
        int invalidSignatureTests = 10;
        int rejectedCount = 0;
        for (int i = 0; i < invalidSignatureTests; i++) {
            try {
                paymentService.handleWebhook(event, "invalid-hmac-signature-" + i);
            } catch (ApiException e) {
                if (e.getStatus().value() == 401) {
                    rejectedCount++;
                }
            }
        }
        assertEquals(invalidSignatureTests, rejectedCount, "All invalid signatures must be rejected with 401");

        // 3. Measure Product Listing & Order Placement Latency
        List<Long> listingLatencies = new java.util.ArrayList<>();
        for (int i = 0; i < 50; i++) {
            long t0 = System.nanoTime();
            products.findAll();
            listingLatencies.add((System.nanoTime() - t0) / 1_000_000);
        }

        List<Long> orderLatencies = new java.util.ArrayList<>();
        for (int i = 0; i < 50; i++) {
            Product p = newProduct(10);
            User u = newCustomer();
            long t0 = System.nanoTime();
            placeOrder(u, p, 1, PaymentMethod.ONLINE);
            orderLatencies.add((System.nanoTime() - t0) / 1_000_000);
        }

        java.util.Collections.sort(listingLatencies);
        java.util.Collections.sort(orderLatencies);

        double listAvg = listingLatencies.stream().mapToLong(Long::valueOf).average().orElse(0.0);
        long listP50 = listingLatencies.get((int) (listingLatencies.size() * 0.50));
        long listP95 = listingLatencies.get((int) (listingLatencies.size() * 0.95));
        long listP99 = listingLatencies.get(listingLatencies.size() - 1);

        double orderAvg = orderLatencies.stream().mapToLong(Long::valueOf).average().orElse(0.0);
        long orderP50 = orderLatencies.get((int) (orderLatencies.size() * 0.50));
        long orderP95 = orderLatencies.get((int) (orderLatencies.size() * 0.95));
        long orderP99 = orderLatencies.get(orderLatencies.size() - 1);

        System.out.println("=========================================================");
        System.out.println("RAZORPAY WEBHOOK & E-COMMERCE LATENCY BENCHMARK");
        System.out.println("Webhook Replays Tested: " + replayCount + " | Succeeded: " + successfulReplays);
        System.out.println("Payment Records Created: " + paymentRecordCount + " (Expected: 1)");
        System.out.println("Final Order Status: " + orders.findById(o.id()).get().getStatus() + " | Payment Status: " + paymentOf(o.id()).getStatus());
        System.out.println("Invalid HMAC Signatures Tested: " + invalidSignatureTests + " | Rejected (401): " + rejectedCount + " (100.0%)");
        System.out.println("Product Listing Latency: Avg = " + String.format("%.2f", listAvg) + " ms, p50 = " + listP50 + " ms, p95 = " + listP95 + " ms, p99 = " + listP99 + " ms");
        System.out.println("Order Placement Latency: Avg = " + String.format("%.2f", orderAvg) + " ms, p50 = " + orderP50 + " ms, p95 = " + orderP95 + " ms, p99 = " + orderP99 + " ms");
        System.out.println("=========================================================");
    }
}
