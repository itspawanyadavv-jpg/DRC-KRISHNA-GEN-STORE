package com.drc.genstore.dto.recommendation;

import com.drc.genstore.enums.InteractionType;
import jakarta.validation.constraints.NotNull;

public record InteractionTrackRequest(
        Long productId,
        @NotNull InteractionType interactionType,
        String searchQuery,
        Integer quantity
) {}
