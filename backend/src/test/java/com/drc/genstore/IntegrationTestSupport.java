package com.drc.genstore;

import com.drc.genstore.config.StoreProperties;
import com.drc.genstore.dto.address.AddressRequest;
import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.entity.Payment;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.Role;
import com.drc.genstore.repository.OrderRepository;
import com.drc.genstore.repository.PaymentRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.repository.UserRepository;
import com.drc.genstore.service.AddressService;
import com.drc.genstore.service.CartService;
import com.drc.genstore.service.OrderService;
import com.drc.genstore.service.PaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;

/**
 * Shared setup. Tests use the real services and a real (in-memory) database,
 * with no mocks.
 */
@SpringBootTest
@ActiveProfiles("test")
abstract class IntegrationTestSupport {

    @Autowired
    protected UserRepository users;
    @Autowired
    protected ProductRepository products;
    @Autowired
    protected OrderRepository orders;
    @Autowired
    protected PaymentRepository payments;
    @Autowired
    protected CartService carts;
    @Autowired
    protected AddressService addresses;
    @Autowired
    protected OrderService orderService;
    @Autowired
    protected PaymentService paymentService;
    @Autowired
    protected StoreProperties store;

    protected Product newProduct(int stock) {
        Product p = new Product();
        p.setName("Test product " + UUID.randomUUID());
        p.setPrice(new BigDecimal("200.00"));
        p.setStock(stock);
        return products.save(p);
    }

    protected User newCustomer() {
        User u = new User();
        u.setName("Test customer");
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setPassword("not-used");
        u.setRole(Role.CUSTOMER);
        return users.save(u);
    }

    /**
     * An address exactly at the shop, so it is always inside the delivery radius.
     */
    protected Long newAddress(User u) {
        return addresses.add(u, new AddressRequest("Test customer", "9999999999", "1 Test Street", null,
                "Delhi", "110001", store.latitude(), store.longitude())).getId();
    }

    protected void addToCart(User u, Product p, int qty) {
        carts.addItem(u, new AddToCartRequest(p.getId(), qty));
    }

    protected OrderResponse placeOrder(User u, Product p, int qty, PaymentMethod method) {
        addToCart(u, p, qty);
        return orderService.placeOrder(u, new CreateOrderRequest(newAddress(u), method));
    }

    protected int stockOf(Product p) {
        return products.findById(p.getId()).orElseThrow().getStock();
    }

    protected Payment paymentOf(Long orderId) {
        return payments.findByOrderId(orderId).orElseThrow();
    }

    @FunctionalInterface
    protected interface ThrowingRunnable {
        void run() throws Exception;
    }

    /**
     * Runs the tasks on separate threads and releases them at the same moment (real
     * concurrency,
     * not one call after another). Returns the exception from each task that
     * failed.
     */
    protected List<Throwable> runTogether(ThrowingRunnable... tasks) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(tasks.length);
        CountDownLatch ready = new CountDownLatch(tasks.length);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Object>> futures = new ArrayList<>();
        for (ThrowingRunnable task : tasks) {
            futures.add(pool.submit((Callable<Object>) () -> {
                ready.countDown();
                go.await();
                task.run();
                return null;
            }));
        }
        ready.await();
        go.countDown();

        List<Throwable> errors = new ArrayList<>();
        for (Future<Object> f : futures) {
            try {
                f.get(60, TimeUnit.SECONDS);
            } catch (ExecutionException e) {
                errors.add(e.getCause());
            } catch (TimeoutException e) {
                errors.add(e);
            }
        }
        pool.shutdownNow();
        return errors;
    }
}
