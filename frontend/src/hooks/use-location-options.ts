import { useEffect, useState } from "react";
import { api, type LocationOption } from "@/lib/api";

function parseId(value?: string): number | null {
    if (!value) return null;

    const parsed = Number(value);

    return Number.isInteger(parsed) && parsed > 0
        ? parsed
        : null;
}

export function useLocationOptions(
    stateId?: string,
    cityId?: string,
    areaId?: string
) {
    const [states, setStates] = useState<LocationOption[]>([]);
    const [cities, setCities] = useState<LocationOption[]>([]);
    const [areas, setAreas] = useState<LocationOption[]>([]);
    const [subAreas, setSubAreas] = useState<LocationOption[]>([]);

    const [loadingStates, setLoadingStates] = useState(true);
    const [loadingCities, setLoadingCities] = useState(false);
    const [loadingAreas, setLoadingAreas] = useState(false);
    const [loadingSubAreas, setLoadingSubAreas] = useState(false);

    // Load states when the page opens.
    useEffect(() => {
        let active = true;

        setLoadingStates(true);

        api.getLocationStates()
            .then((data) => {
                if (active) setStates(data);
            })
            .catch(() => {
                if (active) setStates([]);
            })
            .finally(() => {
                if (active) setLoadingStates(false);
            });

        return () => {
            active = false;
        };
    }, []);

    // Load cities whenever the selected state changes.
    useEffect(() => {
        let active = true;
        const selectedStateId = parseId(stateId);

        setCities([]);
        setAreas([]);
        setSubAreas([]);

        if (selectedStateId === null) {
            setLoadingCities(false);
            return () => {
                active = false;
            };
        }

        setLoadingCities(true);

        api.getLocationCities(selectedStateId)
            .then((data) => {
                if (active) setCities(data);
            })
            .catch(() => {
                if (active) setCities([]);
            })
            .finally(() => {
                if (active) setLoadingCities(false);
            });

        return () => {
            active = false;
        };
    }, [stateId]);

    // Load main areas whenever the selected city changes.
    useEffect(() => {
        let active = true;
        const selectedCityId = parseId(cityId);

        setAreas([]);
        setSubAreas([]);

        if (selectedCityId === null) {
            setLoadingAreas(false);
            return () => {
                active = false;
            };
        }

        setLoadingAreas(true);

        api.getLocationAreas(selectedCityId)
            .then((data) => {
                if (active) setAreas(data);
            })
            .catch(() => {
                if (active) setAreas([]);
            })
            .finally(() => {
                if (active) setLoadingAreas(false);
            });

        return () => {
            active = false;
        };
    }, [cityId]);

    // Load sub-areas whenever the selected main area changes.
    useEffect(() => {
        let active = true;
        const selectedAreaId = parseId(areaId);

        setSubAreas([]);

        if (selectedAreaId === null) {
            setLoadingSubAreas(false);
            return () => {
                active = false;
            };
        }

        setLoadingSubAreas(true);

        api.getLocationSubAreas(selectedAreaId)
            .then((data) => {
                if (active) setSubAreas(data);
            })
            .catch(() => {
                if (active) setSubAreas([]);
            })
            .finally(() => {
                if (active) setLoadingSubAreas(false);
            });

        return () => {
            active = false;
        };
    }, [areaId]);

    return {
        states,
        cities,
        areas,
        subAreas,
        loadingStates,
        loadingCities,
        loadingAreas,
        loadingSubAreas,
    };
}