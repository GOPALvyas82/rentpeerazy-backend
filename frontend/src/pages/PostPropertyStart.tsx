import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BadgeCheck, MailWarning, Users, Zap, Quote } from "lucide-react";
import { useLocationOptions } from "@/hooks/use-location-options";
import { DEFAULT_STATE_ID, DEFAULT_CITY_ID } from "@/hooks/use-default-location";
import { useAuth } from "@/contexts/AuthContext";


const AD_TYPES = [
  { id: "rent", label: "Rent", desc: "List your flat for monthly rent" },
  { id: "pg", label: "PG / Hostel", desc: "List beds in a PG or hostel" },
  { id: "flatmates", label: "Flatmates", desc: "Find a flatmate to share with" },
] as const;

type AdType = (typeof AD_TYPES)[number]["id"];

const PostPropertyStart = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const needsEmailVerification = !!user && !user.emailVerified;

  // We currently only serve Rajasthan/Jaipur, so default the State/City
  // pickers to that instead of making every owner select it manually before
  // they can even continue (handleStart below silently no-ops without both).
  // Setting the known ID as the initial value (rather than resolving it
  // from the API response after the fact) means the field already shows
  // the right selection on first render, with no "Select state" flash.
  const [selectedStateId, setSelectedStateId] = useState(DEFAULT_STATE_ID);
  const [selectedCityId, setSelectedCityId] = useState(DEFAULT_CITY_ID);

  const {
    states,
    cities,
    loadingStates,
    loadingCities,
  } = useLocationOptions(selectedStateId);

  const [whatsapp, setWhatsapp] = useState(true);
  const [adType, setAdType] = useState<AdType>("rent");

  const handleStart = () => {
    const selectedState = states.find(
        (state) => String(state.id) === selectedStateId
    );

    const selectedCity = cities.find(
        (city) => String(city.id) === selectedCityId
    );

    if (!selectedState || !selectedCity) {
      return;
    }

    const params = new URLSearchParams();

    params.set("stateId", String(selectedState.id));
    params.set("state", selectedState.name);
    params.set("cityId", String(selectedCity.id));
    params.set("city", selectedCity.name);

    if (adType === "pg") {
      navigate(`/post-property/pg?${params.toString()}`);
      return;
    }

    params.set("mode", adType);

    navigate(`/post-property/flat?${params.toString()}`);
  };

  return (
      <div className="min-h-screen bg-muted/20 flex flex-col">
        <Header />

        <main className="flex-1 container py-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl md:text-3xl font-bold">
              Sell or Rent your Property <span className="text-primary">For Free</span>
            </h1>
            <div className="hidden md:block text-sm bg-muted px-4 py-2 rounded-md">
              Looking for a property?{" "}
              <button
                  onClick={() => navigate("/properties")}
                  className="text-primary font-semibold underline-offset-4 hover:underline"
              >
                Click Here
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6">
            {/* Left info panel */}
            <aside className="bg-muted/40 border rounded-xl p-6 space-y-6">
              <div>
                <h3 className="font-semibold text-lg mb-4">Why Post through us?</h3>
                <ul className="space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <BadgeCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Zero Brokerage</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Zap className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>Faster Tenants</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Users className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                    <span>10 lac tenants / buyers connections</span>
                  </li>
                </ul>
              </div>

              <div className="border-t pt-5">
                <h4 className="font-semibold mb-2">30 Lac+ Home Owners Trust Us</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <Quote className="h-4 w-4 inline mr-1 text-primary" />
                  This is a free property ad posting site that I have tried before. It helps me well and
                  gets the right tenants for my properties. The 1st person identified by them has become
                  the tenant!
                </p>
                <p className="text-xs font-semibold mt-3">Janardhana <span className="text-muted-foreground font-normal">| Bangalore</span></p>
              </div>
            </aside>

            {/* Right form panel */}
            <section className="bg-background border rounded-xl p-6 md:p-10 shadow-sm">
              <div className="max-w-md mx-auto space-y-7">
                {needsEmailVerification && (
                    <Card className="border-amber-300 bg-amber-50">
                      <CardContent className="flex items-start gap-3 p-4">
                        <MailWarning className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-amber-900">
                            Verify your email to post a property
                          </p>
                          <p className="text-xs text-amber-800">
                            We need to confirm {user?.email} before your listing can go live.
                          </p>
                          <Button
                              type="button"
                              size="sm"
                              onClick={() =>
                                  navigate("/verify-otp", {
                                    state: {
                                      identifier: user?.email,
                                      channel: "EMAIL",
                                      purpose: "EMAIL_VERIFICATION",
                                      autoSent: false,
                                      returnTo: "/post-property",
                                    },
                                  })
                              }
                              className="bg-amber-600 hover:bg-amber-700 text-white"
                          >
                            Verify Email
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                )}

                {/* State and City */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Select
                      value={selectedStateId}
                      onValueChange={(value) => {
                        setSelectedStateId(value);
                        setSelectedCityId("");
                      }}
                      disabled={loadingStates}
                  >
                    <SelectTrigger className="h-12 text-base">
                      <SelectValue
                          placeholder={
                            loadingStates ? "Loading states..." : "Select state"
                          }
                      />
                    </SelectTrigger>

                    <SelectContent>
                      {states.map((state) => (
                          <SelectItem
                              key={state.id}
                              value={String(state.id)}
                          >
                            {state.name}
                          </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                      value={selectedCityId}
                      onValueChange={setSelectedCityId}
                      disabled={!selectedStateId || loadingCities}
                  >
                    <SelectTrigger className="h-12 text-base">
                      <SelectValue
                          placeholder={
                            loadingCities
                                ? "Loading cities..."
                                : selectedStateId
                                    ? "Select city"
                                    : "Select state first"
                          }
                      />
                    </SelectTrigger>

                    <SelectContent>
                      {cities.map((city) => (
                          <SelectItem
                              key={city.id}
                              value={String(city.id)}
                          >
                            {city.name}
                          </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* WhatsApp */}
                <div className="flex items-center justify-center gap-3">
                  <span className="text-sm">Get updates on</span>
                  <span className="inline-flex items-center gap-1 text-sm font-medium">
                  <span className="inline-block h-5 w-5 rounded-full bg-green-500 text-white text-xs flex items-center justify-center">✓</span>
                  WhatsApp
                </span>
                  <Switch checked={whatsapp} onCheckedChange={setWhatsapp} />
                </div>

                {/* Ad type */}
                <div>
                  <p className="text-center text-sm font-semibold mb-3">Select Property Ad Type</p>
                  <div className="grid grid-cols-3 gap-2 border rounded-md p-2">
                    {AD_TYPES.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => setAdType(t.id)}
                            title={t.desc}
                            className={`py-3 px-2 rounded-md text-sm font-semibold transition-colors ${
                                adType === t.id
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted hover:bg-muted/70"
                            }`}
                        >
                          {t.label}
                        </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground text-center mt-2">
                    {AD_TYPES.find((t) => t.id === adType)?.desc}
                  </p>
                </div>

                <Button
                    onClick={handleStart}
                    disabled={!selectedStateId || !selectedCityId || needsEmailVerification}
                    className="w-full h-12 text-base font-semibold bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                >
                  {needsEmailVerification ? "Verify your email to continue" : "Start Posting Free Property"}
                </Button>
              </div>
            </section>
          </div>
        </main>

        <Footer />
      </div>
  );
};

export default PostPropertyStart;