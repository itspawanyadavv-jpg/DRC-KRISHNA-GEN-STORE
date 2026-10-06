package com.drc.genstore.config;

import com.drc.genstore.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;

/** Every 5 minutes: cancel online orders unpaid for 30+ minutes and return their stock. */
@Component
public class UnpaidOrderScheduler {

    private static final Logger log = LoggerFactory.getLogger(UnpaidOrderScheduler.class);
    private final OrderService orders;

    public UnpaidOrderScheduler(OrderService orders) {
        this.orders = orders;
    }

    @Scheduled(fixedDelay = 300_000, initialDelay = 60_000)
    public void cancelUnpaid() {
        int n = orders.cancelExpiredUnpaid(Duration.ofMinutes(30));
        if (n > 0) log.info("Cancelled {} unpaid online order(s)", n);
    }
}
