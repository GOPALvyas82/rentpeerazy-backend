import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  ArrowLeft,
  Bath,
  Bed,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Heart,
  Home,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Share2,
  ShieldCheck,
  Sofa,
  Square,
  Star,
  Users,
  Video,
} from "lucide-react";
import { api, type Property } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type MediaItem = {
  type: "image" | "video";
  url: string;
};

type PgDetails = {
  pgFor?: string;
  totalBeds?: number;
  availableBeds?: number;
  sharingTypes?: string[];
  rentSingle?: number;
  rentDouble?: number;
  rentTriple?: number;
  noticePeriod?: string;
  attachedBathroom?: boolean;
  acRooms?: boolean;
  mealsIncluded?: boolean;
  mealTimes?: string[];
  vegOnly?: boolean;
  gateClosing?: string;
  smokingAllowed?: boolean;
  drinkingAllowed?: boolean;
  guestsAllowed?: boolean;
  oppositeSex?: boolean;
};

const FALLBACK_IMAGE =
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200";

const BHK_LABELS: Record<string, string> = {
  "1_RK": "1 RK",
  "1_BHK": "1 BHK",
  "2_BHK": "2 BHK",
  "3_BHK": "3 BHK",
  "4_BHK": "4 BHK",
  "4_PLUS_BHK": "4+ BHK",
};

const FURNISHING_LABELS: Record<string, string> = {
  FULLY: "Fully Furnished",
  SEMI: "Semi Furnished",
  UNFURNISHED: "Unfurnished",
};

const PARKING_LABELS: Record<string, string> = {
  BIKE: "Bike Parking",
  CAR: "Car Parking",
  BOTH: "Bike + Car Parking",
  NONE: "No Parking",
};

const PROPERTY_TYPE_LABELS: Record<string, string> = {
  PG: "PG / Hostel",
  ROOM: "Private Room",
  FLAT: "Flat",
  VILLA: "Villa",
  APARTMENT: "Apartment",
  COMMERCIAL: "Commercial",
};

function formatPrice(price?: number | null) {
  if (price == null) return "Price on request";
  return `₹${price.toLocaleString("en-IN")}`;
}

function formatDate(date?: string | null) {
  if (!date) return null;

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function cleanLabel(value?: string | null) {
  if (!value) return null;
  return value
      .replace(/_/g, " ")
      .replace(/\s+/g, " ")
      .trim();
}

function parsePgDetails(pgDetails?: string | null): PgDetails | null {
  if (!pgDetails) return null;

  try {
    return JSON.parse(pgDetails) as PgDetails;
  } catch {
    return null;
  }
}

function getWhatsAppNumber(contactNumber?: string | null) {
  if (!contactNumber) return "";

  const digits = contactNumber.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;

  return digits;
}

function DetailPill({
                      icon,
                      label,
                      value,
                    }: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  if (value == null || value === "") return null;

  return (
      <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
          </div>
        </div>
      </div>
  );
}

const PropertyDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [currentMedia, setCurrentMedia] = useState(0);

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    setError(null);

    api.getProperty(id)
        .then((data) => {
          setProperty(data);
          setLoading(false);
        })
        .catch(() => {
          setError("Property not found or could not be loaded.");
          setLoading(false);
        });
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated || !id) return;

    api.getFavorites()
        .then((favs) => setIsFavorite(favs.some((f) => String(f.id) === id)))
        .catch(() => {});
  }, [id, isAuthenticated]);

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      toast({
        title: "Login required",
        description: "Please sign in to save properties.",
        variant: "destructive",
      });
      return;
    }

    if (!id) return;

    setFavoriteLoading(true);

    try {
      if (isFavorite) {
        await api.removeFavorite(id);
        setIsFavorite(false);
        toast({ title: "Removed from saved properties" });
      } else {
        await api.addFavorite(id);
        setIsFavorite(true);
        toast({ title: "Saved to your favourites!" });
      }
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast({ title: "Link copied!" });
    } catch {
      toast({
        title: "Unable to copy link",
        description: "Please copy it from the address bar.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
        <div className="min-h-screen bg-muted/30">
          <Header />
          <div className="container flex min-h-[60vh] items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Loading property details...</p>
            </div>
          </div>
          <Footer />
        </div>
    );
  }

  if (error || !property) {
    return (
        <div className="min-h-screen bg-muted/30">
          <Header />
          <div className="container py-24 text-center">
            <div className="mx-auto max-w-md rounded-2xl border bg-white p-8 shadow-sm">
              <p className="mb-6 text-lg text-muted-foreground">
                {error ?? "Property not found."}
              </p>
              <Link to="/properties">
                <Button variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Properties
                </Button>
              </Link>
            </div>
          </div>
          <Footer />
        </div>
    );
  }

  const mediaItems: MediaItem[] = [
    ...(property.images?.length
        ? property.images.map((url) => ({ type: "image" as const, url }))
        : [{ type: "image" as const, url: FALLBACK_IMAGE }]),
    ...(property.videos?.length
        ? property.videos.map((url) => ({ type: "video" as const, url }))
        : []),
  ];

  const selectedMedia = mediaItems[currentMedia] ?? mediaItems[0];

  const location = [property.landmark, property.locality, property.city]
      .filter(Boolean)
      .join(", ");

  const priceUnit =
      property.priceUnit === "lease"
          ? "lease"
          : property.priceUnit
              ? `per ${property.priceUnit}`
              : "per month";

  const pgDetails = parsePgDetails(property.pgDetails);
  const availableFrom = formatDate(property.availableFrom);

  const furnishingLabel = property.furnishing
      ? FURNISHING_LABELS[property.furnishing] ?? cleanLabel(property.furnishing)
      : null;

  const parkingLabel = property.parking
      ? PARKING_LABELS[property.parking] ?? cleanLabel(property.parking)
      : null;

  const bhkLabel = property.bhkType
      ? BHK_LABELS[property.bhkType] ?? cleanLabel(property.bhkType)
      : null;

  const propertyTypeLabel =
      PROPERTY_TYPE_LABELS[property.type] ?? cleanLabel(property.type) ?? property.type;

  const whatsappNumber = getWhatsAppNumber(property.contactNumber);

  return (
      <div className="min-h-screen bg-muted/30">
        <Header />

        <main className="container py-5 md:py-8">
          <Link
              to="/properties"
              className="mb-5 inline-flex items-center gap-2 rounded-full border bg-white px-4 py-2 text-sm font-medium text-muted-foreground shadow-sm transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Properties
          </Link>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <section className="space-y-6">
              <Card className="overflow-hidden rounded-3xl border bg-white shadow-sm">
                <div className="relative">
                  <div className="aspect-[16/9] bg-muted md:aspect-[21/10]">
                    {selectedMedia?.type === "video" ? (
                        <video
                            src={selectedMedia.url}
                            controls
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <img
                            src={selectedMedia?.url ?? FALLBACK_IMAGE}
                            alt={property.title}
                            className="h-full w-full object-cover"
                        />
                    )}
                  </div>

                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <Badge className="rounded-full bg-white/95 px-3 py-1 text-foreground shadow-sm backdrop-blur">
                      {propertyTypeLabel}
                    </Badge>

                    {property.isVerified && (
                        <Badge className="rounded-full bg-emerald-600 px-3 py-1 text-white shadow-sm">
                          <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                          Verified
                        </Badge>
                    )}

                    {property.isFeatured && (
                        <Badge className="rounded-full bg-amber-500 px-3 py-1 text-white shadow-sm">
                          <Star className="mr-1 h-3.5 w-3.5" />
                          Featured
                        </Badge>
                    )}
                  </div>

                  <div className="absolute bottom-4 right-4 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white backdrop-blur">
                    {currentMedia + 1} / {mediaItems.length}
                  </div>
                </div>

                {mediaItems.length > 1 && (
                    <div className="flex gap-3 overflow-x-auto border-t bg-white p-4">
                      {mediaItems.map((item, idx) => (
                          <button
                              key={`${item.type}-${idx}`}
                              type="button"
                              onClick={() => setCurrentMedia(idx)}
                              className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 bg-muted transition-all ${
                                  idx === currentMedia
                                      ? "border-primary shadow-sm"
                                      : "border-transparent hover:border-primary/40"
                              }`}
                          >
                            {item.type === "video" ? (
                                <>
                                  <video
                                      src={item.url}
                                      className="h-full w-full object-cover"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                                    <Video className="h-5 w-5" />
                                  </div>
                                </>
                            ) : (
                                <img
                                    src={item.url}
                                    alt=""
                                    className="h-full w-full object-cover"
                                />
                            )}
                          </button>
                      ))}
                    </div>
                )}
              </Card>

              <Card className="rounded-3xl border bg-white shadow-sm">
                <CardContent className="p-5 md:p-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0">
                      <div className="mb-3 flex flex-wrap gap-2">
                        <Badge variant="secondary" className="rounded-full px-3 py-1">
                          {propertyTypeLabel}
                        </Badge>

                        {property.status && (
                            <Badge className="rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">
                              {cleanLabel(property.status)}
                            </Badge>
                        )}
                      </div>

                      <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
                        {property.title}
                      </h1>

                      {location && (
                          <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground md:text-base">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span>{location}</span>
                          </p>
                      )}
                    </div>

                    <div className="rounded-2xl bg-primary/10 px-4 py-3 text-primary md:text-right">
                      <p className="text-2xl font-bold md:text-3xl">
                        {formatPrice(property.price)}
                      </p>
                      <p className="text-xs font-medium text-primary/80">{priceUnit}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <DetailPill
                    icon={<Bed className="h-5 w-5" />}
                    label={property.type === "PG" ? "Beds" : "Bedrooms"}
                    value={
                      property.beds != null
                          ? `${property.beds} ${property.type === "PG" ? "beds" : property.beds === 1 ? "bed" : "beds"}`
                          : bhkLabel
                    }
                />

                <DetailPill
                    icon={<Bath className="h-5 w-5" />}
                    label="Bathrooms"
                    value={
                      property.baths != null
                          ? `${property.baths} bath${property.baths === 1 ? "" : "s"}`
                          : null
                    }
                />

                <DetailPill
                    icon={<Square className="h-5 w-5" />}
                    label="Area"
                    value={
                      property.squareFeet != null
                          ? `${property.squareFeet.toLocaleString("en-IN")} sq.ft`
                          : null
                    }
                />

                <DetailPill
                    icon={<Home className="h-5 w-5" />}
                    label="BHK"
                    value={bhkLabel}
                />

                <DetailPill
                    icon={<Sofa className="h-5 w-5" />}
                    label="Furnishing"
                    value={furnishingLabel}
                />

                <DetailPill
                    icon={<Building2 className="h-5 w-5" />}
                    label="Floor"
                    value={
                      property.floor != null
                          ? property.totalFloors != null
                              ? `${property.floor} of ${property.totalFloors}`
                              : property.floor
                          : null
                    }
                />

                <DetailPill
                    icon={<Users className="h-5 w-5" />}
                    label="Preferred Tenants"
                    value={
                      property.preferredTenants?.length
                          ? property.preferredTenants.join(", ")
                          : null
                    }
                />

                <DetailPill
                    icon={<CalendarDays className="h-5 w-5" />}
                    label="Available From"
                    value={availableFrom}
                />
              </div>

              {property.description && (
                  <Card className="rounded-3xl border bg-white shadow-sm">
                    <CardContent className="p-5 md:p-6">
                      <h2 className="mb-3 text-xl font-bold">About this property</h2>
                      <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground md:text-base">
                        {property.description}
                      </p>
                    </CardContent>
                  </Card>
              )}

              {property.type === "PG" && pgDetails && (
                  <Card className="rounded-3xl border bg-white shadow-sm">
                    <CardContent className="p-5 md:p-6">
                      <h2 className="mb-4 text-xl font-bold">PG details</h2>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <DetailPill
                            icon={<Users className="h-5 w-5" />}
                            label="PG For"
                            value={pgDetails.pgFor}
                        />

                        <DetailPill
                            icon={<Bed className="h-5 w-5" />}
                            label="Available Beds"
                            value={
                              pgDetails.availableBeds != null && pgDetails.totalBeds != null
                                  ? `${pgDetails.availableBeds} / ${pgDetails.totalBeds}`
                                  : pgDetails.availableBeds ?? null
                            }
                        />

                        <DetailPill
                            icon={<Home className="h-5 w-5" />}
                            label="Sharing"
                            value={
                              pgDetails.sharingTypes?.length
                                  ? pgDetails.sharingTypes.join(", ")
                                  : null
                            }
                        />

                        <DetailPill
                            icon={<Clock className="h-5 w-5" />}
                            label="Gate Closing"
                            value={pgDetails.gateClosing}
                        />

                        <DetailPill
                            icon={<CalendarDays className="h-5 w-5" />}
                            label="Notice Period"
                            value={pgDetails.noticePeriod}
                        />

                        <DetailPill
                            icon={<CheckCircle2 className="h-5 w-5" />}
                            label="Meals"
                            value={
                              pgDetails.mealsIncluded
                                  ? pgDetails.vegOnly
                                      ? "Included, Veg Only"
                                      : "Included"
                                  : "Not Included"
                            }
                        />
                      </div>
                    </CardContent>
                  </Card>
              )}

              {property.amenities && property.amenities.length > 0 && (
                  <Card className="rounded-3xl border bg-white shadow-sm">
                    <CardContent className="p-5 md:p-6">
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h2 className="text-xl font-bold">Amenities</h2>
                        <Badge variant="secondary" className="rounded-full">
                          {property.amenities.length} listed
                        </Badge>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {property.amenities.map((amenity, idx) => (
                            <div
                                key={`${amenity}-${idx}`}
                                className="flex items-center gap-3 rounded-2xl border bg-muted/30 px-4 py-3"
                            >
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                              <span className="text-sm font-medium">{amenity}</span>
                            </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
              )}
            </section>

            <aside className="space-y-4 lg:sticky lg:top-24">
              <Card className="rounded-3xl border bg-white shadow-sm">
                <CardContent className="p-5">
                  <div className="rounded-2xl bg-primary/10 p-4">
                    <p className="text-sm font-medium text-primary/80">Rent</p>
                    <p className="mt-1 text-3xl font-bold text-primary">
                      {formatPrice(property.price)}
                    </p>
                    <p className="text-sm text-primary/80">{priceUnit}</p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    {property.deposit != null && (
                        <div className="rounded-2xl border p-3">
                          <p className="text-xs text-muted-foreground">Deposit</p>
                          <p className="mt-1 font-semibold">
                            {formatPrice(property.deposit)}
                          </p>
                        </div>
                    )}

                    {property.negotiable != null && (
                        <div className="rounded-2xl border p-3">
                          <p className="text-xs text-muted-foreground">Negotiable</p>
                          <p className="mt-1 font-semibold">
                            {property.negotiable ? "Yes" : "No"}
                          </p>
                        </div>
                    )}

                    {parkingLabel && (
                        <div className="rounded-2xl border p-3">
                          <p className="text-xs text-muted-foreground">Parking</p>
                          <p className="mt-1 font-semibold">{parkingLabel}</p>
                        </div>
                    )}

                    {property.propertyAge && (
                        <div className="rounded-2xl border p-3">
                          <p className="text-xs text-muted-foreground">Age</p>
                          <p className="mt-1 font-semibold">{property.propertyAge}</p>
                        </div>
                    )}
                  </div>

                  <Separator className="my-5" />

                  <div>
                    <h3 className="text-lg font-bold">Contact Owner</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {property.ownerName
                          ? `Listed by ${property.ownerName}`
                          : "Owner contact details"}
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    {property.contactNumber ? (
                        <>
                          <a href={`tel:${property.contactNumber}`} className="block">
                            <Button className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
                              <Phone className="mr-2 h-4 w-4" />
                              Call Owner
                            </Button>
                          </a>

                          {whatsappNumber && (
                              <a
                                  href={`https://wa.me/${whatsappNumber}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="block"
                              >
                                <Button variant="outline" className="h-11 w-full rounded-xl">
                                  <MessageSquare className="mr-2 h-4 w-4" />
                                  WhatsApp
                                </Button>
                              </a>
                          )}

                          <Button variant="outline" className="h-11 w-full rounded-xl">
                            <Send className="mr-2 h-4 w-4" />
                            Send Enquiry
                          </Button>
                        </>
                    ) : (
                        <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                          Contact details are not available for this listing.
                        </div>
                    )}
                  </div>

                  <Separator className="my-5" />

                  <div className="flex gap-3">
                    <Button
                        variant="outline"
                        className="h-11 flex-1 rounded-xl"
                        onClick={handleToggleFavorite}
                        disabled={favoriteLoading}
                    >
                      {favoriteLoading ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                          <Heart
                              className={`mr-2 h-4 w-4 ${
                                  isFavorite ? "fill-red-500 text-red-500" : ""
                              }`}
                          />
                      )}
                      {isFavorite ? "Saved" : "Save"}
                    </Button>

                    <Button
                        variant="outline"
                        className="h-11 flex-1 rounded-xl"
                        onClick={handleShare}
                    >
                      <Share2 className="mr-2 h-4 w-4" />
                      Share
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-3xl border bg-white shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                      <ShieldCheck className="h-5 w-5" />
                    </div>

                    <div>
                      <h3 className="font-bold">Safer property search</h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        Visit the property, verify owner details, and avoid advance
                        payments before confirmation.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {mediaItems.length > 0 && (
                  <Card className="rounded-3xl border bg-white shadow-sm">
                    <CardContent className="p-5">
                      <h3 className="mb-3 font-bold">Media summary</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border p-3">
                          <ImageIcon className="mb-2 h-5 w-5 text-primary" />
                          <p className="text-sm font-semibold">
                            {property.images?.length ?? 0} Photos
                          </p>
                        </div>

                        <div className="rounded-2xl border p-3">
                          <Video className="mb-2 h-5 w-5 text-primary" />
                          <p className="text-sm font-semibold">
                            {property.videos?.length ?? 0} Videos
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
              )}
            </aside>
          </div>
        </main>

        <Footer />
      </div>
  );
};

export default PropertyDetail;