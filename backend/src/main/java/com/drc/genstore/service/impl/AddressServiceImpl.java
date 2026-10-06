package com.drc.genstore.service.impl;

import com.drc.genstore.config.StoreProperties;
import com.drc.genstore.dto.address.AddressRequest;
import com.drc.genstore.entity.Address;
import com.drc.genstore.entity.User;
import com.drc.genstore.exception.ApiException;
import com.drc.genstore.repository.AddressRepository;
import com.drc.genstore.service.AddressService;
import com.drc.genstore.util.DistanceUtil;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AddressServiceImpl implements AddressService {

    private final AddressRepository repo;
    private final StoreProperties store;

    public AddressServiceImpl(AddressRepository repo, StoreProperties store) {
        this.repo = repo;
        this.store = store;
    }

    @Override
    public List<Address> list(User user) {
        return repo.findByUserId(user.getId());
    }

    @Override
    public Address add(User user, AddressRequest r) {
        Address a = new Address();
        a.setUser(user);
        apply(a, r);
        return repo.save(a);
    }

    @Override
    public Address update(User user, Long id, AddressRequest r) {
        Address a = repo.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> ApiException.notFound("Address not found"));
        apply(a, r);
        return repo.save(a);
    }

    @Override
    public void delete(User user, Long id) {
        Address a = repo.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> ApiException.notFound("Address not found"));
        repo.delete(a);
    }

    @Override
    public double distanceFromStoreKm(double lat, double lng) {
        return DistanceUtil.km(store.latitude(), store.longitude(), lat, lng);
    }

    private void apply(Address a, AddressRequest r) {
        a.setFullName(r.fullName());
        a.setPhone(r.phone());
        a.setLine1(r.line1());
        a.setLine2(r.line2());
        a.setCity(r.city());
        a.setPincode(r.pincode());
        a.setLatitude(r.latitude());
        a.setLongitude(r.longitude());
    }
}
