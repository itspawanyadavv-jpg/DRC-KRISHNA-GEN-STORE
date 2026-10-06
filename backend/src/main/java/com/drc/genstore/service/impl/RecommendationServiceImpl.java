package com.drc.genstore.service.impl;

import com.drc.genstore.dto.recommendation.InteractionTrackRequest;
import com.drc.genstore.dto.recommendation.ProductRecommendationResponse;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.ProductInteraction;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.InteractionType;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.OrderItemRepository;
import com.drc.genstore.repository.ProductInteractionRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.service.RecommendationService;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationServiceImpl implements RecommendationService {

    private final ProductRepository products;
    private final OrderItemRepository orderItems;
    private final ProductInteractionRepository interactions;

    public RecommendationServiceImpl(ProductRepository products,
                                      OrderItemRepository orderItems,
                                      ProductInteractionRepository interactions) {
        this.products = products;
        this.orderItems = orderItems;
        this.interactions = interactions;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductRecommendationResponse> getPersonalizedRecommendations(User user, int limit) {
        int targetLimit = Math.max(1, Math.min(limit, 30));

        // 1. If unauthenticated, return Layer 3 (Store Popular / Trending)
        if (user == null) {
            return getPopularRecommendations(targetLimit);
        }

        // 2. Collect user behavior signals
        List<Object[]> userPurchases = orderItems.findUserPurchasedProductIds(user.getId(), PageRequest.of(0, 50));
        Set<Long> purchasedProductIds = new HashSet<>();
        for (Object[] row : userPurchases) {
            purchasedProductIds.add((Long) row[0]);
        }

        List<Object[]> userTopCategories = interactions.findUserTopCategoryIds(user.getId(), PageRequest.of(0, 5));
        Map<Long, Double> categoryWeights = new HashMap<>();
        double rankWeight = 1.0;
        for (Object[] row : userTopCategories) {
            Long catId = (Long) row[0];
            if (catId != null) {
                categoryWeights.put(catId, rankWeight);
                rankWeight *= 0.7; // decay
            }
        }

        // If user has no purchase or category activity yet, fallback to popular
        if (purchasedProductIds.isEmpty() && categoryWeights.isEmpty()) {
            return getPopularRecommendations(targetLimit);
        }

        // 3. Candidate Products: MUST be active and MUST have stock > 0
        List<Product> availableCandidates = products.findByActiveTrueAndStockGreaterThan(0);
        if (availableCandidates.isEmpty()) {
            return Collections.emptyList();
        }

        // Pre-fetch store popularity
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        Map<Long, Integer> storeSales = fetchStoreSalesMap(thirtyDaysAgo);
        int maxStoreSales = storeSales.values().stream().max(Integer::compareTo).orElse(1);

        // Score each candidate
        List<ScoredProduct> scored = new ArrayList<>();
        for (Product p : availableCandidates) {
            double score = 0.0;
            String reason = "Recommended for you";

            // Category affinity (weight 0.40)
            if (p.getCategory() != null && categoryWeights.containsKey(p.getCategory().getId())) {
                double catAffinity = categoryWeights.get(p.getCategory().getId());
                score += 0.40 * catAffinity;
                reason = "Based on your interest in " + p.getCategory().getName();
            }

            // Past purchase affinity (weight 0.30)
            if (purchasedProductIds.contains(p.getId())) {
                score += 0.30;
                if (!reason.startsWith("Based on your interest")) {
                    reason = "Frequently purchased by you";
                }
            }

            // Store popularity (weight 0.30)
            int sold = storeSales.getOrDefault(p.getId(), 0);
            double popScore = (double) sold / Math.max(1, maxStoreSales);
            score += 0.30 * popScore;

            if (score <= 0.01) {
                // Base minimal score
                score = 0.10;
                reason = "Popular customer choice";
            }

            scored.add(new ScoredProduct(p, Math.min(0.99, score), reason));
        }

        scored.sort((a, b) -> Double.compare(b.score, a.score));

        return scored.stream()
                .limit(targetLimit)
                .map(sp -> ProductRecommendationResponse.from(sp.product, sp.score, sp.reason))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductRecommendationResponse> getBuyAgainProducts(User user, int limit) {
        if (user == null) {
            return Collections.emptyList();
        }

        int targetLimit = Math.max(1, Math.min(limit, 30));
        List<Object[]> userPurchases = orderItems.findUserPurchasedProductIds(user.getId(), PageRequest.of(0, targetLimit * 2));

        List<ProductRecommendationResponse> results = new ArrayList<>();
        for (Object[] row : userPurchases) {
            Long pid = (Long) row[0];
            Number count = (Number) row[1];
            products.findById(pid)
                    .filter(Product::isActive)
                    // MUST check inventory
                    .filter(p -> p.getStock() > 0)
                    .ifPresent(p -> {
                        double score = Math.min(0.98, 0.70 + (count.intValue() * 0.05));
                        results.add(ProductRecommendationResponse.from(p, score, "Previously purchased (" + count.intValue() + "x)"));
                    });

            if (results.size() >= targetLimit) break;
        }

        return results;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductRecommendationResponse> getFrequentlyBoughtTogether(Long productId, int limit) {
        int targetLimit = Math.max(1, Math.min(limit, 10));

        Product baseProduct = products.findById(productId)
                .orElseThrow(ProductNotFoundException::new);

        List<Object[]> pairs = orderItems.findFrequentlyBoughtTogetherIds(productId, PageRequest.of(0, targetLimit * 2));
        List<ProductRecommendationResponse> results = new ArrayList<>();

        for (Object[] row : pairs) {
            Long partnerId = (Long) row[0];
            Number coCount = (Number) row[1];

            if (partnerId.equals(productId)) continue;

            products.findById(partnerId)
                    .filter(Product::isActive)
                    // MUST check inventory
                    .filter(p -> p.getStock() > 0)
                    .ifPresent(partner -> {
                        double score = Math.min(0.95, 0.75 + (coCount.intValue() * 0.04));
                        results.add(ProductRecommendationResponse.from(
                                partner,
                                score,
                                "Frequently bought with " + baseProduct.getName()
                        ));
                    });

            if (results.size() >= targetLimit) break;
        }

        // If co-occurrences are few, supplement with related available items from same category
        if (results.size() < targetLimit && baseProduct.getCategory() != null) {
            List<Product> sameCat = products.findByActiveTrueAndCategoryIdAndStockGreaterThan(baseProduct.getCategory().getId(), 0);
            for (Product p : sameCat) {
                if (p.getId().equals(productId)) continue;
                boolean alreadyPresent = results.stream().anyMatch(r -> r.productId().equals(p.getId()));
                if (!alreadyPresent) {
                    results.add(ProductRecommendationResponse.from(
                            p,
                            0.70,
                            "Pairs well in " + baseProduct.getCategory().getName()
                    ));
                }
                if (results.size() >= targetLimit) break;
            }
        }

        return results;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductRecommendationResponse> getSimilarProducts(Long productId, int limit) {
        int targetLimit = Math.max(1, Math.min(limit, 20));

        Product baseProduct = products.findById(productId)
                .orElseThrow(ProductNotFoundException::new);

        if (baseProduct.getCategory() == null) {
            return getPopularRecommendations(targetLimit);
        }

        List<Product> categoryProducts = products.findByActiveTrueAndCategoryIdAndStockGreaterThan(
                baseProduct.getCategory().getId(), 0);

        List<ProductRecommendationResponse> results = new ArrayList<>();
        for (Product p : categoryProducts) {
            if (p.getId().equals(productId)) continue;

            // Price affinity: how close in price
            double priceDiff = Math.abs(p.getPrice().subtract(baseProduct.getPrice()).doubleValue());
            double basePrice = Math.max(1.0, baseProduct.getPrice().doubleValue());
            double affinity = Math.max(0.50, 0.95 - (priceDiff / basePrice) * 0.3);

            results.add(ProductRecommendationResponse.from(
                    p,
                    affinity,
                    "Similar item in " + baseProduct.getCategory().getName()
            ));

            if (results.size() >= targetLimit) break;
        }

        return results;
    }

    @Override
    @Transactional
    public void trackInteraction(User user, InteractionTrackRequest req) {
        ProductInteraction pi = new ProductInteraction(
                user,
                req.productId(),
                req.interactionType(),
                req.searchQuery(),
                req.quantity() != null && req.quantity() > 0 ? req.quantity() : 1
        );
        interactions.save(pi);
    }

    // ---------------- Helpers ----------------

    private List<ProductRecommendationResponse> getPopularRecommendations(int limit) {
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        List<Object[]> topSales = orderItems.findTopSellingProductIds(thirtyDaysAgo, PageRequest.of(0, limit * 2));

        List<ProductRecommendationResponse> results = new ArrayList<>();
        Set<Long> addedIds = new HashSet<>();

        for (Object[] row : topSales) {
            Long pid = (Long) row[0];
            Number qty = (Number) row[1];
            products.findById(pid)
                    .filter(Product::isActive)
                    // MUST check inventory
                    .filter(p -> p.getStock() > 0)
                    .ifPresent(p -> {
                        addedIds.add(p.getId());
                        results.add(ProductRecommendationResponse.from(
                                p,
                                0.90,
                                "Store bestseller (" + qty.intValue() + " sold recently)"
                        ));
                    });

            if (results.size() >= limit) break;
        }

        // If top sales were not enough, top up with in-stock products
        if (results.size() < limit) {
            List<Product> inStock = products.findByActiveTrueAndStockGreaterThan(0);
            for (Product p : inStock) {
                if (!addedIds.contains(p.getId())) {
                    results.add(ProductRecommendationResponse.from(
                            p,
                            0.75,
                            "Popular in " + (p.getCategory() == null ? "store" : p.getCategory().getName())
                    ));
                    addedIds.add(p.getId());
                }
                if (results.size() >= limit) break;
            }
        }

        return results;
    }

    private Map<Long, Integer> fetchStoreSalesMap(LocalDateTime since) {
        List<Object[]> rows = orderItems.findProductSalesSince(since);
        Map<Long, Integer> map = new HashMap<>();
        for (Object[] r : rows) {
            Long pid = (Long) r[0];
            Number qty = (Number) r[1];
            map.put(pid, qty.intValue());
        }
        return map;
    }

    private record ScoredProduct(Product product, double score, String reason) {}
}
