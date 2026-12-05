package com.rentpeeasy.backend.service;

import com.rentpeeasy.backend.dto.LocationAreaDto;
import com.rentpeeasy.backend.dto.LocationOptionDto;
import com.rentpeeasy.backend.entity.LocationArea;
import com.rentpeeasy.backend.entity.LocationSubArea;
import com.rentpeeasy.backend.repository.LocationAreaRepository;
import com.rentpeeasy.backend.repository.LocationCityRepository;
import com.rentpeeasy.backend.repository.LocationStateRepository;
import com.rentpeeasy.backend.repository.LocationSubAreaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import com.rentpeeasy.backend.dto.LocationSelectionDto;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LocationService {

    private final LocationStateRepository stateRepository;
    private final LocationCityRepository cityRepository;
    private final LocationAreaRepository areaRepository;
    private final LocationSubAreaRepository subAreaRepository;

    public List<LocationOptionDto> getStates() {
        return stateRepository
                .findByEnabledTrueOrderByNameAsc()
                .stream()
                .map(state -> new LocationOptionDto(
                        state.getId(),
                        state.getName()
                ))
                .toList();
    }

    public List<LocationOptionDto> getCities(Long stateId) {
        return cityRepository
                .findByStateIdAndEnabledTrueOrderByNameAsc(stateId)
                .stream()
                .map(city -> new LocationOptionDto(
                        city.getId(),
                        city.getName()
                ))
                .toList();
    }

    public List<LocationAreaDto> getAreas(Long cityId) {
        var areas = areaRepository
                .findByCityIdAndEnabledTrueOrderByNameAsc(cityId);

        var areaIds = areas.stream()
                .map(LocationArea::getId)
                .toList();

        var subAreasByAreaId = areaIds.isEmpty()
                ? Map.<Long, List<LocationSubArea>>of()
                : subAreaRepository
                .findByAreaIdInAndEnabledTrueOrderByNameAsc(areaIds)
                .stream()
                .collect(Collectors.groupingBy(
                        LocationSubArea::getAreaId,
                        LinkedHashMap::new,
                        Collectors.toList()
                ));

        return areas.stream()
                .map(area -> new LocationAreaDto(
                        area.getId(),
                        area.getName(),
                        subAreasByAreaId
                                .getOrDefault(area.getId(), List.of())
                                .stream()
                                .map(subArea -> new LocationOptionDto(
                                        subArea.getId(),
                                        subArea.getName()
                                ))
                                .toList()
                ))
                .toList();
    }

    public List<LocationOptionDto> getSubAreas(Long areaId) {
        return subAreaRepository
                .findByAreaIdAndEnabledTrueOrderByNameAsc(areaId)
                .stream()
                .map(subArea -> new LocationOptionDto(
                        subArea.getId(),
                        subArea.getName()
                ))
                .toList();
    }

    public LocationSelectionDto resolveSelection(Long subAreaId) {
        if (subAreaId == null) {
            throw new IllegalArgumentException(
                    "Sub-area selection is required"
            );
        }

        var subArea = subAreaRepository
                .findByIdAndEnabledTrue(subAreaId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Selected sub-area is invalid or disabled"
                ));

        var area = areaRepository
                .findByIdAndEnabledTrue(subArea.getAreaId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Parent area is invalid or disabled"
                ));

        var city = cityRepository
                .findByIdAndEnabledTrue(area.getCityId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Parent city is invalid or disabled"
                ));

        var state = stateRepository
                .findByIdAndEnabledTrue(city.getStateId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Parent state is invalid or disabled"
                ));

        return new LocationSelectionDto(
                state.getId(),
                state.getName(),
                city.getId(),
                city.getName(),
                area.getId(),
                area.getName(),
                subArea.getId(),
                subArea.getName()
        );
    }
}