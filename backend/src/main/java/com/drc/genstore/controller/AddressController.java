package com.drc.genstore.controller;

import com.drc.genstore.config.StoreProperties;
import com.drc.genstore.dto.address.AddressRequest;
import com.drc.genstore.entity.Address;
import com.drc.genstore.entity.User;
import com.drc.genstore.service.AddressService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final AddressService service;
    private final StoreProperties store;

    public AddressController(AddressService service, StoreProperties store) {
        this.service = service;
        this.store = store;
    }

    @GetMapping
    public List<Address> list(@AuthenticationPrincipal User user) { return service.list(user); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Address add(@AuthenticationPrincipal User user, @Valid @RequestBody AddressRequest r) {
        return service.add(user, r);
    }

    @PutMapping("/{id}")
    public Address update(@AuthenticationPrincipal User user, @PathVariable Long id,
                          @Valid @RequestBody AddressRequest r) {
        return service.update(user, id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal User user, @PathVariable Long id) {
        service.delete(user, id);
    }

    // GET /api/addresses/check?lat=28.61&lng=77.20 -> verifies location deliverability against store radius
    @GetMapping("/check")
    public Map<String, Object> check(@RequestParam double lat, @RequestParam double lng) {
        double km = service.distanceFromStoreKm(lat, lng);
        return Map.of("distanceKm", Math.round(km * 10) / 10.0,
                "deliverable", km <= store.deliveryRadiusKm(),
                "radiusKm", store.deliveryRadiusKm());
    }
}
