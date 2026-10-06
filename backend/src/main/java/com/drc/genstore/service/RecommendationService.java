package com.drc.genstore.service;

import com.drc.genstore.dto.recommendation.InteractionTrackRequest;
import com.drc.genstore.dto.recommendation.ProductRecommendationResponse;
import com.drc.genstore.entity.User;

import java.util.List;

public interface RecommendationService {

    List<ProductRecommendationResponse> getPersonalizedRecommendations(User user, int limit);

    List<ProductRecommendationResponse> getBuyAgainProducts(User user, int limit);

    List<ProductRecommendationResponse> getFrequentlyBoughtTogether(Long productId, int limit);

    List<ProductRecommendationResponse> getSimilarProducts(Long productId, int limit);

    void trackInteraction(User user, InteractionTrackRequest req);
}
