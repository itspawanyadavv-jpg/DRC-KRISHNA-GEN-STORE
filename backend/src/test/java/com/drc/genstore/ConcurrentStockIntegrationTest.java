package com.drc.genstore;

import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.exception.InsufficientStockException;
import org.junit.jupiter.api.RepeatedTest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ConcurrentStockIntegrationTest extends IntegrationTestSupport {

    /**
     * Stock = 1. Customer A and customer B both order quantity 1 at the same moment.
     * Exactly one order must succeed, the other must fail with "not enough stock", and stock ends at 0.
     * Repeated, because a race may only show up on some runs.
     */
    @RepeatedTest(20)
    void twoCustomersBuyTheLastItem_exactlyOneSucceeds() throws Exception {
        Product product = newProduct(1);
        User a = newCustomer();
        User b = newCustomer();
        addToCart(a, product, 1);   // carts allow it: each one alone is within stock
        addToCart(b, product, 1);
        Long addressA = newAddress(a);
        Long addressB = newAddress(b);

        // only placeOrder runs concurrently; everything above is prepared before the threads start
        List<Throwable> failures = runTogether(
                () -> orderService.placeOrder(a, new CreateOrderRequest(addressA, PaymentMethod.COD)),
                () -> orderService.placeOrder(b, new CreateOrderRequest(addressB, PaymentMethod.COD)));

        assertEquals(1, failures.size(), "exactly one order should fail, but got: " + failures);
        assertInstanceOf(InsufficientStockException.class, failures.get(0));

        int ordersCreated = orders.findByUserIdOrderByCreatedAtDesc(a.getId()).size()
                + orders.findByUserIdOrderByCreatedAtDesc(b.getId()).size();
        assertEquals(1, ordersCreated, "exactly one order should exist");
        assertEquals(0, stockOf(product), "stock must end at exactly 0, never negative");
    }
}
