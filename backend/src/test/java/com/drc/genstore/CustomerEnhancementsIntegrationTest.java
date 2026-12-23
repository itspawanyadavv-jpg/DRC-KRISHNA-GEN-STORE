package com.drc.genstore;

import com.drc.genstore.controller.FavoriteController;
import com.drc.genstore.controller.StoreController;
import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.order.OrderResponse;
import com.drc.genstore.dto.product.ProductRequest;
import com.drc.genstore.dto.product.ProductResponse;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.service.ProductService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class CustomerEnhancementsIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private ProductService productService;
    @Autowired
    private StoreController storeController;
    @Autowired
    private FavoriteController favoriteController;

    @Test
    void variantsMrpFavoritesReorderAndStoreHoursWorkEndToEnd() {
        // 1. Product with MRP + Pack Size Variants
        ProductResponse created = productService.create(new ProductRequest(
                "Aashirvaad Atta",
                "Whole wheat flour",
                new BigDecimal("180.00"),
                new BigDecimal("200.00"),
                20,
                null,
                null,
                5,
                50,
                "5 kg",
                null,
                List.of(
                        new ProductRequest.VariantInput(null, "1 kg", new BigDecimal("55.00"), new BigDecimal("65.00"), 15),
                        new ProductRequest.VariantInput(null, "5 kg", new BigDecimal("180.00"), new BigDecimal("200.00"), 10)
                )
        ));
        assertEquals(10, created.discountPercent());
        assertEquals(2, created.variants().size());
        Long variant1KgId = created.variants().get(0).id();

        // 2. Add variant to cart & place order
        User customer = newCustomer();
        CartResponse cart = carts.addItem(customer, new AddToCartRequest(created.id(), 2, variant1KgId));
        assertEquals(1, cart.items().size());
        assertEquals(variant1KgId, cart.items().get(0).variantId());
        assertEquals("1 kg", cart.items().get(0).variantLabel());

        Long addrId = newAddress(customer);
        OrderResponse order = orderService.placeOrder(customer, new CreateOrderRequest(addrId, PaymentMethod.COD));
        assertTrue(order.items().get(0).name().contains("1 kg"));

        // Verify variant stock deducted (15 - 2 = 13)
        ProductResponse refreshed = productService.get(created.id());
        assertEquals(13, refreshed.variants().get(0).stock());

        // 3. 1-Tap Reorder
        CartResponse reordered = orderService.reorder(customer, order.id());
        assertEquals(1, reordered.items().size());
        assertEquals(created.id(), reordered.items().get(0).productId());

        // 4. Favorites API
        List<ProductResponse> favsAfterAdd = favoriteController.add(customer, created.id());
        assertEquals(1, favsAfterAdd.size());
        assertEquals("Aashirvaad Atta", favsAfterAdd.get(0).name());

        List<ProductResponse> favsList = favoriteController.list(customer);
        assertEquals(1, favsList.size());

        List<ProductResponse> favsAfterRemove = favoriteController.remove(customer, created.id());
        assertTrue(favsAfterRemove.isEmpty());

        // 5. StoreInfo hours
        StoreController.StoreInfo info = storeController.info();
        assertNotNull(info.openTime());
        assertNotNull(info.closeTime());
    }
}
