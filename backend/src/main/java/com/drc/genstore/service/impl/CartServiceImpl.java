package com.drc.genstore.service.impl;

import com.drc.genstore.dto.cart.AddToCartRequest;
import com.drc.genstore.dto.cart.CartResponse;
import com.drc.genstore.entity.Cart;
import com.drc.genstore.entity.CartItem;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.ProductVariant;
import com.drc.genstore.entity.User;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.exception.ProductNotFoundException;
import com.drc.genstore.repository.CartRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.repository.ProductVariantRepository;
import com.drc.genstore.service.CartService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
public class CartServiceImpl implements CartService {

    private final CartRepository carts;
    private final ProductRepository products;
    private final ProductVariantRepository variants;
    private final com.drc.genstore.repository.ProductInteractionRepository interactions;

    public CartServiceImpl(CartRepository carts, ProductRepository products,
                           ProductVariantRepository variants,
                           com.drc.genstore.repository.ProductInteractionRepository interactions) {
        this.carts = carts;
        this.products = products;
        this.variants = variants;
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

        ProductVariant variant = null;
        if (r.variantId() != null) {
            variant = variants.findById(r.variantId())
                    .filter(v -> v.isActive() && v.getProduct().getId().equals(p.getId()))
                    .orElseThrow(() -> ApiException.badRequest("Selected pack option is unavailable"));
        }

        final Long targetVariantId = variant == null ? null : variant.getId();
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(r.productId())
                        && Objects.equals(i.getVariantId(), targetVariantId))
                .findFirst().orElse(null);

        int maxStock = variant != null ? variant.getStock() : p.getStock();
        String itemName = variant != null ? p.getName() + " (" + variant.getLabel() + ")" : p.getName();

        int newQty = (item == null ? 0 : item.getQuantity()) + r.quantity();
        if (newQty > maxStock) {
            throw ApiException.badRequest("Only " + maxStock + " of " + itemName + " available");
        }
        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(p);
            item.setVariantId(targetVariantId);
            item.setVariantLabel(variant == null ? null : variant.getLabel());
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
            int maxStock = item.getVariantId() != null
                    ? variants.findById(item.getVariantId()).map(ProductVariant::getStock).orElse(0)
                    : item.getProduct().getStock();
            if (quantity > maxStock) {
                throw ApiException.badRequest("Only " + maxStock + " available");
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
            Product p = i.getProduct();
            ProductVariant v = i.getVariantId() == null ? null : variants.findById(i.getVariantId()).orElse(null);
            BigDecimal unitPrice = v != null ? v.getPrice() : p.getPrice();
            int avail = v != null ? v.getStock() : p.getStock();
            String displayName = v != null ? p.getName() + " (" + v.getLabel() + ")" : p.getName();
            BigDecimal line = unitPrice.multiply(BigDecimal.valueOf(i.getQuantity()));
            return new CartResponse.Item(i.getId(), p.getId(), i.getVariantId(), i.getVariantLabel(),
                    displayName, unitPrice, i.getQuantity(), line, avail);
        }).toList();
        BigDecimal total = items.stream().map(CartResponse.Item::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartResponse(items, total);
    }
}
