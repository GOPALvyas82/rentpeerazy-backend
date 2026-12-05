package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.LocationSubArea;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LocationSubAreaRepository
        extends JpaRepository<LocationSubArea, Long> {

    List<LocationSubArea> findByAreaIdAndEnabledTrueOrderByNameAsc(
            Long areaId
    );

    List<LocationSubArea> findByAreaIdInAndEnabledTrueOrderByNameAsc(
            List<Long> areaIds
    );

    Optional<LocationSubArea> findByIdAndEnabledTrue(Long id);
}

