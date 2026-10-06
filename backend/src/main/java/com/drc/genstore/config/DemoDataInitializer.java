package com.drc.genstore.config;

import com.drc.genstore.entity.Category;
import com.drc.genstore.entity.Delivery;
import com.drc.genstore.entity.InventoryMovement;
import com.drc.genstore.entity.Order;
import com.drc.genstore.entity.OrderItem;
import com.drc.genstore.entity.Product;
import com.drc.genstore.entity.ProductInteraction;
import com.drc.genstore.entity.User;
import com.drc.genstore.enums.DeliveryStatus;
import com.drc.genstore.enums.InteractionType;
import com.drc.genstore.enums.OrderStatus;
import com.drc.genstore.enums.PaymentMethod;
import com.drc.genstore.enums.PaymentStatus;
import com.drc.genstore.enums.Role;
import com.drc.genstore.enums.StockMovementType;
import com.drc.genstore.repository.CategoryRepository;
import com.drc.genstore.repository.DeliveryRepository;
import com.drc.genstore.repository.InventoryMovementRepository;
import com.drc.genstore.repository.OrderRepository;
import com.drc.genstore.repository.ProductInteractionRepository;
import com.drc.genstore.repository.ProductRepository;
import com.drc.genstore.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Starter catalogue and demo orders so a fresh install is immediately functional.
 * Enabled with SEED_DEMO_DATA=true (default: true).
 */
@Configuration
public class DemoDataInitializer {

    private record Item(String name, String description, String price, int stock,
                        int reorderLevel, int maxStock, String unit, String supplier) {}

    @Bean
    CommandLineRunner seedDemoCatalogue(CategoryRepository categories,
                                        ProductRepository products,
                                        InventoryMovementRepository movements,
                                        OrderRepository orders,
                                        UserRepository users,
                                        DeliveryRepository deliveries,
                                        ProductInteractionRepository interactions,
                                        PasswordEncoder encoder,
                                        @Value("${store.seed-demo-data:true}") boolean enabled) {
        return args -> {
            if (!enabled) return;

            LocalDateTime now = LocalDateTime.now();

            // 1. Seed Categories & Products if store is empty
            if (products.count() == 0) {
                Map<String, List<Item>> catalogue = new LinkedHashMap<>();
                catalogue.put("Atta, Rice & Dal", List.of(
                        new Item("Aashirvaad Atta 5 kg", "Whole wheat flour for soft rotis.", "265.00", 40, 15, 80, "bag", "ITC Ltd."),
                        new Item("India Gate Basmati Rice 5 kg", "Long-grain aged basmati.", "620.00", 25, 10, 50, "bag", "KRBL Foods"),
                        new Item("Toor Dal 1 kg", "Unpolished arhar dal.", "165.00", 30, 12, 60, "kg", "Local Mandi"),
                        new Item("Moong Dal 500 g", "Split yellow moong.", "78.00", 3, 10, 40, "pack", "Local Mandi")));
                catalogue.put("Oil & Masala", List.of(
                        new Item("Fortune Sunflower Oil 1 L", "Refined sunflower cooking oil.", "148.00", 50, 15, 100, "bottle", "Adani Wilmar"),
                        new Item("Everest Garam Masala 100 g", "Blended whole-spice masala.", "92.00", 35, 10, 60, "pack", "Everest Spices"),
                        new Item("Tata Salt 1 kg", "Vacuum evaporated iodised salt.", "28.00", 80, 20, 120, "pack", "Tata Consumer Products")));
                catalogue.put("Snacks & Biscuits", List.of(
                        new Item("Parle-G Biscuits 800 g", "The classic glucose biscuit.", "70.00", 60, 20, 100, "pack", "Parle Products"),
                        new Item("Lay's Magic Masala 52 g", "Crunchy masala potato chips.", "20.00", 100, 25, 120, "pack", "PepsiCo India"),
                        new Item("Haldiram's Bhujia 400 g", "Spicy besan sev.", "125.00", 0, 10, 50, "pack", "Haldiram Snacks")));
                catalogue.put("Dairy & Breakfast", List.of(
                        new Item("Amul Butter 500 g", "Pasteurised table butter.", "285.00", 20, 8, 40, "pack", "Gujarat Co-op Milk (Amul)"),
                        new Item("Kellogg's Corn Flakes 475 g", "Ready-to-eat breakfast cereal.", "190.00", 18, 8, 35, "box", "Kellogg's India"),
                        new Item("Tata Tea Gold 500 g", "Premium blend of Assam tea.", "310.00", 22, 10, 50, "pack", "Tata Consumer Products")));
                catalogue.put("Home & Personal Care", List.of(
                        new Item("Surf Excel Easy Wash 1 kg", "Detergent powder.", "135.00", 45, 15, 75, "kg", "Hindustan Unilever"),
                        new Item("Colgate Strong Teeth 200 g", "Calcium-boost toothpaste.", "108.00", 55, 15, 80, "tube", "Colgate-Palmolive"),
                        new Item("Dettol Soap 4 x 125 g", "Original antibacterial bathing soap.", "185.00", 4, 12, 50, "pack", "Reckitt Benckiser")));

                catalogue.forEach((categoryName, items) -> {
                    Category category = new Category();
                    category.setName(categoryName);
                    category = categories.save(category);
                    for (Item item : items) {
                        Product product = new Product();
                        product.setName(item.name());
                        product.setDescription(item.description());
                        product.setPrice(new BigDecimal(item.price()));
                        product.setStock(item.stock());
                        product.setCategory(category);
                        product.setReorderLevel(item.reorderLevel());
                        product.setMaxStockLevel(item.maxStock());
                        product.setUnit(item.unit());
                        product.setSupplierName(item.supplier());
                        product.setLastRestockedAt(now.minusDays(2));
                        product.setLastStockMovementAt(now.minusDays(2));
                        Product saved = products.save(product);

                        if (saved.getStock() > 0) {
                            movements.save(new InventoryMovement(
                                    saved,
                                    StockMovementType.STOCK_IN,
                                    saved.getStock(),
                                    0,
                                    saved.getStock(),
                                    "Initial store catalogue stock-in",
                                    null,
                                    "SYSTEM"
                            ));
                        }
                    }
                });
            }

            // 2. Seed Demo Customers and Demo Orders if orders table is empty
            if (orders.count() == 0 && products.count() > 0) {
                User customer1 = users.findByEmail("customer@drcstore.com").orElseGet(() -> {
                    User u = new User();
                    u.setName("Rajesh Sharma");
                    u.setEmail("customer@drcstore.com");
                    u.setPhone("+91 98765 43210");
                    u.setPassword(encoder.encode("Customer@123"));
                    u.setRole(Role.CUSTOMER);
                    return users.save(u);
                });

                User customer2 = users.findByEmail("priya@drcstore.com").orElseGet(() -> {
                    User u = new User();
                    u.setName("Priya Patel");
                    u.setEmail("priya@drcstore.com");
                    u.setPhone("+91 98123 45678");
                    u.setPassword(encoder.encode("Customer@123"));
                    u.setRole(Role.CUSTOMER);
                    return users.save(u);
                });

                List<Product> allProducts = products.findAll();
                if (allProducts.size() >= 10) {
                    Product atta = findProductOrFirst(allProducts, "Aashirvaad Atta");
                    Product oil = findProductOrFirst(allProducts, "Fortune Sunflower Oil");
                    Product salt = findProductOrFirst(allProducts, "Tata Salt");
                    Product rice = findProductOrFirst(allProducts, "India Gate Basmati");
                    Product dal = findProductOrFirst(allProducts, "Toor Dal");
                    Product butter = findProductOrFirst(allProducts, "Amul Butter");
                    Product flakes = findProductOrFirst(allProducts, "Kellogg's Corn Flakes");
                    Product tea = findProductOrFirst(allProducts, "Tata Tea Gold");
                    Product surf = findProductOrFirst(allProducts, "Surf Excel");
                    Product colgate = findProductOrFirst(allProducts, "Colgate Strong Teeth");
                    Product biscuits = findProductOrFirst(allProducts, "Parle-G");
                    Product chips = findProductOrFirst(allProducts, "Lay's Magic Masala");

                    // Order 1: Delivered (2 days ago, Rajesh)
                    createSeedOrder(orders, movements, interactions, deliveries, customer1,
                            OrderStatus.DELIVERED, PaymentMethod.ONLINE, PaymentStatus.PAID,
                            "Flat 402, Krishna Heights, Sector 12",
                            BigDecimal.ZERO, now.minusDays(2), "Ramesh Kumar (Delivery Agent)",
                            List.of(new SeedItem(atta, 1), new SeedItem(oil, 2), new SeedItem(salt, 1)));

                    // Order 2: Delivered (1 day ago, Priya)
                    createSeedOrder(orders, movements, interactions, deliveries, customer2,
                            OrderStatus.DELIVERED, PaymentMethod.COD, PaymentStatus.PAID,
                            "House 18, Block B, Green Park",
                            BigDecimal.ZERO, now.minusDays(1), "Ramesh Kumar (Delivery Agent)",
                            List.of(new SeedItem(butter, 1), new SeedItem(flakes, 1), new SeedItem(tea, 1)));

                    // Order 3: Out For Delivery (Today, Rajesh)
                    createSeedOrder(orders, movements, interactions, deliveries, customer1,
                            OrderStatus.OUT_FOR_DELIVERY, PaymentMethod.ONLINE, PaymentStatus.PAID,
                            "Flat 402, Krishna Heights, Sector 12",
                            BigDecimal.ZERO, now.minusHours(4), "Suresh Singh (Delivery Agent)",
                            List.of(new SeedItem(rice, 1), new SeedItem(dal, 2)));

                    // Order 4: Packing (Today, Priya)
                    createSeedOrder(orders, movements, interactions, deliveries, customer2,
                            OrderStatus.PACKING, PaymentMethod.ONLINE, PaymentStatus.PAID,
                            "House 18, Block B, Green Park",
                            new BigDecimal("30.00"), now.minusHours(2), null,
                            List.of(new SeedItem(surf, 1), new SeedItem(colgate, 1)));

                    // Order 5: Placed (Today, Rajesh)
                    createSeedOrder(orders, movements, interactions, deliveries, customer1,
                            OrderStatus.PLACED, PaymentMethod.COD, PaymentStatus.PENDING,
                            "Flat 402, Krishna Heights, Sector 12",
                            new BigDecimal("30.00"), now.minusMinutes(35), null,
                            List.of(new SeedItem(biscuits, 2), new SeedItem(chips, 3)));
                }
            }
        };
    }

    private record SeedItem(Product product, int quantity) {}

    private Product findProductOrFirst(List<Product> list, String namePrefix) {
        return list.stream()
                .filter(p -> p.getName().toLowerCase().contains(namePrefix.toLowerCase()))
                .findFirst()
                .orElse(list.get(0));
    }

    private void createSeedOrder(OrderRepository orders,
                                 InventoryMovementRepository movements,
                                 ProductInteractionRepository interactions,
                                 DeliveryRepository deliveries,
                                 User customer,
                                 OrderStatus status,
                                 PaymentMethod paymentMethod,
                                 PaymentStatus paymentStatus,
                                 String address,
                                 BigDecimal deliveryFee,
                                 LocalDateTime orderTime,
                                 String deliveryPerson,
                                 List<SeedItem> items) {
        Order order = new Order();
        order.setUser(customer);
        order.setCustomerName(customer.getName());
        order.setCustomerPhone(customer.getPhone() != null ? customer.getPhone() : "+91 98765 43210");
        order.setDeliveryAddress(address);
        order.setDeliveryLatitude(28.6145);
        order.setDeliveryLongitude(77.2095);
        order.setStatus(status);
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus(paymentStatus);
        order.setDeliveryFee(deliveryFee);

        BigDecimal subtotal = BigDecimal.ZERO;
        List<OrderItem> orderItems = new ArrayList<>();
        for (SeedItem si : items) {
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProduct(si.product());
            oi.setProductName(si.product().getName());
            oi.setPrice(si.product().getPrice());
            oi.setQuantity(si.quantity());
            orderItems.add(oi);
            subtotal = subtotal.add(si.product().getPrice().multiply(BigDecimal.valueOf(si.quantity())));
        }
        order.setItems(orderItems);
        order.setSubtotal(subtotal);
        order.setTotal(subtotal.add(deliveryFee));

        Order saved = orders.save(order);

        // Record Delivery entry if in delivery lifecycle
        if (status == OrderStatus.OUT_FOR_DELIVERY || status == OrderStatus.DELIVERED) {
            Delivery delivery = new Delivery();
            delivery.setOrder(saved);
            delivery.setStatus(status == OrderStatus.DELIVERED ? DeliveryStatus.DELIVERED : DeliveryStatus.OUT_FOR_DELIVERY);
            delivery.setDeliveryPerson(deliveryPerson != null ? deliveryPerson : "Store Express Rider");
            if (status == OrderStatus.DELIVERED) {
                delivery.setDeliveredAt(orderTime.plusMinutes(45));
            }
            deliveries.save(delivery);
        }

        // Record SALE movements and PURCHASE interactions
        for (SeedItem si : items) {
            Product prod = si.product();
            int prevStock = prod.getStock();
            int newStock = Math.max(0, prevStock - si.quantity());
            movements.save(new InventoryMovement(
                    prod,
                    StockMovementType.SALE,
                    si.quantity(),
                    prevStock,
                    newStock,
                    "Order #" + saved.getId() + " placement",
                    saved.getId(),
                    "CUSTOMER"
            ));

            interactions.save(new ProductInteraction(
                    customer,
                    prod.getId(),
                    InteractionType.PURCHASE,
                    null,
                    si.quantity()
            ));
        }
    }
}
