import { useState, useEffect, useCallback, useMemo, useRef, type Dispatch, type SetStateAction, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import PropertyCard from "@/components/PropertyCard";
import Footer from "@/components/Footer";
import { Search, Loader2, X, MapPin, SlidersHorizontal, ChevronDown, ChevronUp } from "lucide-react";
import {
  api,
  formatPrice,
  formatLocation,
  type LocationOption,
  type PropertyDto,
  type PropertyType,
  type FurnishingType,
  type ParkingType,
} from "@/lib/api";
import { useLocationOptions } from "@/hooks/use-location-options";

type ActivePropertyType = PropertyType | "ALL";
type SortOption = "relevance" | "price_asc" | "price_desc" | "newest";

const MAX_LOCATION_SUGGESTIONS = 8;

type LocationSuggestion =
    | { kind: "area"; area: LocationOption }
    | { kind: "subarea"; area: LocationOption; subArea: LocationOption };

// Hoisted to module scope (was previously defined inside the Properties
// component body) — a component defined inline gets a new function identity
// every render, which makes React treat it as a different component type
// and remount its subtree from scratch. That was silently discarding focus
// (and the in-progress keystroke) from the Min/Max rent inputs on every
// change, since those inputs live inside this component.
function FilterSection({
                         title,
                         open,
                         onToggle,
                         children,
                       }: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
      <div className="py-3 space-y-2">
        <button
            type="button"
            onClick={onToggle}
            className="flex items-center justify-between w-full text-left"
        >
          <span className="text-sm font-semibold">{title}</span>
          {open
              ? <ChevronUp className="h-4 w-4 text-muted-foreground" />
              : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
        </button>

        {open && children}
      </div>
  );
}

const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: "PG", label: "PG / Hostel" },
  { value: "ROOM", label: "Private Room" },
  { value: "FLAT", label: "Flat" },
  { value: "VILLA", label: "Villa" },
  { value: "FLATMATES", label: "Flatmates" },
];


const BHK_OPTIONS: { label: string; value: string }[] = [
  { label: "1 RK", value: "1_RK" },
  { label: "1 BHK", value: "1_BHK" },
  { label: "2 BHK", value: "2_BHK" },
  { label: "3 BHK", value: "3_BHK" },
  { label: "4 BHK", value: "4_BHK" },
  { label: "4+ BHK", value: "4_PLUS_BHK" },
];

const FURNISHING_OPTIONS = [
  { label: "Fully Furnished", value: "FULLY" },
  { label: "Semi Furnished", value: "SEMI" },
  { label: "Unfurnished", value: "UNFURNISHED" },
];

const TENANT_OPTIONS = ["Anyone", "Family", "Bachelor Male", "Bachelor Female", "Company"];

const PARKING_OPTIONS = [
  { label: "Bike", value: "BIKE" },
  { label: "Car", value: "CAR" },
  { label: "Both", value: "BOTH" },
  { label: "None", value: "NONE" },
];

const PET_OPTIONS = ["Allowed", "Not Allowed"];
const FOOD_OPTIONS = ["Meals Included", "Without Food", "Veg Only", "Non-Veg Allowed"];
const DRINKING_OPTIONS = ["Allowed", "Not Allowed"];

const AVAILABLE_FOR_OPTIONS = [
  { label: "Rent", value: "month" },
  { label: "Lease", value: "lease" },
  { label: "Day Basis", value: "day" },
];

const SECURITY_OPTIONS = ["Gated Security"];

const PG_FOR_OPTIONS = [
  { label: "Boys", value: "Boys" },
  { label: "Girls", value: "Girls" },
  { label: "Anyone", value: "Anyone" },
  { label: "Co-Living", value: "Colive" },
];

const SHARING_OPTIONS = [
  { label: "Single Occupancy", value: "Single" },
  { label: "Double Sharing", value: "Double" },
  { label: "Triple Sharing", value: "Triple" },
  { label: "Four Sharing", value: "Four" },
  { label: "Dormitory", value: "Dormitory" },
];

function toCardProps(p: PropertyDto) {
  return {
    id: p.id,
    title: p.title,
    location: formatLocation(p),
    price: formatPrice(p.price),
    type: p.type,
    beds: p.beds ?? undefined,
    baths: p.baths ?? undefined,
    area: p.squareFeet ?? undefined,
    images: p.images?.length ? p.images : undefined,
    image: p.images?.[0] ?? "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600",
    verified: p.isVerified ?? false,
    featured: p.isFeatured ?? false,
    contactNumber: p.contactNumber,
    ownerName: p.ownerName,
    isFavorite: p.isFeatured ?? false,
    amenities: p.amenities ?? [],
  };
}

const Properties = () => {
  const [searchParams] = useSearchParams();
  const initialType = (searchParams.get("type") as PropertyType | null) ?? "ALL";

  // Home sends the picked area/sub-area's name as `subArea`/`locality` (not
  // `q` — see the comment in fetchProperties below on why those stay
  // separate), so the search box needs to check those too or it shows blank
  // and the filter chip falls back to a generic "Selected area" label.
  const [searchQuery, setSearchQuery] = useState(
      searchParams.get("q") ??
      searchParams.get("subArea") ??
      searchParams.get("locality") ??
      ""
  );
  const [selectedType, setSelectedType] = useState<ActivePropertyType>(initialType);

  // Location filters carried over from the home page search (state/city
  // narrow the results, area/sub-area come from picking a suggestion below).
  const [selectedStateId, setSelectedStateId] = useState(searchParams.get("stateId") ?? "");
  const [selectedCityId, setSelectedCityId] = useState(searchParams.get("cityId") ?? "");
  const [selectedAreaId, setSelectedAreaId] = useState(searchParams.get("areaId") ?? "");
  const [selectedSubAreaId, setSelectedSubAreaId] = useState(searchParams.get("subAreaId") ?? "");

  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { states, cities, areas } = useLocationOptions(
      selectedStateId,
      selectedCityId,
      selectedAreaId
  );

  // Close the location suggestion dropdown on an outside click.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
          searchContainerRef.current &&
          !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // The search box doubles as the area/sub-area picker: as the user types,
  // suggest matching areas (and their sub-areas) for the current city.
  const locationSuggestions = useMemo<LocationSuggestion[]>(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];

    const results: LocationSuggestion[] = [];

    for (const area of areas) {
      if (area.name.toLowerCase().includes(query)) {
        results.push({ kind: "area", area });
      }

      for (const subArea of area.subAreas ?? []) {
        if (subArea.name.toLowerCase().includes(query)) {
          results.push({ kind: "subarea", area, subArea });
        }
      }

      if (results.length >= MAX_LOCATION_SUGGESTIONS) break;
    }

    return results.slice(0, MAX_LOCATION_SUGGESTIONS);
  }, [areas, searchQuery]);

  const handleSelectAreaSuggestion = (area: LocationOption) => {
    setSelectedAreaId(String(area.id));
    setSelectedSubAreaId("");
    setSearchQuery(area.name);
    setShowSuggestions(false);
  };

  const handleSelectSubAreaSuggestion = (
      area: LocationOption,
      subArea: LocationOption
  ) => {
    setSelectedAreaId(String(area.id));
    setSelectedSubAreaId(String(subArea.id));
    setSearchQuery(subArea.name);
    setShowSuggestions(false);
  };

  const handleClearLocation = () => {
    setSelectedAreaId("");
    setSelectedSubAreaId("");
    setSearchQuery("");
  };

  // The state/city carried over from the home page search (or picked here)
  // is a real, active filter even though it has no free-text or chip of its
  // own below — surface it so it doesn't look like nothing was searched.
  const selectedStateName = states.find(
      (state) => String(state.id) === selectedStateId
  )?.name;
  const selectedCityName = cities.find(
      (city) => String(city.id) === selectedCityId
  )?.name;
  const cityStateLabel = [selectedCityName, selectedStateName]
      .filter(Boolean)
      .join(", ");

  const handleClearCityState = () => {
    setSelectedStateId("");
    setSelectedCityId("");
  };

  const [selectedBhk, setSelectedBhk] = useState<string[]>([]);

  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [appliedMinPrice, setAppliedMinPrice] = useState("");
  const [appliedMaxPrice, setAppliedMaxPrice] = useState("");
  const [priceError, setPriceError] = useState("");

  const [selectedFurnishing, setSelectedFurnishing] = useState<string[]>([]);
  const [selectedTenants, setSelectedTenants] = useState<string[]>([]);
  const [selectedParking, setSelectedParking] = useState<string[]>([]);
  const [selectedPets, setSelectedPets] = useState<string[]>([]);
  const [selectedFood, setSelectedFood] = useState<string[]>([]);
  const [selectedDrinking, setSelectedDrinking] = useState<string[]>([]);
  const [selectedAvailableFor, setSelectedAvailableFor] = useState<string[]>([]);
  const [selectedSecurity, setSelectedSecurity] = useState<string[]>([]);
  const [selectedPgFor, setSelectedPgFor] = useState<string[]>([]);
  const [selectedSharing, setSelectedSharing] = useState<string[]>([]);

  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("relevance");

  const [openSections, setOpenSections] = useState({
    price: true,
    status: true,
    bhk: false,
    furnishing: false,
    tenant: false,
    parking: false,
    pets: false,
    food: false,
    drinking: false,
    availableFor: false,
    security: false,
    pgFor: false,
    sharing: false,
  });

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [properties, setProperties] = useState<PropertyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isPg = selectedType === "PG";
  const isRoom = selectedType === "ROOM";
  const isFlatOrVilla = selectedType === "FLAT" || selectedType === "VILLA";
  const hasSpecificType = selectedType !== "ALL";

  const selectedTypeLabel =
      selectedType === "ALL"
          ? "All properties"
          : PROPERTY_TYPES.find((type) => type.value === selectedType)?.label ?? "All properties";

  const hasAppliedPriceFilter = appliedMinPrice.trim() !== "" || appliedMaxPrice.trim() !== "";

  const priceDirty =
      minPriceInput.trim() !== appliedMinPrice.trim() ||
      maxPriceInput.trim() !== appliedMaxPrice.trim();

  const toNumberOrUndefined = (value: string) => {
    const parsed = Number(value);
    return value.trim() !== "" && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
  };

  const toggleValue = <T extends string,>(setter: Dispatch<SetStateAction<T[]>>, value: T) => {
    setter((prev) => prev.includes(value) ? prev.filter((x) => x !== value) : [...prev, value]);
  };

  const clearPropertySpecificFilters = (nextType: ActivePropertyType) => {
    if (nextType === "ALL") {
      setSelectedBhk([]);
      setSelectedFurnishing([]);
      setSelectedTenants([]);
      setSelectedParking([]);
      setSelectedPets([]);
      setSelectedFood([]);
      setSelectedDrinking([]);
      setSelectedAvailableFor([]);
      setSelectedSecurity([]);
      setSelectedPgFor([]);
      setSelectedSharing([]);
      return;
    }

    if (nextType === "PG") {
      setSelectedBhk([]);
      setSelectedFurnishing([]);
      setSelectedTenants([]);
      setSelectedParking([]);
      setSelectedPets([]);
      setSelectedAvailableFor([]);
      return;
    }

    setSelectedPgFor([]);
    setSelectedSharing([]);
    setSelectedDrinking([]);

    if (nextType === "ROOM") {
      setSelectedBhk([]);
      setSelectedParking([]);
    }
  };

  const handleTypeChange = (nextType: ActivePropertyType) => {
    setSelectedType(nextType);
    clearPropertySpecificFilters(nextType);
  };

  const handleApplyPriceRange = () => {
    const min = toNumberOrUndefined(minPriceInput);
    const max = toNumberOrUndefined(maxPriceInput);

    if (min !== undefined && max !== undefined && min > max) {
      setPriceError("Min rent cannot be greater than max rent.");
      return;
    }

    const normalizedMin = min !== undefined ? String(min) : "";
    const normalizedMax = max !== undefined ? String(max) : "";

    setPriceError("");
    setMinPriceInput(normalizedMin);
    setMaxPriceInput(normalizedMax);
    setAppliedMinPrice(normalizedMin);
    setAppliedMaxPrice(normalizedMax);
  };

  const handleClearPriceRange = () => {
    setPriceError("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setAppliedMinPrice("");
    setAppliedMaxPrice("");
  };

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    setError(null);

    // A picked area/sub-area is a precise structural filter; pairing it with
    // the same text as a `q` search would AND two independent predicates
    // together and can wrongly exclude valid matches. Only send `q` for
    // genuine free-text search (no area/sub-area selected).
    const hasStructuredLocation = Boolean(selectedAreaId || selectedSubAreaId);

    try {
      const data = await api.getProperties({
        q: !hasStructuredLocation && searchQuery.trim() ? searchQuery.trim() : undefined,
        stateId: toNumberOrUndefined(selectedStateId),
        cityId: toNumberOrUndefined(selectedCityId),
        areaId: toNumberOrUndefined(selectedAreaId),
        subAreaId: toNumberOrUndefined(selectedSubAreaId),
        types: selectedType !== "ALL" ? [selectedType] : undefined,
        minPrice: toNumberOrUndefined(appliedMinPrice),
        maxPrice: toNumberOrUndefined(appliedMaxPrice),
        bhkTypes: isFlatOrVilla && selectedBhk.length ? selectedBhk : undefined,
        furnishing: !isPg && selectedFurnishing.length ? selectedFurnishing as FurnishingType[] : undefined,
        parking: isFlatOrVilla && selectedParking.length ? selectedParking as ParkingType[] : undefined,
        tenants: !isPg && selectedTenants.length ? selectedTenants : undefined,
        pets: !isPg && selectedPets.length ? selectedPets : undefined,
        food: hasSpecificType && selectedFood.length ? selectedFood : undefined,
        drinking: isPg && selectedDrinking.length ? selectedDrinking : undefined,
        priceUnits: !isPg && selectedAvailableFor.length ? selectedAvailableFor : undefined,
        security: hasSpecificType && selectedSecurity.length ? selectedSecurity : undefined,
        pgFor: isPg && selectedPgFor.length ? selectedPgFor : undefined,
        sharing: isPg && selectedSharing.length ? selectedSharing : undefined,
        verifiedOnly: verifiedOnly || undefined,
        sort: sortBy !== "relevance" ? sortBy : undefined,
      });

      try {
        const favorites = await api.getFavorites();
        setFavoriteIds(new Set(favorites.map((p) => p.id)));
      } catch {
        // Ignore if user is not logged in.
      }

      const sorted = [...data];

      if (sortBy === "price_asc") {
        sorted.sort((a, b) => Number(a.price ?? 0) - Number(b.price ?? 0));
      }

      if (sortBy === "price_desc") {
        sorted.sort((a, b) => Number(b.price ?? 0) - Number(a.price ?? 0));
      }

      if (sortBy === "newest") {
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }

      setProperties(sorted);
    } catch {
      setError("Failed to load properties. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [
    searchQuery,
    selectedStateId,
    selectedCityId,
    selectedAreaId,
    selectedSubAreaId,
    selectedType,
    appliedMinPrice,
    appliedMaxPrice,
    selectedBhk,
    selectedFurnishing,
    selectedTenants,
    selectedParking,
    selectedPets,
    selectedFood,
    selectedDrinking,
    selectedAvailableFor,
    selectedSecurity,
    selectedPgFor,
    selectedSharing,
    verifiedOnly,
    sortBy,
    isPg,
    isFlatOrVilla,
    hasSpecificType,
  ]);

  useEffect(() => {
    const timer = setTimeout(fetchProperties, 300);
    return () => clearTimeout(timer);
  }, [fetchProperties]);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClearAll = () => {
    setSearchQuery("");
    setSelectedStateId("");
    setSelectedCityId("");
    setSelectedAreaId("");
    setSelectedSubAreaId("");
    setSelectedType("ALL");
    setSelectedBhk([]);
    setMinPriceInput("");
    setMaxPriceInput("");
    setAppliedMinPrice("");
    setAppliedMaxPrice("");
    setPriceError("");
    setSelectedFurnishing([]);
    setSelectedTenants([]);
    setSelectedParking([]);
    setSelectedPets([]);
    setSelectedFood([]);
    setSelectedDrinking([]);
    setSelectedAvailableFor([]);
    setSelectedSecurity([]);
    setSelectedPgFor([]);
    setSelectedSharing([]);
    setVerifiedOnly(false);
    setSortBy("relevance");
  };

  const activeFilterCount =
      (selectedType !== "ALL" ? 1 : 0) +
      (selectedStateId || selectedCityId ? 1 : 0) +
      (selectedAreaId || selectedSubAreaId ? 1 : 0) +
      selectedBhk.length +
      selectedFurnishing.length +
      selectedTenants.length +
      selectedParking.length +
      selectedPets.length +
      selectedFood.length +
      selectedDrinking.length +
      selectedAvailableFor.length +
      selectedSecurity.length +
      selectedPgFor.length +
      selectedSharing.length +
      (verifiedOnly ? 1 : 0) +
      (hasAppliedPriceFilter ? 1 : 0);

  const renderCheckboxGroup = (
      options: { label: string; value: string }[] | string[],
      selected: string[],
      setter: Dispatch<SetStateAction<string[]>>,
  ) => (
      <div className="space-y-2.5 pt-1 pb-1">
        {options.map((option) => {
          const value = typeof option === "string" ? option : option.value;
          const label = typeof option === "string" ? option : option.label;

          return (
              <label key={value} className="flex items-center gap-2.5 cursor-pointer group">
                <Checkbox
                    checked={selected.includes(value)}
                    onCheckedChange={() => toggleValue(setter, value)}
                    className="border-gray-300 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <span className="text-sm group-hover:text-primary transition-colors">{label}</span>
              </label>
          );
        })}
      </div>
  );

  const renderPillGroup = (
      options: { label: string; value: string }[],
      selected: string[],
      setter: Dispatch<SetStateAction<string[]>>,
  ) => (
      <div className="flex flex-wrap gap-2 pt-1 pb-1">
        {options.map((option) => (
            <button
                key={option.value}
                type="button"
                onClick={() => toggleValue(setter, option.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    selected.includes(option.value)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                }`}
            >
              {option.label}
            </button>
        ))}
      </div>
  );

  const chip = (label: string, onRemove: () => void) => (
      <Badge
          key={label}
          variant="secondary"
          className="pl-2.5 pr-1.5 py-1 gap-1 text-xs cursor-pointer"
          onClick={onRemove}
      >
        {label} <X className="h-3 w-3" />
      </Badge>
  );

  const renderSidebarContent = (onClose?: () => void) => (
      <div className="flex max-h-[calc(100vh-7rem)] min-h-0 flex-col bg-white">
        <div className="shrink-0 border-b border-border p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-base">Filters</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {selectedType === "ALL" ? "All properties shown" : `Filters for ${selectedTypeLabel}`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {activeFilterCount > 0 && (
                  <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-xs text-primary font-medium hover:underline"
                  >
                    Reset
                  </button>
              )}

              {onClose && (
                  <button type="button" onClick={onClose}>
                    <X className="h-5 w-5" />
                  </button>
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-sm font-semibold">Property Type</span>

              {selectedType !== "ALL" && (
                  <button
                      type="button"
                      onClick={() => handleTypeChange("ALL")}
                      className="text-xs text-primary hover:underline"
                  >
                    Show all
                  </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {PROPERTY_TYPES.map(({ value, label }) => (
                  <button
                      key={value}
                      type="button"
                      onClick={() => handleTypeChange(value)}
                      className={`flex min-h-10 items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition-all sm:text-sm ${
                          selectedType === value
                              ? "border-primary bg-primary/10 text-primary shadow-sm"
                              : "border-border bg-background text-foreground hover:border-primary/60 hover:bg-muted/50"
                      }`}
                  >
                    <span>{label}</span>
                    <span
                        className={`ml-2 h-4 w-4 shrink-0 rounded-full border ${
                            selectedType === value
                                ? "border-primary bg-primary"
                                : "border-muted-foreground/30"
                        }`}
                    />
                  </button>
              ))}
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-4">
          <FilterSection open={openSections.price} onToggle={() => toggleSection("price")} title="Rent Range">
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Min</label>
                  <Input
                      type="number"
                      min={0}
                      placeholder="Min"
                      value={minPriceInput}
                      onChange={(e) => {
                        setPriceError("");
                        setMinPriceInput(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleApplyPriceRange();
                      }}
                      className="h-9 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Max</label>
                  <Input
                      type="number"
                      min={0}
                      placeholder="Max"
                      value={maxPriceInput}
                      onChange={(e) => {
                        setPriceError("");
                        setMaxPriceInput(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleApplyPriceRange();
                      }}
                      className="h-9 text-sm"
                  />
                </div>

                <Button
                    type="button"
                    size="sm"
                    className="h-9 px-3"
                    onClick={handleApplyPriceRange}
                    disabled={!priceDirty}
                >
                  Go
                </Button>
              </div>

              {priceError && (
                  <p className="text-[11px] text-destructive">{priceError}</p>
              )}

              {!priceError && priceDirty && (
                  <p className="text-[11px] text-muted-foreground">
                    Click Go to apply the rent range.
                  </p>
              )}

              {!priceError && !priceDirty && hasAppliedPriceFilter && (
                  <p className="text-[11px] text-muted-foreground">
                    Applied:{" "}
                    <span className="font-medium text-foreground">
                  {appliedMinPrice ? formatPrice(Number(appliedMinPrice)) : "₹0"} –{" "}
                      {appliedMaxPrice ? formatPrice(Number(appliedMaxPrice)) : "No max"}
                </span>
                    <button
                        type="button"
                        onClick={handleClearPriceRange}
                        className="ml-2 text-primary hover:underline"
                    >
                      Clear
                    </button>
                  </p>
              )}

              {!priceError && !priceDirty && !hasAppliedPriceFilter && (
                  <p className="text-[11px] text-muted-foreground">
                    No rent range applied.
                  </p>
              )}
            </div>
          </FilterSection>

          <FilterSection open={openSections.status} onToggle={() => toggleSection("status")} title="Listing Status">
            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <Checkbox
                    checked={verifiedOnly}
                    onCheckedChange={(v) => setVerifiedOnly(!!v)}
                    className="border-primary data-[state=checked]:bg-primary"
                />
                <span className="text-sm font-medium">Verified only</span>
              </label>
            </div>
          </FilterSection>

          {!hasSpecificType && (
              <div className="py-4">
                <div className="rounded-lg border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground leading-relaxed">
                  Select PG, Private Room, Flat, or Villa to unlock matching advanced filters.
                </div>
              </div>
          )}

          {isPg && (
              <>
                <FilterSection open={openSections.pgFor} onToggle={() => toggleSection("pgFor")} title="PG For">
                  {renderCheckboxGroup(PG_FOR_OPTIONS, selectedPgFor, setSelectedPgFor)}
                </FilterSection>

                <FilterSection open={openSections.sharing} onToggle={() => toggleSection("sharing")} title="PG Room Type">
                  {renderCheckboxGroup(SHARING_OPTIONS, selectedSharing, setSelectedSharing)}
                </FilterSection>

                <FilterSection open={openSections.food} onToggle={() => toggleSection("food")} title="Food">
                  {renderCheckboxGroup(FOOD_OPTIONS, selectedFood, setSelectedFood)}
                </FilterSection>

                <FilterSection open={openSections.drinking} onToggle={() => toggleSection("drinking")} title="Drinking">
                  {renderCheckboxGroup(DRINKING_OPTIONS, selectedDrinking, setSelectedDrinking)}
                </FilterSection>

                <FilterSection open={openSections.security} onToggle={() => toggleSection("security")} title="Security">
                  {renderCheckboxGroup(SECURITY_OPTIONS, selectedSecurity, setSelectedSecurity)}
                </FilterSection>
              </>
          )}

          {isFlatOrVilla && (
              <>
                <FilterSection open={openSections.bhk} onToggle={() => toggleSection("bhk")} title="BHK Type">
                  {renderPillGroup(BHK_OPTIONS, selectedBhk, setSelectedBhk)}
                </FilterSection>

                <FilterSection open={openSections.furnishing} onToggle={() => toggleSection("furnishing")} title="Furnishing">
                  {renderCheckboxGroup(FURNISHING_OPTIONS, selectedFurnishing, setSelectedFurnishing)}
                </FilterSection>

                <FilterSection open={openSections.tenant} onToggle={() => toggleSection("tenant")} title="Tenant Preference">
                  {renderCheckboxGroup(TENANT_OPTIONS, selectedTenants, setSelectedTenants)}
                </FilterSection>

                <FilterSection open={openSections.parking} onToggle={() => toggleSection("parking")} title="Parking">
                  {renderCheckboxGroup(PARKING_OPTIONS, selectedParking, setSelectedParking)}
                </FilterSection>

                <FilterSection open={openSections.pets} onToggle={() => toggleSection("pets")} title="Pets">
                  {renderCheckboxGroup(PET_OPTIONS, selectedPets, setSelectedPets)}
                </FilterSection>

                <FilterSection open={openSections.food} onToggle={() => toggleSection("food")} title="Food">
                  {renderCheckboxGroup(
                      FOOD_OPTIONS.filter((option) => option !== "Meals Included" && option !== "Without Food"),
                      selectedFood,
                      setSelectedFood
                  )}
                </FilterSection>

                <FilterSection open={openSections.availableFor} onToggle={() => toggleSection("availableFor")} title="Rent / Lease">
                  {renderCheckboxGroup(AVAILABLE_FOR_OPTIONS, selectedAvailableFor, setSelectedAvailableFor)}
                </FilterSection>

                <FilterSection open={openSections.security} onToggle={() => toggleSection("security")} title="Security">
                  {renderCheckboxGroup(SECURITY_OPTIONS, selectedSecurity, setSelectedSecurity)}
                </FilterSection>
              </>
          )}

          {isRoom && (
              <>
                <FilterSection open={openSections.furnishing} onToggle={() => toggleSection("furnishing")} title="Furnishing">
                  {renderCheckboxGroup(FURNISHING_OPTIONS, selectedFurnishing, setSelectedFurnishing)}
                </FilterSection>

                <FilterSection open={openSections.tenant} onToggle={() => toggleSection("tenant")} title="Tenant Preference">
                  {renderCheckboxGroup(TENANT_OPTIONS, selectedTenants, setSelectedTenants)}
                </FilterSection>

                <FilterSection open={openSections.pets} onToggle={() => toggleSection("pets")} title="Pets">
                  {renderCheckboxGroup(PET_OPTIONS, selectedPets, setSelectedPets)}
                </FilterSection>

                <FilterSection open={openSections.food} onToggle={() => toggleSection("food")} title="Food">
                  {renderCheckboxGroup(
                      FOOD_OPTIONS.filter((option) => option !== "Meals Included" && option !== "Without Food"),
                      selectedFood,
                      setSelectedFood
                  )}
                </FilterSection>

                <FilterSection open={openSections.availableFor} onToggle={() => toggleSection("availableFor")} title="Rent / Lease">
                  {renderCheckboxGroup(AVAILABLE_FOR_OPTIONS, selectedAvailableFor, setSelectedAvailableFor)}
                </FilterSection>

                <FilterSection open={openSections.security} onToggle={() => toggleSection("security")} title="Security">
                  {renderCheckboxGroup(SECURITY_OPTIONS, selectedSecurity, setSelectedSecurity)}
                </FilterSection>
              </>
          )}
        </div>

        <div className="shrink-0 border-t border-border bg-white p-3">
          <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {activeFilterCount > 0
                ? `${activeFilterCount} filter${activeFilterCount > 1 ? "s" : ""} active`
                : "No filters active"}
          </span>

            {onClose && (
                <Button
                    type="button"
                    size="sm"
                    className="h-8 px-3"
                    onClick={onClose}
                >
                  Done
                </Button>
            )}
          </div>
        </div>
      </div>
  );

  return (
      <div className="min-h-screen bg-muted/30">
        <Header />

        <div className="bg-white border-b border-border shadow-sm sticky top-0 z-30">
          <div className="container py-2">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_auto_auto] gap-1.5 items-center">
              <div className="relative min-w-0" ref={searchContainerRef}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-3.5 w-3.5" />
                <Input
                    placeholder="Search city, locality, landmark..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSelectedAreaId("");
                      setSelectedSubAreaId("");
                      setShowSuggestions(true);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setShowSuggestions(false);
                        fetchProperties();
                      }
                      if (e.key === "Escape") setShowSuggestions(false);
                    }}
                    className="pl-9 h-9 text-sm"
                />

                {showSuggestions && locationSuggestions.length > 0 && (
                    <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border bg-white shadow-lg">
                      {locationSuggestions.map((suggestion) =>
                          suggestion.kind === "area" ? (
                              <button
                                  key={`area-${suggestion.area.id}`}
                                  type="button"
                                  onClick={() => handleSelectAreaSuggestion(suggestion.area)}
                                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-muted"
                              >
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                                <span className="font-medium">{suggestion.area.name}</span>
                                <span className="ml-auto shrink-0 text-xs text-muted-foreground">Area</span>
                              </button>
                          ) : (
                              <button
                                  key={`subarea-${suggestion.subArea.id}`}
                                  type="button"
                                  onClick={() =>
                                      handleSelectSubAreaSuggestion(suggestion.area, suggestion.subArea)
                                  }
                                  className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-muted"
                              >
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                <span className="font-medium">{suggestion.subArea.name}</span>
                                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                              {suggestion.area.name}
                            </span>
                              </button>
                          )
                      )}
                    </div>
                )}
              </div>

              <Button className="h-9 px-4 text-sm bg-primary text-primary-foreground" onClick={fetchProperties} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
              </Button>

              <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 text-sm border border-border rounded-lg px-2.5 bg-white focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="newest">Sort: Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>

              <Button
                  variant="outline"
                  size="sm"
                  className="md:hidden h-9 relative"
                  onClick={() => setShowMobileFilters(true)}
              >
                <SlidersHorizontal className="h-4 w-4 mr-1" />
                Filters

                {activeFilterCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
                  {activeFilterCount}
                </span>
                )}
              </Button>
            </div>

            {activeFilterCount > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {cityStateLabel && chip(cityStateLabel, handleClearCityState)}

                  {selectedType !== "ALL" && chip(selectedTypeLabel, () => handleTypeChange("ALL"))}

                  {(selectedAreaId || selectedSubAreaId) &&
                      chip(searchQuery || "Selected area", handleClearLocation)}

                  {hasAppliedPriceFilter && chip(
                      `${appliedMinPrice ? formatPrice(Number(appliedMinPrice)) : "₹0"} – ${appliedMaxPrice ? formatPrice(Number(appliedMaxPrice)) : "No max"}`,
                      handleClearPriceRange
                  )}

                  {selectedBhk.map((b) =>
                      chip(BHK_OPTIONS.find((o) => o.value === b)?.label ?? b, () => toggleValue(setSelectedBhk, b))
                  )}

                  {selectedFurnishing.map((f) =>
                      chip(FURNISHING_OPTIONS.find((o) => o.value === f)?.label ?? f, () => toggleValue(setSelectedFurnishing, f))
                  )}

                  {selectedTenants.map((t) => chip(t, () => toggleValue(setSelectedTenants, t)))}

                  {selectedParking.map((p) =>
                      chip(PARKING_OPTIONS.find((o) => o.value === p)?.label ?? p, () => toggleValue(setSelectedParking, p))
                  )}

                  {selectedPets.map((p) => chip(`Pets ${p}`, () => toggleValue(setSelectedPets, p)))}
                  {selectedFood.map((f) => chip(f, () => toggleValue(setSelectedFood, f)))}
                  {selectedDrinking.map((d) => chip(`Drinking ${d}`, () => toggleValue(setSelectedDrinking, d)))}

                  {selectedAvailableFor.map((a) =>
                      chip(AVAILABLE_FOR_OPTIONS.find((o) => o.value === a)?.label ?? a, () => toggleValue(setSelectedAvailableFor, a))
                  )}

                  {selectedSecurity.map((s) => chip(s, () => toggleValue(setSelectedSecurity, s)))}

                  {selectedPgFor.map((p) =>
                      chip(`PG for ${PG_FOR_OPTIONS.find((o) => o.value === p)?.label ?? p}`, () => toggleValue(setSelectedPgFor, p))
                  )}

                  {selectedSharing.map((s) =>
                      chip(SHARING_OPTIONS.find((o) => o.value === s)?.label ?? s, () => toggleValue(setSelectedSharing, s))
                  )}

                  {verifiedOnly && chip("Verified only", () => setVerifiedOnly(false))}
                </div>
            )}
          </div>
        </div>

        <div className="container py-5">
          <div className="flex gap-5 items-start">
            <aside className="hidden md:block w-72 flex-shrink-0 sticky top-24">
              <div className="overflow-hidden rounded-xl border border-border bg-white shadow-soft">
                {renderSidebarContent()}
              </div>
            </aside>

            <main className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-3 mb-4">
                <p className="text-sm font-medium">
                  {loading ? "Loading..." : (
                      <>
                        Showing <span className="text-primary font-bold">{properties.length}</span>{" "}
                        propert{properties.length === 1 ? "y" : "ies"}
                        {searchQuery && <> for <span className="font-semibold">{searchQuery}</span></>}
                        {cityStateLabel && <> in <span className="font-semibold">{cityStateLabel}</span></>}
                      </>
                  )}
                </p>

                <Button
                    variant="outline"
                    size="sm"
                    className="hidden md:flex"
                    onClick={handleClearAll}
                    disabled={activeFilterCount === 0 && !searchQuery}
                >
                  Clear all
                </Button>
              </div>

              {loading && (
                  <div className="flex flex-col items-center justify-center py-24 gap-3">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-muted-foreground text-sm">Finding properties...</p>
                  </div>
              )}

              {error && !loading && (
                  <div className="text-center py-16 bg-white rounded-xl border border-border">
                    <p className="text-muted-foreground mb-4">{error}</p>
                    <Button variant="outline" onClick={fetchProperties}>Retry</Button>
                  </div>
              )}

              {!loading && !error && properties.length === 0 && (
                  <div className="text-center py-16 bg-white rounded-xl border border-border">
                    <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-40" />
                    <p className="text-lg font-medium mb-1">No properties found</p>
                    <p className="text-muted-foreground text-sm mb-5">
                      Try changing the property type, rent range, or search area.
                    </p>
                    <Button variant="outline" onClick={handleClearAll}>Clear All Filters</Button>
                  </div>
              )}

              {!loading && !error && properties.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {properties.map((p) => (
                        <PropertyCard
                            key={p.id}
                            {...toCardProps(p)}
                            isFavorite={favoriteIds.has(p.id)}
                        />
                    ))}
                  </div>
              )}
            </main>
          </div>
        </div>

        {showMobileFilters && (
            <div
                className="fixed inset-0 z-50 bg-black/50 md:hidden"
                onClick={() => setShowMobileFilters(false)}
            >
              <div
                  className="absolute right-0 top-0 h-full w-80 overflow-hidden bg-white shadow-large"
                  onClick={(e) => e.stopPropagation()}
              >
                {renderSidebarContent(() => setShowMobileFilters(false))}
              </div>
            </div>
        )}

        <Footer />
      </div>
  );
};

export default Properties;