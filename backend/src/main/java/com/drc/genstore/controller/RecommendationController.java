package com.drc.genstore.controller;

import com.drc.genstore.dto.recommendation.InteractionTrackRequest;
import com.drc.genstore.dto.recommendation.ProductRecommendationResponse;
import com.drc.genstore.entity.User;
import com.drc.genstore.service.RecommendationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {

    private final RecommendationService recommendations;

    public RecommendationController(RecommendationService recommendations) {
        this.recommendations = recommendations;
    }

    @GetMapping
    public List<ProductRecommendationResponse> getRecommendations(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "10") int limit) {
        return recommendations.getPersonalizedRecommendations(user, limit);
    }

    @GetMapping("/personalized")
    public List<ProductRecommendationResponse> getPersonalized(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "10") int limit) {
        return recommendations.getPersonalizedRecommendations(user, limit);
    }

    @GetMapping("/buy-again")
    public List<ProductRecommendationResponse> getBuyAgain(
            @AuthenticationPrincipal User user,
            @RequestParam(defaultValue = "10") int limit) {
        return recommendations.getBuyAgainProducts(user, limit);
    }

    @GetMapping({"/frequently-bought-together", "/products/{productId}/frequently-bought-together"})
    public List<ProductRecommendationResponse> getFrequentlyBoughtTogether(
            @PathVariable(required = false) Long productId,
            @RequestParam(name = "productId", required = false) Long queryProductId,
            @RequestParam(defaultValue = "4") int limit) {
        Long targetId = productId != null ? productId : queryProductId;
        if (targetId == null) {
            return java.util.Collections.emptyList();
        }
        return recommendations.getFrequentlyBoughtTogether(targetId, limit);
    }

    @GetMapping({"/similar/{productId}", "/products/{productId}/similar"})
    public List<ProductRecommendationResponse> getSimilar(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "6") int limit) {
        return recommendations.getSimilarProducts(productId, limit);
    }

    @PostMapping("/track")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void trackInteraction(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody InteractionTrackRequest req) {
        recommendations.trackInteraction(user, req);
    }
}
