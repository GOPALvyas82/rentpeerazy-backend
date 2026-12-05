import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  api,
  type LocationOption,
  type Property,
  type PropertyType,
} from "@/lib/api";
import { useLocationOptions } from "@/hooks/use-location-options";
import { DEFAULT_STATE_ID, DEFAULT_CITY_ID } from "@/hooks/use-default-location";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Home,
  IndianRupee,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  PG: "PG / Hostel",
  ROOM: "Private Room",
  FLAT: "Flat",
  VILLA: "Villa",
  APARTMENT: "Apartment",
  COMMERCIAL: "Commercial",
};

const PROPERTY_TYPE_CHIPS: {
  value: PropertyType;
  label: string;
}[] = [
  { value: "PG", label: "PG / Hostel" },
  { value: "ROOM", label: "Private Room" },
  { value: "FLAT", label: "Flat" },
  { value: "VILLA", label: "Villa" },
];

const MAX_LOCATION_SUGGESTIONS = 8;

type LocationSuggestion =
    | { kind: "area"; area: LocationOption }
    | { kind: "subarea"; area: LocationOption; subArea: LocationOption };

type HomeSortOption =
    | "relevance"
    | "newest"
    | "price_asc"
    | "price_desc";

const HOME_SORT_OPTIONS: {
  value: HomeSortOption;
  label: string;
}[] = [
  { value: "relevance", label: "Sort: Relevance" },
  { value: "newest", label: "Sort: Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

function formatPrice(price?: number | null) {
  if (price == null) return "₹0";
  return `₹${price.toLocaleString("en-IN")}`;
}

function getLocation(property: Property) {
  return [property.locality, property.city].filter(Boolean).join(", ") || "Location not added";
}

function getPropertyTypeLabel(type?: string | null) {
  if (!type) return "Property";
  return PROPERTY_TYPE_LABELS[type] ?? type;
}

function getPropertyImage(property: Property) {
  if (property.images?.length) return property.images[0];
  return "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?q=80&w=1200&auto=format&fit=crop";
}

const Index = () => {
  const navigate = useNavigate();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [searchText, setSearchText] = useState("");

  // We currently only serve Rajasthan/Jaipur, so default the State/City
  // fields to that instead of making everyone pick it manually. Using the
  // known ID as the initial value (rather than resolving it from the API
  // response after the fact) means the field already shows the right
  // selection on first render, with no "All States"/"All Cities" flash.
  const [selectedStateId, setSelectedStateId] = useState(DEFAULT_STATE_ID);
  const [selectedCityId, setSelectedCityId] = useState(DEFAULT_CITY_ID);
  const [selectedAreaId, setSelectedAreaId] = useState("");
  const [selectedSubAreaId, setSelectedSubAreaId] = useState("");

  const [selectedType, setSelectedType] =
      useState<"ALL" | PropertyType>("ALL");

  const [sortBy, setSortBy] =
      useState<HomeSortOption>("relevance");

  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const {
    states,
    cities,
    areas,
    subAreas,
    loadingStates,
    loadingCities,
    loadingAreas,
    loadingSubAreas,
  } = useLocationOptions(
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
  // suggest matching areas (and their sub-areas) for the selected city.
  const locationSuggestions = useMemo<LocationSuggestion[]>(() => {
    const query = searchText.trim().toLowerCase();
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
  }, [areas, searchText]);

  const handleSelectAreaSuggestion = (area: LocationOption) => {
    setSelectedAreaId(String(area.id));
    setSelectedSubAreaId("");
    setSearchText(area.name);
    setShowSuggestions(false);
  };

  const handleSelectSubAreaSuggestion = (
      area: LocationOption,
      subArea: LocationOption
  ) => {
    setSelectedAreaId(String(area.id));
    setSelectedSubAreaId(String(subArea.id));
    setSearchText(subArea.name);
    setShowSuggestions(false);
  };

  useEffect(() => {
    setLoadingProperties(true);

    api
        .getProperties()
        .then((data) => {
          setProperties(Array.isArray(data) ? data : []);
        })
        .catch(() => {
          setProperties([]);
        })
        .finally(() => {
          setLoadingProperties(false);
        });
  }, []);


  const featuredProperties = useMemo(() => {
    const featured = properties.filter((property) => property.isFeatured);
    if (featured.length > 0) return featured.slice(0, 4);
    return properties.slice(0, 4);
  }, [properties]);

  const totalProperties = properties.length;
  const verifiedProperties = properties.filter((property) => property.isVerified).length;
  const uniqueCities = new Set(properties.map((property) => property.city).filter(Boolean)).size;
  const avgPrice =
      properties.length > 0
          ? Math.round(
              properties.reduce((sum, property) => sum + (property.price ?? 0), 0) /
              properties.length
          )
          : 0;

  const handleSearch = () => {
    const params = new URLSearchParams();

    const selectedState = states.find(
        (state) => String(state.id) === selectedStateId
    );

    const selectedCity = cities.find(
        (city) => String(city.id) === selectedCityId
    );

    const selectedArea = areas.find(
        (area) => String(area.id) === selectedAreaId
    );

    const selectedSubArea = subAreas.find(
        (subArea) => String(subArea.id) === selectedSubAreaId
    );

    // A picked area/sub-area is a precise structural filter; pairing it with
    // the same text as a `q` search would AND two independent predicates
    // together and can wrongly exclude valid matches. Only send `q` for
    // genuine free-text search (no area/sub-area selected).
    if (searchText.trim() && !selectedArea && !selectedSubArea) {
      params.set("q", searchText.trim());
    }

    if (selectedState) {
      params.set("stateId", String(selectedState.id));
      params.set("state", selectedState.name);
    }

    if (selectedCity) {
      params.set("cityId", String(selectedCity.id));
      params.set("city", selectedCity.name);
    }

    if (selectedArea) {
      params.set("areaId", String(selectedArea.id));
      params.set("locality", selectedArea.name);
    }

    if (selectedSubArea) {
      params.set("subAreaId", String(selectedSubArea.id));
      params.set("subArea", selectedSubArea.name);
    }

    if (selectedType !== "ALL") {
      params.set("type", selectedType);
    }

    if (sortBy !== "relevance") {
      params.set("sort", sortBy);
    }

    navigate(
        `/properties${params.toString() ? `?${params.toString()}` : ""}`
    );
  };

  const serviceCards = [
    {
      icon: Wallet,
      title: "No Brokerage",
      description: "Skip middlemen. Talk directly to owners and save money.",
      badge: "Most Loved",
    },
    {
      icon: ShieldCheck,
      title: "Safer Listings",
      description: "Cleaner listings with more trust signals and verified properties.",
      badge: "Trusted",
    },
    {
      icon: TrendingUp,
      title: "Smart Discovery",
      description: "Find PGs, flats, rooms, and villas based on your vibe and budget.",
      badge: "Smart",
    },
    {
      icon: HeartHandshake,
      title: "Owner Friendly",
      description: "Post faster, manage leads better, and grow visibility with ease.",
      badge: "Smooth",
    },
  ];

  const testimonialCards = [
    {
      name: "Priya Sharma",
      city: "Bangalore",
      text: "Found my rental without any broker drama. Clean experience and very easy search.",
    },
    {
      name: "Rahul Kumar",
      city: "Delhi",
      text: "The UI feels modern and I could shortlist properties much faster than other sites.",
    },
    {
      name: "Arjun Patel",
      city: "Mumbai",
      text: "As an owner, posting and managing listings feels simple and actually enjoyable.",
    },
  ];

  return (
      <div className="min-h-screen bg-[#f8fbf8] text-foreground">
        <Header />

        <main>
          {/* HERO */}
          <section className="relative overflow-hidden border-b bg-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.15),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.12),transparent_30%)]" />
            <div className="absolute -left-20 top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute right-0 top-10 h-64 w-64 rounded-full bg-emerald-100 blur-3xl" />

            <div className="container relative py-10 md:py-16 lg:py-20">
              <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="max-w-2xl">
                  <Badge className="mb-5 rounded-full bg-primary/10 px-4 py-1.5 text-primary hover:bg-primary/10">
                    <Sparkles className="mr-2 h-4 w-4" />
                    No brokerage. No nonsense. Just better homes.
                  </Badge>

                  <h1 className="text-4xl font-black leading-tight tracking-tight md:text-5xl lg:text-6xl">
                    Find a place that
                    <span className="text-primary"> feels right</span>,
                    <br />
                    not just available.
                  </h1>

                  <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground md:text-lg">
                    Explore flats, PGs, private rooms, villas, and more with a fresh,
                    trustworthy experience built for modern renters and owners.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <Button
                        size="lg"
                        className="rounded-xl bg-primary px-6 text-primary-foreground hover:bg-primary/90"
                        onClick={() => navigate("/properties")}
                    >
                      Explore Properties
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>

                    <Button
                        size="lg"
                        variant="outline"
                        className="rounded-xl bg-white px-6"
                        onClick={() => navigate("/post-property")}
                    >
                      Post Property
                    </Button>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <div className="rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm">
                      🏠 Flats & Apartments
                    </div>
                    <div className="rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm">
                      🛏 PG / Hostel
                    </div>
                    <div className="rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm">
                      🔑 Direct Owner Listings
                    </div>
                    <div className="rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-sm">
                      ✨ Better Search Experience
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <div className="relative overflow-hidden rounded-[32px] border bg-white p-4 shadow-[0_20px_60px_rgba(0,0,0,0.08)]">
                    <div className="rounded-[24px] bg-gradient-to-br from-white via-emerald-50 to-green-100 p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-primary">Quick Search</p>
                          <p className="text-xs text-muted-foreground">
                            Start with a city and a vibe.
                          </p>
                        </div>
                        <Badge className="rounded-full bg-primary/10 text-primary hover:bg-primary/10">
                          Fast
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <select
                              value={selectedStateId}
                              onChange={(e) => {
                                setSelectedStateId(e.target.value);
                                setSelectedCityId("");
                                setSelectedAreaId("");
                                setSelectedSubAreaId("");
                                setSearchText("");
                              }}
                              disabled={loadingStates}
                              className="h-12 w-full rounded-xl border bg-white px-4 text-sm outline-none disabled:cursor-not-allowed disabled:bg-muted"
                              aria-label="Select state"
                          >
                            <option value="">
                              {loadingStates ? "Loading states..." : "All States"}
                            </option>

                            {states.map((state) => (
                                <option key={state.id} value={state.id}>
                                  {state.name}
                                </option>
                            ))}
                          </select>

                          <select
                              value={selectedCityId}
                              onChange={(e) => {
                                setSelectedCityId(e.target.value);
                                setSelectedAreaId("");
                                setSelectedSubAreaId("");
                                setSearchText("");
                              }}
                              disabled={!selectedStateId || loadingCities}
                              className="h-12 w-full rounded-xl border bg-white px-4 text-sm outline-none disabled:cursor-not-allowed disabled:bg-muted"
                              aria-label="Select city"
                          >
                            <option value="">
                              {loadingCities ? "Loading cities..." : "All Cities"}
                            </option>

                            {cities.map((city) => (
                                <option key={city.id} value={city.id}>
                                  {city.name}
                                </option>
                            ))}
                          </select>
                        </div>

                        <div
                            className="flex flex-wrap gap-2"
                            role="group"
                            aria-label="Filter by property type"
                        >
                          {PROPERTY_TYPE_CHIPS.map((chip) => {
                            const isActive = selectedType === chip.value;
                            return (
                                <button
                                    key={chip.value}
                                    type="button"
                                    onClick={() =>
                                        // Clicking the active chip again clears the
                                        // filter (back to showing every type) since
                                        // there's no separate "All" chip anymore.
                                        setSelectedType(isActive ? "ALL" : chip.value)
                                    }
                                    aria-pressed={isActive}
                                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                                        isActive
                                            ? "border-primary bg-primary text-primary-foreground"
                                            : "border-input bg-white text-foreground hover:bg-muted"
                                    }`}
                                >
                                  {chip.label}
                                </button>
                            );
                          })}
                        </div>

                        <div className="relative" ref={searchContainerRef}>
                          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
                          <input
                              value={searchText}
                              onChange={(e) => {
                                setSearchText(e.target.value);
                                setSelectedAreaId("");
                                setSelectedSubAreaId("");
                                setShowSuggestions(true);
                              }}
                              onFocus={() => setShowSuggestions(true)}
                              placeholder={
                                selectedCityId
                                    ? "Search area, sub-area, landmark, or property type"
                                    : "Search locality, landmark, or property type"
                              }
                              className="h-12 w-full rounded-xl border bg-white pl-11 pr-4 text-sm outline-none"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  setShowSuggestions(false);
                                  handleSearch();
                                }
                                if (e.key === "Escape") setShowSuggestions(false);
                              }}
                              aria-label="Search area, sub-area, landmark, or property type"
                          />

                          {showSuggestions && locationSuggestions.length > 0 && (
                              <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border bg-white shadow-lg">
                                {locationSuggestions.map((suggestion) =>
                                    suggestion.kind === "area" ? (
                                        <button
                                            key={`area-${suggestion.area.id}`}
                                            type="button"
                                            onClick={() =>
                                                handleSelectAreaSuggestion(suggestion.area)
                                            }
                                            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-muted"
                                        >
                                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary"/>
                                          <span className="font-medium">
                                    {suggestion.area.name}
                                  </span>
                                          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                                    Area
                                  </span>
                                        </button>
                                    ) : (
                                        <button
                                            key={`subarea-${suggestion.subArea.id}`}
                                            type="button"
                                            onClick={() =>
                                                handleSelectSubAreaSuggestion(
                                                    suggestion.area,
                                                    suggestion.subArea
                                                )
                                            }
                                            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm hover:bg-muted"
                                        >
                                          <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground"/>
                                          <span className="font-medium">
                                    {suggestion.subArea.name}
                                  </span>
                                          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                                    {suggestion.area.name}
                                  </span>
                                        </button>
                                    )
                                )}
                              </div>
                          )}
                        </div>

                        <Button
                            className="h-12 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            onClick={handleSearch}
                        >
                          <Search className="mr-2 h-4 w-4"/>
                          Search Now
                        </Button>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          <p className="text-2xl font-black text-primary">
                            {totalProperties > 0 ? `${totalProperties}+` : "50K+"}
                          </p>
                          <p className="text-xs text-muted-foreground">Properties Listed</p>
                        </div>

                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          <p className="text-2xl font-black text-primary">
                            {uniqueCities > 0 ? `${uniqueCities}+` : "25+"}
                          </p>
                          <p className="text-xs text-muted-foreground">Cities Covered</p>
                        </div>

                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          <p className="text-2xl font-black text-primary">
                            {verifiedProperties > 0 ? `${verifiedProperties}+` : "99%"}
                          </p>
                          <p className="text-xs text-muted-foreground">Verified / Trusted</p>
                        </div>

                        <div className="rounded-2xl bg-white p-4 shadow-sm">
                          <p className="text-2xl font-black text-primary">
                            {avgPrice > 0 ? formatPrice(avgPrice) : "₹18K"}
                          </p>
                          <p className="text-xs text-muted-foreground">Avg. Rent Snapshot</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div
                      className="absolute -bottom-4 right-0 hidden rounded-2xl border bg-white px-4 py-3 shadow-lg md:block">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-primary/10 p-2 text-primary">
                        <IndianRupee className="h-5 w-5"/>
                      </div>
                      <div>
                        <p className="text-sm font-semibold">No broker fee</p>
                        <p className="text-xs text-muted-foreground">That’s money saved</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SERVICES */}
          <section className="container py-14 md:py-18">
            <div className="text-center">
              <Badge className="rounded-full bg-primary/10 px-4 py-1.5 text-primary hover:bg-primary/10">
                Why people like it
              </Badge>
              <h2 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">
                A friendlier way to discover homes
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                Clean design, stronger trust signals, and a less stressful property journey.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              {serviceCards.map((service) => {
                const Icon = service.icon;

                return (
                    <Card
                        key={service.title}
                        className="group rounded-3xl border bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Icon className="h-6 w-6" />
                          </div>

                          <Badge variant="secondary" className="rounded-full">
                            {service.badge}
                          </Badge>
                        </div>

                        <h3 className="mt-5 text-xl font-bold">{service.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                          {service.description}
                        </p>
                      </CardContent>
                    </Card>
                );
              })}
            </div>
          </section>

          {/* FEATURED PROPERTIES */}
          <section className="container py-6 md:py-10">
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <Badge className="rounded-full bg-primary/10 px-4 py-1.5 text-primary hover:bg-primary/10">
                  Handpicked
                </Badge>
                <h2 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">
                  Featured properties people will actually click
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                  Highlighting listings that look trustworthy, attractive, and worth exploring.
                </p>
              </div>

              <Button
                  variant="outline"
                  className="rounded-xl bg-white"
                  onClick={() => navigate("/properties")}
              >
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            {loadingProperties ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                  {[1, 2, 3, 4].map((item) => (
                      <div key={item} className="h-[360px] animate-pulse rounded-3xl border bg-white" />
                  ))}
                </div>
            ) : featuredProperties.length === 0 ? (
                <div className="rounded-3xl border border-dashed bg-white p-10 text-center">
                  <Home className="mx-auto h-10 w-10 text-muted-foreground" />
                  <h3 className="mt-4 text-xl font-bold">No featured properties yet</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Once properties are added, this section will look amazing.
                  </p>
                  <Button className="mt-5 rounded-xl" onClick={() => navigate("/properties")}>
                    Browse All Properties
                  </Button>
                </div>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                  {featuredProperties.map((property) => (
                      <Link key={property.id} to={`/property/${property.id}`} className="block">
                        <Card className="group h-full overflow-hidden rounded-3xl border bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                          <div className="relative h-52 overflow-hidden">
                            <img
                                src={getPropertyImage(property)}
                                alt={property.title}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />

                            <div className="absolute left-3 top-3 flex flex-wrap gap-2">
                              <Badge className="rounded-full bg-white/95 text-foreground hover:bg-white">
                                {getPropertyTypeLabel(property.type)}
                              </Badge>

                              {property.isVerified && (
                                  <Badge className="rounded-full bg-emerald-600 text-white hover:bg-emerald-600">
                                    Verified
                                  </Badge>
                              )}
                            </div>
                          </div>

                          <CardContent className="p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="truncate text-lg font-bold">{property.title}</h3>
                                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                                  <MapPin className="h-4 w-4 shrink-0 text-primary" />
                                  <span className="truncate">{getLocation(property)}</span>
                                </p>
                              </div>

                              <div className="rounded-full bg-primary/10 p-2 text-primary">
                                <Star className="h-4 w-4" />
                              </div>
                            </div>

                            <div className="mt-4 flex items-end justify-between">
                              <div>
                                <p className="text-2xl font-black text-primary">
                                  {formatPrice(property.price)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {property.priceUnit === "lease" ? "lease" : "per month"}
                                </p>
                              </div>

                              <Button variant="outline" size="sm" className="rounded-xl">
                                View
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                  ))}
                </div>
            )}
          </section>

          {/* TRUST / STATS */}
          <section className="container py-14 md:py-18">
            <div className="overflow-hidden rounded-[32px] border bg-white shadow-sm">
              <div className="grid gap-0 md:grid-cols-2">
                <div className="bg-gradient-to-br from-primary to-emerald-500 p-8 text-primary-foreground md:p-10">
                  <Badge className="rounded-full bg-white/15 px-4 py-1.5 text-white hover:bg-white/15">
                    Trust & traction
                  </Badge>

                  <h2 className="mt-5 text-3xl font-black tracking-tight md:text-4xl">
                    Built to feel modern, useful, and trustworthy
                  </h2>

                  <p className="mt-4 max-w-xl text-sm leading-7 text-primary-foreground/85 md:text-base">
                    Whether you are searching for a room or posting a villa, the goal is simple:
                    fewer headaches, better discovery, and more confidence.
                  </p>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <div className="rounded-full bg-white/15 px-4 py-2 text-sm">✨ Easy to browse</div>
                    <div className="rounded-full bg-white/15 px-4 py-2 text-sm">🔒 Trust signals</div>
                    <div className="rounded-full bg-white/15 px-4 py-2 text-sm">💸 No brokerage vibe</div>
                  </div>
                </div>

                <div className="grid gap-0 sm:grid-cols-2">
                  {[
                    {
                      icon: Building2,
                      value: totalProperties > 0 ? `${totalProperties}+` : "50K+",
                      label: "Properties Listed",
                    },
                    {
                      icon: MapPin,
                      value: uniqueCities > 0 ? `${uniqueCities}+` : "25+",
                      label: "Cities Covered",
                    },
                    {
                      icon: Users,
                      value: "1M+",
                      label: "Happy Users Potential",
                    },
                    {
                      icon: CheckCircle2,
                      value: verifiedProperties > 0 ? `${verifiedProperties}+` : "99%",
                      label: "Trusted / Verified",
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div key={stat.label} className="border p-7">
                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Icon className="h-6 w-6" />
                          </div>
                          <p className="mt-4 text-3xl font-black text-primary">{stat.value}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
                        </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* TESTIMONIALS */}
          <section className="container py-8 md:py-12">
            <div className="text-center">
              <Badge className="rounded-full bg-primary/10 px-4 py-1.5 text-primary hover:bg-primary/10">
                Real reactions
              </Badge>
              <h2 className="mt-4 text-3xl font-black tracking-tight md:text-4xl">
                What people might say after using it
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground md:text-base">
                Friendly, fast, and less chaotic than the usual property hunt.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {testimonialCards.map((item) => (
                  <Card key={item.name} className="rounded-3xl border bg-white shadow-sm">
                    <CardContent className="p-6">
                      <div className="mb-4 flex gap-1 text-primary">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} className="h-4 w-4 fill-current" />
                        ))}
                      </div>

                      <p className="text-sm leading-7 text-muted-foreground">“{item.text}”</p>

                      <div className="mt-5 flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                          {item.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.city}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="container py-14 md:py-18">
            <div className="overflow-hidden rounded-[32px] border bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 p-8 text-white shadow-sm md:p-10">
              <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
                <div>
                  <Badge className="rounded-full bg-white/10 px-4 py-1.5 text-white hover:bg-white/10">
                    Final nudge
                  </Badge>

                  <h2 className="mt-5 text-3xl font-black tracking-tight md:text-4xl">
                    Ready to find your next place or list one that stands out?
                  </h2>

                  <p className="mt-3 max-w-2xl text-sm leading-7 text-white/75 md:text-base">
                    Bring more energy to the platform, attract clicks faster, and make the first
                    impression feel premium.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                      size="lg"
                      className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                      onClick={() => navigate("/properties")}
                  >
                    Browse Homes
                  </Button>

                  <Button
                      size="lg"
                      variant="outline"
                      className="rounded-xl border-white/20 bg-white/10 text-white hover:bg-white/15"
                      onClick={() => navigate("/post-property")}
                  >
                    List Your Property
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
  );
};

export default Index;