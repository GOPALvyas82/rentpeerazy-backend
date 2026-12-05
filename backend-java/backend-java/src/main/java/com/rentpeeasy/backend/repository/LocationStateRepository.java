package com.rentpeeasy.backend.repository;

import com.rentpeeasy.backend.entity.LocationState;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LocationStateRepository
        extends JpaRepository<LocationState, Long> {

    List<LocationState> findByEnabledTrueOrderByNameAsc();

    Optional<LocationState> findByIdAndEnabledTrue(Long id);
}