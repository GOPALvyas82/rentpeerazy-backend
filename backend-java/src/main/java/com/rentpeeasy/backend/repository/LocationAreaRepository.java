package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.LocationArea;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LocationAreaRepository
        extends JpaRepository<LocationArea, Long> {

    List<LocationArea> findByCityIdAndEnabledTrueOrderByNameAsc(
            Long cityId
    );

    Optional<LocationArea> findByIdAndEnabledTrue(Long id);
}