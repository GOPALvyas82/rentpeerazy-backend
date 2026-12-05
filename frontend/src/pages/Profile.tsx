import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
    ArrowRight,
    BadgeCheck,
    Building2,
    CalendarDays,
    Camera,
    CheckCircle2,
    Home,
    Loader2,
    LogOut,
    Mail,
    Phone,
    ShieldAlert,
    ShieldCheck,
    Sparkles,
    User,
    UserCircle2,
} from "lucide-react";
import {
    loadSession,
    updateSessionAvatar,
    uploadImageToCloudinary,
} from "@/lib/api";

const ROLE_LABELS: Record<string, string> = {
    OWNER: "Property Owner",
    USER: "User",
    TENANT: "Tenant",
    ADMIN: "Admin",
};

function formatJoinedDate(date?: string | null) {
    if (!date) return "Recently joined";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Recently joined";

    return parsed.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
    });
}

function getInitials(name?: string | null, username?: string | null) {
    const source = name?.trim() || username?.trim() || "U";

    return source
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
}

const Profile = () => {
    const navigate = useNavigate();
    const { toast } = useToast();
    const { user, logout } = useAuth();
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const session = loadSession();
    const [avatarUrl, setAvatarUrl] = useState(session?.avatarUrl ?? "");
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    if (!user) {
        return (
            <div className="min-h-screen bg-muted/30">
                <Header />

                <main className="container py-20">
                    <Card className="mx-auto max-w-md rounded-3xl border bg-white shadow-sm">
                        <CardContent className="p-8 text-center">
                            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                                <UserCircle2 className="h-8 w-8" />
                            </div>

                            <h1 className="mt-5 text-2xl font-bold">Please login first</h1>

                            <p className="mt-2 text-sm text-muted-foreground">
                                You need to be signed in to view your profile.
                            </p>

                            <Button className="mt-6 rounded-xl" onClick={() => navigate("/login")}>
                                Go to Login
                            </Button>
                        </CardContent>
                    </Card>
                </main>

                <Footer />
            </div>
        );
    }

    const displayName = user.fullName || user.username;
    const roleLabel = ROLE_LABELS[user.role] ?? user.role;
    const joinedDate = formatJoinedDate(user.createdAt);
    const initials = getInitials(displayName, user.username);

    const handleAvatarClick = () => {
        fileInputRef.current?.click();
    };

    const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast({
                title: "Please upload an image",
                variant: "destructive",
            });
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast({
                title: "Image is too large",
                description: "Please upload an image under 5MB.",
                variant: "destructive",
            });
            return;
        }

        setUploadingAvatar(true);

        try {
            const url = await uploadImageToCloudinary(file);
            updateSessionAvatar(url);
            setAvatarUrl(url);

            toast({
                title: "Profile photo updated",
            });
        } catch (err) {
            toast({
                title: "Upload failed",
                description: err instanceof Error ? err.message : "Please try again.",
                variant: "destructive",
            });
        } finally {
            setUploadingAvatar(false);
            event.target.value = "";
        }
    };

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    const profileItems: Array<{
        label: string;
        value: string;
        icon: typeof User;
        verified?: boolean;
        verify?: { identifier: string; channel: "PHONE" | "EMAIL"; purpose: "PHONE_VERIFICATION" | "EMAIL_VERIFICATION" };
    }> = [
        {
            label: "Username",
            value: user.username,
            icon: User,
        },
        {
            label: "Email",
            value: user.email,
            icon: Mail,
            verified: user.emailVerified,
            verify: { identifier: user.email, channel: "EMAIL", purpose: "EMAIL_VERIFICATION" },
        },
        {
            label: "Phone",
            value: user.phoneNumber || "Not added",
            icon: Phone,
            verified: user.phoneVerified,
            verify: { identifier: user.phoneNumber, channel: "PHONE", purpose: "PHONE_VERIFICATION" },
        },
        {
            label: "Joined",
            value: joinedDate,
            icon: CalendarDays,
        },
    ];

    return (
        <div className="min-h-screen bg-muted/30">
            <Header />

            <main className="container py-6 md:py-10">
                <section className="relative overflow-hidden rounded-3xl border bg-white shadow-sm">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-transparent to-emerald-50" />

                    <div className="relative p-6 md:p-8">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <Badge className="mb-4 rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">
                                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                                    My Profile
                                </Badge>

                                <h1 className="flex flex-wrap items-center gap-2 text-3xl font-bold tracking-tight md:text-4xl">
                                    Hey, {displayName}
                                    <BadgeCheck className="h-7 w-7 fill-sky-500 text-white md:h-8 md:w-8" />
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
                                    Manage your account details, profile photo, and quick access to your RentPeRazi workspace.
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                {user.role === "OWNER" && (
                                    <Button
                                        className="h-11 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                        onClick={() => navigate("/dashboard")}
                                    >
                                        <Building2 className="mr-2 h-4 w-4" />
                                        Owner Dashboard
                                    </Button>
                                )}

                                <Button
                                    variant="outline"
                                    className="h-11 rounded-xl bg-white"
                                    onClick={handleLogout}
                                >
                                    <LogOut className="mr-2 h-4 w-4" />
                                    Logout
                                </Button>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mt-6 grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
                    <Card className="self-start overflow-hidden rounded-3xl border bg-white shadow-sm">
                        <CardContent className="p-0">
                            <div className="bg-gradient-to-br from-primary/10 to-emerald-50 px-6 py-7 text-center">
                                <div className="relative mx-auto h-28 w-28">
                                    <button
                                        type="button"
                                        onClick={handleAvatarClick}
                                        className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-white bg-white shadow-md"
                                        disabled={uploadingAvatar}
                                    >
                                        {avatarUrl ? (
                                            <img
                                                src={avatarUrl}
                                                alt={displayName}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center bg-primary/10 text-4xl font-bold text-primary">
                                                {initials}
                                            </div>
                                        )}

                                        {uploadingAvatar && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                                                <Loader2 className="h-7 w-7 animate-spin" />
                                            </div>
                                        )}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleAvatarClick}
                                        className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-105"
                                        disabled={uploadingAvatar}
                                    >
                                        <Camera className="h-4 w-4" />
                                    </button>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleAvatarUpload}
                                    />
                                </div>

                                <h2 className="mt-4 flex items-center justify-center gap-2 text-2xl font-bold">
                                    {displayName}
                                    <BadgeCheck className="h-6 w-6 fill-sky-500 text-white" />
                                </h2>

                                <div className="mt-2 flex justify-center">
                                    <Badge variant="secondary" className="rounded-full px-3 py-1">
                                        <Home className="mr-1.5 h-3.5 w-3.5" />
                                        {roleLabel}
                                    </Badge>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="space-y-6">
                        <Card className="rounded-3xl border bg-white shadow-sm">
                            <CardContent className="p-5 md:p-6">
                                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                                    <div>
                                        <h2 className="text-xl font-bold">Account details</h2>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Your basic RentPeRazi profile information.
                                        </p>
                                    </div>

                                    <Badge className="w-fit rounded-full bg-primary/10 px-3 py-1 text-primary hover:bg-primary/10">
                                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                        Active
                                    </Badge>
                                </div>

                                <Separator className="my-5" />

                                <div className="grid gap-3 md:grid-cols-2">
                                    {profileItems.map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <div
                                                key={item.label}
                                                className="rounded-2xl border bg-muted/20 p-4 transition-colors hover:bg-muted/40"
                                            >
                                                <div className="flex items-start gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                                        <Icon className="h-5 w-5" />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                                                {item.label}
                                                            </p>

                                                            {item.verified === true && (
                                                                <Badge className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700 hover:bg-emerald-100">
                                                                    <ShieldCheck className="mr-1 h-3 w-3" />
                                                                    Verified
                                                                </Badge>
                                                            )}
                                                            {item.verified === false && (
                                                                <Badge variant="outline" className="rounded-full border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-700 hover:bg-amber-50">
                                                                    <ShieldAlert className="mr-1 h-3 w-3" />
                                                                    Not verified
                                                                </Badge>
                                                            )}
                                                        </div>

                                                        <p className="mt-1 break-words text-sm font-semibold text-foreground">
                                                            {item.value}
                                                        </p>

                                                        {item.verified === false && item.verify && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    navigate("/verify-otp", {
                                                                        state: {
                                                                            identifier: item.verify!.identifier,
                                                                            channel: item.verify!.channel,
                                                                            purpose: item.verify!.purpose,
                                                                            autoSent: false,
                                                                            returnTo: "/profile",
                                                                        },
                                                                    })
                                                                }
                                                                className="mt-1.5 text-xs font-medium text-primary hover:underline"
                                                            >
                                                                Verify now
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                        <div className="grid gap-6 md:grid-cols-2">
                            <Card className="rounded-3xl border bg-white shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                        <Building2 className="h-6 w-6" />
                                    </div>

                                    <h3 className="mt-4 text-lg font-bold">Manage listings</h3>

                                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                                        View your posted properties, edit details, and keep your listings fresh.
                                    </p>

                                    <Button
                                        variant="outline"
                                        className="mt-4 rounded-xl"
                                        onClick={() => navigate(user.role === "OWNER" ? "/dashboard" : "/properties")}
                                    >
                                        {user.role === "OWNER" ? "Open dashboard" : "Explore properties"}
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardContent>
                            </Card>

                            <Card className="rounded-3xl border bg-primary text-primary-foreground shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                                        <Sparkles className="h-6 w-6" />
                                    </div>

                                    <h3 className="mt-4 text-lg font-bold">Ready for more leads?</h3>

                                    <p className="mt-2 text-sm leading-6 text-primary-foreground/80">
                                        Add complete property details and photos to help tenants trust your listing faster.
                                    </p>

                                    <Button
                                        variant="secondary"
                                        className="mt-4 rounded-xl"
                                        onClick={() => navigate("/post-property")}
                                    >
                                        Post Property
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
};

export default Profile;