package com.drc.genstore.service.impl;

import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.entity.Cart;
import com.drc.genstore.entity.CartItem;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.User;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.CartRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.service.CartService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartServiceImpl implements CartService {

    private final CartRepository carts;
    private final ProductRepository products;
    private final com.drc.genstore.repository.ProductInteractionRepository interactions;

    public CartServiceImpl(CartRepository carts, ProductRepository products,
                           com.drc.genstore.repository.ProductInteractionRepository interactions) {
        this.carts = carts;
        this.products = products;
        this.interactions = interactions;
    }

    @Override
    @Transactional
    public CartResponse getCart(User user) {
        return toResponse(getOrCreate(user));
    }

    @Override
    @Transactional
    public CartResponse addItem(User user, AddToCartRequest r) {
        Cart cart = getOrCreate(user);
        Product p = products.findById(r.productId())
                .filter(Product::isActive)
                .orElseThrow(ProductNotFoundException::new);

        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(r.productId()))
                .findFirst().orElse(null);

        int newQty = (item == null ? 0 : item.getQuantity()) + r.quantity();
        if (newQty > p.getStock()) {
            throw ApiException.badRequest("Only " + p.getStock() + " of " + p.getName() + " available");
        }
        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(p);
            cart.getItems().add(item);
        }
        item.setQuantity(newQty);
        interactions.save(new com.drc.genstore.entity.ProductInteraction(
                user, p.getId(), com.drc.genstore.enums.InteractionType.ADD_TO_CART, null, r.quantity()
        ));
        return toResponse(carts.save(cart));
    }

    @Override
    @Transactional
    public CartResponse updateItem(User user, Long itemId, int quantity) {
        Cart cart = getOrCreate(user);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst().orElseThrow(() -> ApiException.notFound("Cart item not found"));
        if (quantity == 0) {
            cart.getItems().remove(item);
        } else {
            if (quantity > item.getProduct().getStock()) {
                throw ApiException.badRequest("Only " + item.getProduct().getStock() + " available");
            }
            item.setQuantity(quantity);
        }
        return toResponse(carts.save(cart));
    }

    @Override
    @Transactional
    public CartResponse clear(User user) {
        Cart cart = getOrCreate(user);
        cart.getItems().clear();
        return toResponse(carts.save(cart));
    }

    private Cart getOrCreate(User user) {
        return carts.findByUserId(user.getId()).orElseGet(() -> {
            Cart c = new Cart();
            c.setUser(user);
            return carts.save(c);
        });
    }

    private CartResponse toResponse(Cart cart) {
        List<CartResponse.Item> items = cart.getItems().stream().map(i -> {
            BigDecimal line = i.getProduct().getPrice().multiply(BigDecimal.valueOf(i.getQuantity()));
            return new CartResponse.Item(i.getId(), i.getProduct().getId(), i.getProduct().getName(),
                    i.getProduct().getPrice(), i.getQuantity(), line, i.getProduct().getStock());
        }).toList();
        BigDecimal total = items.stream().map(CartResponse.Item::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartResponse(items, total);
    }
}
