package com.drc.genstore;

import com.drc.genstore.dto.order.CreateOrderRequest;
import com.drc.genstore.dto.recommendation.ProductRecommendationResponse;
import com.drc.genstore.entity.Category;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.repository.CategoryRepository;
import com.drc.genstore.service.RecommendationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class RecommendationIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private RecommendationService recommendationService;

    @Autowired
    private CategoryRepository categories;

    @Test
    void recommendationEngine_neverRecommendsOutOfStockProducts() {
        Product inStock = newProduct(10);
        Product outOfStock = newProduct(0);

        List<ProductRecommendationResponse> recs = recommendationService.getPersonalizedRecommendations(null, 20);
        assertTrue(recs.stream().noneMatch(r -> r.productId().equals(outOfStock.getId())),
                "Out-of-stock product must NEVER be recommended");
    }

    @Test
    void frequentlyBoughtTogether_returnsCoPurchasedProducts() {
        Category cat = new Category();
        cat.setName("Breakfast");
        cat = categories.save(cat);

        Product tea = newProduct(50);
        tea.setName("Premium Assam Tea");
        tea.setCategory(cat);
        products.save(tea);

        Product biscuits = newProduct(40);
        biscuits.setName("Butter Biscuits");
        biscuits.setCategory(cat);
        products.save(biscuits);

        // Buy tea + biscuits together in an order
        User buyer = newCustomer();
        addToCart(buyer, tea, 1);
        addToCart(buyer, biscuits, 1);
        orderService.placeOrder(buyer, new CreateOrderRequest(newAddress(buyer), PaymentMethod.COD));

        List<ProductRecommendationResponse> fbt = recommendationService.getFrequentlyBoughtTogether(tea.getId(), 5);
        assertFalse(fbt.isEmpty(), "Should find frequently bought together companion items");
        assertTrue(fbt.stream().anyMatch(r -> r.productId().equals(biscuits.getId())),
                "Biscuits should be recommended when viewing Tea");
        assertNotNull(fbt.get(0).reason());
    }

    @Test
    void buyAgain_returnsInStockPreviouslyOrderedProducts() {
        Product item = newProduct(25);
        User customer = newCustomer();

        // Customer buys item
        placeOrder(customer, item, 2, PaymentMethod.COD);

        List<ProductRecommendationResponse> buyAgain = recommendationService.getBuyAgainProducts(customer, 10);
        assertFalse(buyAgain.isEmpty(), "Buy Again should contain purchased products");
        assertEquals(item.getId(), buyAgain.get(0).productId());
        assertTrue(buyAgain.get(0).reason().contains("Previously purchased"));
    }

    @Test
    void personalizedRecommendations_prioritizesCustomerCategoryPreferences() {
        Category staples = new Category();
        staples.setName("Staples");
        staples = categories.save(staples);

        Product dal = newProduct(30);
        dal.setCategory(staples);
        dal = products.save(dal);

        Product rice = newProduct(30);
        rice.setCategory(staples);
        Product savedRice = products.save(rice);
        final Long riceId = savedRice.getId();

        User customer = newCustomer();
        placeOrder(customer, dal, 1, PaymentMethod.COD);

        List<ProductRecommendationResponse> recs = recommendationService.getPersonalizedRecommendations(customer, 10);
        assertFalse(recs.isEmpty());
        // Candidate in same category (rice) should have a high recommendation score and tailored reason
        var riceRec = recs.stream().filter(r -> r.productId().equals(riceId)).findFirst();
        assertTrue(riceRec.isPresent());
        assertTrue(riceRec.get().reason().contains("Staples"));
    }
}
