package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.LocationCity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LocationCityRepository
        extends JpaRepository<LocationCity, Long> {

    List<LocationCity> findByStateIdAndEnabledTrueOrderByNameAsc(
            Long stateId
    );

    Optional<LocationCity> findByIdAndEnabledTrue(Long id);
}