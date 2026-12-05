import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppUser } from "@/contexts/AuthContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import {
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Eye,
  Home,
  IndianRupee,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { api, type Property } from "@/lib/api";

type NewPropertyForm = {
  title: string;
  type: import("@/lib/api").PropertyType;
  city: string;
  locality: string;
  price: string;
  beds: string;
  baths: string;
  squareFeet: string;
  contactNumber: string;
  description: string;
};

const EMPTY_FORM: NewPropertyForm = {
  title: "",
  type: "FLAT",
  city: "",
  locality: "",
  price: "",
  beds: "",
  baths: "",
  squareFeet: "",
  contactNumber: "",
  description: "",
};

const TYPE_LABELS: Record<string, string> = {
  PG: "PG / Hostel",
  ROOM: "Private Room",
  APARTMENT: "Apartment",
  FLAT: "Flat",
  VILLA: "Villa",
  COMMERCIAL: "Commercial",
};

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Available",
  RENTED: "Rented",
  INACTIVE: "Inactive",
  PENDING: "Pending",
};

const PIE_COLORS = [
  "hsl(142, 76%, 36%)",
  "hsl(221, 83%, 53%)",
  "hsl(38, 92%, 50%)",
  "hsl(280, 70%, 55%)",
  "hsl(12, 76%, 55%)",
];

const LISTINGS_PAGE_SIZE = 5;
const PAGE_BUTTON_BLOCK_SIZE = 5;

function formatPrice(price?: number | null) {
  if (price == null) return "₹0";
  return `₹${price.toLocaleString("en-IN")}`;
}

function formatShortPrice(price?: number | null) {
  if (!price) return "₹0";

  if (price >= 100000) {
    return `₹${(price / 100000).toFixed(price % 100000 === 0 ? 0 : 1)}L`;
  }

  if (price >= 1000) {
    return `₹${Math.round(price / 1000)}K`;
  }

  return `₹${price}`;
}

function formatDate(date?: string | null) {
  if (!date) return "—";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getLocation(property: Property) {
  return [property.locality, property.city].filter(Boolean).join(", ") || "Location not added";
}

function getTypeLabel(type?: string | null) {
  if (!type) return "Property";
  return TYPE_LABELS[type] ?? type;
}

function getStatusLabel(status?: string | null) {
  if (!status) return "Available";
  return STATUS_LABELS[status] ?? status;
}

const OwnerDashboard = ({ user }: { user: AppUser }) => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [listingSearch, setListingSearch] = useState("");
  const [listingPage, setListingPage] = useState(1);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Property | null>(null);
  const [form, setForm] = useState<NewPropertyForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);

    api
        .getProperties()
        .then((all) => {
          const mine = all.filter(
              (property) => !property.ownerId || String(property.ownerId) === String(user.id)
          );
          setProperties(mine);
        })
        .catch(() =>
            toast({
              title: "Could not load your properties",
              variant: "destructive",
            })
        )
        .finally(() => setLoading(false));
  }, [user.id, toast]);

  const totalRent = properties.reduce((sum, property) => sum + (property.price ?? 0), 0);
  const averageRent = properties.length > 0 ? Math.round(totalRent / properties.length) : 0;
  const activeListings = properties.filter((property) => property.status !== "RENTED").length;
  const verifiedListings = properties.filter((property) => property.isVerified).length;
  const typeCount = new Set(properties.map((property) => property.type)).size;

  const normalizedListingSearch = listingSearch.trim().toLowerCase();

  const filteredProperties = properties.filter((property) => {
    if (!normalizedListingSearch) return true;

    const searchable = [
      property.title,
      property.city,
      property.locality,
      property.landmark,
      property.status,
      getTypeLabel(property.type),
      String(property.price ?? ""),
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    return searchable.includes(normalizedListingSearch);
  });

  const totalListingPages = Math.max(
      1,
      Math.ceil(filteredProperties.length / LISTINGS_PAGE_SIZE)
  );

  const safeListingPage = Math.min(listingPage, totalListingPages);
  const listingStartIndex = (safeListingPage - 1) * LISTINGS_PAGE_SIZE;
  const listingEndIndex = Math.min(
      listingStartIndex + LISTINGS_PAGE_SIZE,
      filteredProperties.length
  );

  const paginatedProperties = filteredProperties.slice(
      listingStartIndex,
      listingEndIndex
  );

  const pageBlockStart =
      Math.floor((safeListingPage - 1) / PAGE_BUTTON_BLOCK_SIZE) *
      PAGE_BUTTON_BLOCK_SIZE +
      1;

  const pageBlockEnd = Math.min(
      pageBlockStart + PAGE_BUTTON_BLOCK_SIZE - 1,
      totalListingPages
  );

  const visiblePageNumbers = Array.from(
      { length: pageBlockEnd - pageBlockStart + 1 },
      (_, index) => pageBlockStart + index
  );

  const typeMap = properties.reduce<Record<string, number>>((acc, property) => {
    const label = getTypeLabel(property.type);
    acc[label] = (acc[label] ?? 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(typeMap).map(([name, value]) => ({
    name,
    value,
  }));

  const rentChartData = properties
      .slice()
      .sort((a, b) => Number(b.price ?? 0) - Number(a.price ?? 0))
      .slice(0, 8)
      .map((property) => ({
        name: property.title.length > 14 ? `${property.title.slice(0, 14)}…` : property.title,
        rent: property.price ?? 0,
      }));

  const stats = [
    {
      label: "Total Listings",
      value: String(properties.length),
      helper: `${activeListings} active right now`,
      icon: Building2,
      tone: "bg-primary/10 text-primary",
    },
    {
      label: "Verified",
      value: String(verifiedListings),
      helper: `${properties.length - verifiedListings} awaiting verification`,
      icon: ShieldCheck,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Property Types",
      value: String(typeCount),
      helper: typeCount === 1 ? "1 category listed" : `${typeCount} categories listed`,
      icon: BarChart3,
      tone: "bg-orange-50 text-orange-600",
    },
    {
      label: "Rent Potential",
      value: formatShortPrice(totalRent),
      helper: `${formatShortPrice(averageRent)} avg / listing`,
      icon: IndianRupee,
      tone: "bg-green-50 text-green-600",
    },
  ];

  const openEdit = (property: Property) => {
    setEditTarget(property);
    setForm({
      title: property.title,
      type: property.type,
      city: property.city ?? "",
      locality: property.locality ?? "",
      price: String(property.price ?? ""),
      beds: String(property.beds ?? ""),
      baths: String(property.baths ?? ""),
      squareFeet: String(property.squareFeet ?? ""),
      contactNumber: property.contactNumber ?? "",
      description: property.description ?? "",
    });
    setDialogOpen(true);
  };

  const closeEditDialog = () => {
    setDialogOpen(false);
    setEditTarget(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.price || !form.city.trim()) {
      toast({
        title: "Please fill in Title, City, and Price",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: form.title.trim(),
        type: form.type,
        city: form.city.trim(),
        locality: form.locality.trim(),
        price: Number(form.price),
        beds: form.beds ? Number(form.beds) : undefined,
        baths: form.baths ? Number(form.baths) : undefined,
        squareFeet: form.squareFeet ? Number(form.squareFeet) : undefined,
        contactNumber: form.contactNumber.trim() || undefined,
        description: form.description.trim() || undefined,
      };

      if (editTarget) {
        const updated = await api.updateProperty(editTarget.id, payload);
        setProperties((prev) =>
            prev.map((property) => (property.id === editTarget.id ? updated : property))
        );
        toast({ title: "Property updated!" });
      }

      closeEditDialog();
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await api.deleteProperty(String(id));
      setProperties((prev) => prev.filter((property) => property.id !== id));

      if (paginatedProperties.length === 1 && safeListingPage > 1) {
        setListingPage((page) => Math.max(1, page - 1));
      }

      toast({ title: "Property deleted" });
    } catch {
      toast({
        title: "Delete failed",
        variant: "destructive",
      });
    }
  };

  const handleListingSearchChange = (value: string) => {
    setListingSearch(value);
    setListingPage(1);
  };

  const handlePostProperty = () => {
    navigate("/post-property");
  };

  const handleOpenProperty = (id: string | number) => {
    navigate(`/property/${id}`);
  };

  const renderListingsPagination = () => {
    if (filteredProperties.length <= LISTINGS_PAGE_SIZE) return null;

    return (
        <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Showing{" "}
            <span className="font-semibold text-foreground">
            {filteredProperties.length === 0 ? 0 : listingStartIndex + 1}
              {"-"}
              {listingEndIndex}
          </span>{" "}
            of{" "}
            <span className="font-semibold text-foreground">
            {filteredProperties.length}
          </span>{" "}
            listings
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-xl"
                disabled={safeListingPage === 1}
                onClick={() => setListingPage((page) => Math.max(1, page - 1))}
            >
              Prev
            </Button>

            {pageBlockStart > 1 && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-xl px-3"
                    onClick={() => setListingPage(pageBlockStart - 1)}
                >
                  …
                </Button>
            )}

            {visiblePageNumbers.map((page) => (
                <Button
                    key={page}
                    type="button"
                    variant={safeListingPage === page ? "default" : "outline"}
                    size="sm"
                    className="h-8 min-w-8 rounded-xl px-3"
                    onClick={() => setListingPage(page)}
                >
                  {page}
                </Button>
            ))}

            {pageBlockEnd < totalListingPages && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-xl px-3"
                    onClick={() => setListingPage(pageBlockEnd + 1)}
                >
                  …
                </Button>
            )}

            <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 rounded-xl"
                disabled={safeListingPage === totalListingPages}
                onClick={() =>
                    setListingPage((page) => Math.min(totalListingPages, page + 1))
                }
            >
              Next
            </Button>
          </div>
        </div>
    );
  };

  return (
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-3xl border bg-white shadow-sm">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/12 via-transparent to-emerald-50" />
          <div className="relative p-6 md:p-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <Badge className="mb-4 rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  Owner Dashboard
                </Badge>

                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                  Welcome back, {user.fullName || user.username}
                </h1>

                <p className="mt-2 text-sm text-muted-foreground md:text-base">
                  Track your listings, review rent potential, and keep your properties up to date from one clean place.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                    variant="outline"
                    className="h-11 rounded-xl bg-white"
                    onClick={() => navigate("/properties")}
                >
                  <Eye className="mr-2 h-4 w-4" />
                  View Marketplace
                </Button>

                <Button
                    className="h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={handlePostProperty}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Post Property
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
                <Card
                    key={stat.label}
                    className="rounded-3xl border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                        <p className="mt-2 text-3xl font-bold">{stat.value}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{stat.helper}</p>
                      </div>

                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${stat.tone}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
            );
          })}
        </section>

        {loading ? (
            <Card className="rounded-3xl border bg-white shadow-sm">
              <CardContent className="flex min-h-80 items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="h-10 w-10 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Loading your dashboard...</p>
                </div>
              </CardContent>
            </Card>
        ) : properties.length === 0 ? (
            <Card className="rounded-3xl border bg-white shadow-sm">
              <CardContent className="p-8 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                  <Home className="h-8 w-8" />
                </div>

                <h2 className="mt-5 text-2xl font-bold">Start with your first listing</h2>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                  Add your property details, photos, rent, and contact number. Once posted, it will appear in your dashboard here.
                </p>

                <Button
                    className="mt-6 rounded-xl bg-primary text-primary-foreground"
                    onClick={handlePostProperty}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Post your first property
                </Button>
              </CardContent>
            </Card>
        ) : (
            <>
              <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
                <Card className="rounded-3xl border bg-white shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <TrendingUp className="h-4 w-4 text-primary" />
                      Rent Distribution
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Your highest rent listings at a glance.
                    </p>
                  </CardHeader>

                  <CardContent className="pt-4">
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={rentChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                        <Tooltip
                            formatter={(value) => [formatPrice(Number(value)), "Rent"]}
                            cursor={{ fill: "hsl(var(--muted))" }}
                        />
                        <Bar dataKey="rent" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="rounded-3xl border bg-white shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BarChart3 className="h-4 w-4 text-primary" />
                      Listing Mix
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Breakdown by property category.
                    </p>
                  </CardHeader>

                  <CardContent className="grid gap-4 pt-4 md:grid-cols-[1fr_180px] xl:grid-cols-1">
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                              data={pieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={58}
                              outerRadius={88}
                              paddingAngle={4}
                              dataKey="value"
                          >
                            {pieData.map((_, index) => (
                                <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="space-y-2">
                      {pieData.map((item, index) => (
                          <div key={item.name} className="flex items-center justify-between rounded-2xl border px-3 py-2">
                            <div className="flex items-center gap-2">
                        <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                        />
                              <span className="text-sm font-medium">{item.name}</span>
                            </div>
                            <Badge variant="secondary" className="rounded-full">
                              {item.value}
                            </Badge>
                          </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </section>

              <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                <Card className="rounded-3xl border bg-white shadow-sm">
                  <CardHeader className="flex flex-col gap-4 pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <CardTitle className="text-xl">Your Listings</CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Edit, review, search, or open your listed properties.
                        </p>
                      </div>

                      <Button
                          className="rounded-xl bg-primary text-primary-foreground"
                          onClick={handlePostProperty}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Listing
                      </Button>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="relative w-full sm:max-w-md">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={listingSearch}
                            onChange={(e) => handleListingSearchChange(e.target.value)}
                            placeholder="Search by title, city, type, rent..."
                            className="h-10 rounded-xl pl-10"
                        />
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Showing{" "}
                        {filteredProperties.length === 0
                            ? "0"
                            : `${listingStartIndex + 1}-${listingEndIndex}`}{" "}
                        of {filteredProperties.length}
                      </p>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {filteredProperties.length === 0 ? (
                        <div className="rounded-2xl border border-dashed bg-muted/20 p-8 text-center">
                          <Search className="mx-auto h-8 w-8 text-muted-foreground" />
                          <h3 className="mt-3 font-semibold">No listings found</h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Try another title, city, type, status, or rent value.
                          </p>
                          <Button
                              variant="outline"
                              size="sm"
                              className="mt-4 rounded-xl"
                              onClick={() => handleListingSearchChange("")}
                          >
                            Clear Search
                          </Button>
                        </div>
                    ) : (
                        <>
                          <div className="hidden overflow-hidden rounded-2xl border md:block">
                            <table className="w-full text-sm">
                              <thead className="bg-muted/80">
                              <tr>
                                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Property</th>
                                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Type</th>
                                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Status</th>
                                <th className="px-4 py-3 text-left font-semibold text-muted-foreground">Rent</th>
                                <th className="px-4 py-3 text-right font-semibold text-muted-foreground">Actions</th>
                              </tr>
                              </thead>

                              <tbody>
                              {paginatedProperties.map((property) => (
                                  <tr key={property.id} className="border-t transition-colors hover:bg-muted/30">
                                    <td className="px-4 py-4">
                                      <button
                                          type="button"
                                          onClick={() => handleOpenProperty(property.id)}
                                          className="group flex items-center gap-3 text-left"
                                      >
                                        <div className="h-12 w-14 overflow-hidden rounded-xl bg-muted">
                                          {property.images?.[0] ? (
                                              <img
                                                  src={property.images[0]}
                                                  alt=""
                                                  className="h-full w-full object-cover"
                                              />
                                          ) : (
                                              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                                <Home className="h-5 w-5" />
                                              </div>
                                          )}
                                        </div>

                                        <div className="min-w-0">
                                          <p className="max-w-[240px] truncate font-semibold group-hover:text-primary">
                                            {property.title}
                                          </p>
                                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                            <MapPin className="h-3 w-3" />
                                            {getLocation(property)}
                                          </p>
                                        </div>
                                      </button>
                                    </td>

                                    <td className="px-4 py-4">
                                      <Badge variant="secondary" className="rounded-full">
                                        {getTypeLabel(property.type)}
                                      </Badge>
                                    </td>

                                    <td className="px-4 py-4">
                                      <div className="flex flex-wrap gap-2">
                                        <Badge className="rounded-full bg-primary/10 text-primary hover:bg-primary/10">
                                          {getStatusLabel(property.status)}
                                        </Badge>

                                        {property.isVerified && (
                                            <Badge className="rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-50">
                                              Verified
                                            </Badge>
                                        )}
                                      </div>
                                    </td>

                                    <td className="px-4 py-4">
                                      <p className="font-bold text-primary">{formatPrice(property.price)}</p>
                                      <p className="text-xs text-muted-foreground">
                                        {property.priceUnit === "lease" ? "lease" : "per month"}
                                      </p>
                                    </td>

                                    <td className="px-4 py-4">
                                      <div className="flex justify-end gap-2">
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-9 w-9 rounded-xl"
                                            onClick={() => handleOpenProperty(property.id)}
                                            title="View"
                                        >
                                          <ArrowUpRight className="h-4 w-4" />
                                        </Button>

                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="h-9 w-9 rounded-xl"
                                            onClick={() => openEdit(property)}
                                            title="Edit"
                                        >
                                          <Pencil className="h-4 w-4" />
                                        </Button>

                                        <AlertDialog>
                                          <AlertDialogTrigger asChild>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-9 w-9 rounded-xl"
                                                title="Delete"
                                            >
                                              <Trash2 className="h-4 w-4 text-destructive" />
                                            </Button>
                                          </AlertDialogTrigger>

                                          <AlertDialogContent>
                                            <AlertDialogHeader>
                                              <AlertDialogTitle>Delete Property?</AlertDialogTitle>
                                              <AlertDialogDescription>
                                                This will permanently remove "{property.title}". This action cannot be undone.
                                              </AlertDialogDescription>
                                            </AlertDialogHeader>

                                            <AlertDialogFooter>
                                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                                              <AlertDialogAction
                                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                  onClick={() => handleDelete(property.id)}
                                              >
                                                Delete
                                              </AlertDialogAction>
                                            </AlertDialogFooter>
                                          </AlertDialogContent>
                                        </AlertDialog>
                                      </div>
                                    </td>
                                  </tr>
                              ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="space-y-3 md:hidden">
                            {paginatedProperties.map((property) => (
                                <div key={property.id} className="rounded-2xl border p-3">
                                  <div className="flex gap-3">
                                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                                      {property.images?.[0] ? (
                                          <img
                                              src={property.images[0]}
                                              alt=""
                                              className="h-full w-full object-cover"
                                          />
                                      ) : (
                                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                            <Home className="h-5 w-5" />
                                          </div>
                                      )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <h3 className="truncate font-semibold">{property.title}</h3>

                                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                        <MapPin className="h-3 w-3" />
                                        {getLocation(property)}
                                      </p>

                                      <div className="mt-2 flex flex-wrap gap-2">
                                        <Badge variant="secondary" className="rounded-full">
                                          {getTypeLabel(property.type)}
                                        </Badge>
                                        <Badge className="rounded-full bg-primary/10 text-primary hover:bg-primary/10">
                                          {formatPrice(property.price)}
                                        </Badge>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="mt-3 flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 rounded-xl"
                                        onClick={() => handleOpenProperty(property.id)}
                                    >
                                      View
                                    </Button>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 rounded-xl"
                                        onClick={() => openEdit(property)}
                                    >
                                      Edit
                                    </Button>
                                  </div>
                                </div>
                            ))}
                          </div>

                          {renderListingsPagination()}
                        </>
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card className="rounded-3xl border bg-white shadow-sm">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        Quick Health Check
                      </CardTitle>
                    </CardHeader>

                    <CardContent className="space-y-3">
                      <div className="rounded-2xl border p-4">
                        <p className="text-sm font-semibold">Photos added</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {properties.filter((property) => property.images?.length).length} of {properties.length} listings have photos.
                        </p>
                      </div>

                      <div className="rounded-2xl border p-4">
                        <p className="text-sm font-semibold">Contact ready</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {properties.filter((property) => property.contactNumber).length} listings have contact number.
                        </p>
                      </div>

                      <div className="rounded-2xl border p-4">
                        <p className="text-sm font-semibold">Last updated</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {properties[0]?.updatedAt ? formatDate(properties[0].updatedAt) : "No recent updates"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-3xl border bg-primary text-primary-foreground shadow-sm">
                    <CardContent className="p-5">
                      <h3 className="text-lg font-bold">Want more leads?</h3>
                      <p className="mt-2 text-sm leading-6 text-primary-foreground/80">
                        Listings with photos, furnishing details, parking, and tenant preference usually look more trustworthy.
                      </p>

                      <Button
                          variant="secondary"
                          className="mt-4 rounded-xl"
                          onClick={handlePostProperty}
                      >
                        Improve listings
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </section>
            </>
        )}

        <Dialog open={dialogOpen} onOpenChange={(open) => open ? setDialogOpen(true) : closeEditDialog()}>
          <DialogContent
              className="max-h-[88vh] max-w-4xl overflow-hidden rounded-3xl p-0"
              onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <div className="flex max-h-[88vh] flex-col">
              <DialogHeader className="shrink-0 border-b bg-white px-6 py-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <DialogTitle className="text-2xl font-bold">Edit Property</DialogTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Update only the details you want to change.
                    </p>
                  </div>

                  <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="rounded-full"
                      onClick={closeEditDialog}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
              </DialogHeader>

              <div className="min-h-0 flex-1 overflow-y-auto bg-muted/20 px-6 py-5">
                <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-3xl border bg-white shadow-sm">
                      <div className="aspect-[4/3] bg-muted">
                        {editTarget?.images?.[0] ? (
                            <img
                                src={editTarget.images[0]}
                                alt=""
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                              <Home className="h-10 w-10" />
                            </div>
                        )}
                      </div>

                      <div className="p-4">
                        <Badge variant="secondary" className="rounded-full">
                          {getTypeLabel(form.type)}
                        </Badge>

                        <h3 className="mt-3 line-clamp-2 font-bold">
                          {form.title || "Property title"}
                        </h3>

                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          {[form.locality, form.city].filter(Boolean).join(", ") || "Location"}
                        </p>

                        <p className="mt-3 text-xl font-bold text-primary">
                          {form.price ? formatPrice(Number(form.price)) : "₹0"}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-3xl border bg-white p-4 text-sm shadow-sm">
                      <p className="font-semibold">Small tip</p>
                      <p className="mt-1 leading-6 text-muted-foreground">
                        A clear title, correct city, and updated rent help tenants trust your listing faster.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-3xl border bg-white p-5 shadow-sm">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-1 md:col-span-2">
                        <Label>Title *</Label>
                        <Input
                            placeholder="e.g. Modern 2BHK Apartment in Koramangala"
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1">
                        <Label>Type *</Label>
                        <Select
                            value={form.type}
                            onValueChange={(value) =>
                                setForm({ ...form, type: value as NewPropertyForm["type"] })
                            }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {["PG", "ROOM", "APARTMENT", "FLAT", "VILLA", "COMMERCIAL"].map((type) => (
                                <SelectItem key={type} value={type}>
                                  {getTypeLabel(type)}
                                </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1">
                        <Label>Price / month (₹) *</Label>
                        <Input
                            type="number"
                            placeholder="25000"
                            value={form.price}
                            onChange={(e) => setForm({ ...form, price: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1">
                        <Label>City *</Label>
                        <Input
                            placeholder="Bangalore"
                            value={form.city}
                            onChange={(e) => setForm({ ...form, city: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1">
                        <Label>Locality</Label>
                        <Input
                            placeholder="Koramangala"
                            value={form.locality}
                            onChange={(e) => setForm({ ...form, locality: e.target.value })}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3 md:col-span-2">
                        <div className="space-y-1">
                          <Label>Beds</Label>
                          <Input
                              type="number"
                              placeholder="2"
                              value={form.beds}
                              onChange={(e) => setForm({ ...form, beds: e.target.value })}
                          />
                        </div>

                        <div className="space-y-1">
                          <Label>Baths</Label>
                          <Input
                              type="number"
                              placeholder="2"
                              value={form.baths}
                              onChange={(e) => setForm({ ...form, baths: e.target.value })}
                          />
                        </div>

                        <div className="space-y-1">
                          <Label>Sq.ft</Label>
                          <Input
                              type="number"
                              placeholder="1200"
                              value={form.squareFeet}
                              onChange={(e) => setForm({ ...form, squareFeet: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <Label>Contact Number</Label>
                        <Input
                            placeholder="+91-9876543210"
                            value={form.contactNumber}
                            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <Label>Description</Label>
                        <textarea
                            rows={4}
                            placeholder="Describe the property..."
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="shrink-0 border-t bg-white px-6 py-4">
                <Button variant="outline" onClick={closeEditDialog}>
                  Cancel
                </Button>

                <Button
                    className="bg-primary text-primary-foreground"
                    onClick={handleSave}
                    disabled={saving}
                >
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>
  );
};

export default OwnerDashboard;