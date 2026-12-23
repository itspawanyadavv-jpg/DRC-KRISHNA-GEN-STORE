package com.drc.genstore.controller;

import com.drc.genstore.dto.product.ProductResponse;
import com.drc.genstore.entity.FavoriteItem;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.FavoriteRepository;
import com.drc.genstore.repository.ProductRepository;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    private final FavoriteRepository favorites;
    private final ProductRepository products;

    public FavoriteController(FavoriteRepository favorites, ProductRepository products) {
        this.favorites = favorites;
        this.products = products;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ProductResponse> list(@AuthenticationPrincipal User user) {
        return favorites.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(FavoriteItem::getProduct)
                .filter(Product::isActive)
                .map(ProductResponse::from)
                .toList();
    }

    @PostMapping("/{productId}")
    @Transactional
    public List<ProductResponse> add(@AuthenticationPrincipal User user, @PathVariable Long productId) {
        if (favorites.findByUserIdAndProductId(user.getId(), productId).isEmpty()) {
            Product product = products.findById(productId)
                    .filter(Product::isActive)
                    .orElseThrow(ProductNotFoundException::new);
            FavoriteItem item = new FavoriteItem();
            item.setUser(user);
            item.setProduct(product);
            favorites.save(item);
        }
        return list(user);
    }

    @DeleteMapping("/{productId}")
    @Transactional
    public List<ProductResponse> remove(@AuthenticationPrincipal User user, @PathVariable Long productId) {
        favorites.deleteByUserIdAndProductId(user.getId(), productId);
        return list(user);
    }
}
