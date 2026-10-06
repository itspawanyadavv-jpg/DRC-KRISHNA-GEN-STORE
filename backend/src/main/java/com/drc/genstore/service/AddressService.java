package com.drc.genstore.service;

import com.drc.genstore.dto.address.AddressRequest;
import com.drc.genstore.entity.Address;
import com.drc.genstore.entity.User;

import java.util.List;

public interface AddressService {
    List<Address> list(User user);
    Address add(User user, AddressRequest request);
    Address update(User user, Long id, AddressRequest request);
    void delete(User user, Long id);
    double distanceFromStoreKm(double lat, double lng);
}
