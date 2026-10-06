package com.drc.genstore.dto.order;

import com.drc.genstore.enums.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(@NotNull OrderStatus status) {
}
