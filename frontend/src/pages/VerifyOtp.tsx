import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { api, ApiError, type OtpChannel, type OtpPurpose } from "@/lib/api";
import { Loader2, MailCheck, Phone, ShieldCheck } from "lucide-react";

interface VerifyOtpState {
  identifier: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  /** true when the caller already triggered a send (e.g. registration just
   *  fired one) — skips the automatic send-on-mount and only starts the
   *  resend cooldown, so the page doesn't immediately hit the rate limit. */
  autoSent?: boolean;
  /** Where to go after a successful verify. Defaults by purpose below. */
  returnTo?: string;
}

const RESEND_COOLDOWN_SECONDS = 30;

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { completePhoneVerification, markEmailVerified } = useAuth();

  const state = location.state as VerifyOtpState | null;

  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const hasAutoSent = useRef(false);

  const isPhone = state?.channel === "PHONE";
  const isLogin = state?.purpose === "LOGIN";
  const defaultReturnTo =
      state?.purpose === "PHONE_VERIFICATION" || isLogin
          ? "/dashboard"
          : "/post-property";

  // LOGIN isn't an extra "prove it's you" step bolted onto another login —
  // for the OTP sign-in method this code IS the login, so it shouldn't read
  // like a verification gate. PHONE_VERIFICATION (one-time, at registration)
  // and EMAIL_VERIFICATION (unlocks posting) keep their own framing.
  const heading = isLogin
      ? "Enter your login code"
      : isPhone
          ? "Verify your phone number"
          : "Verify your email";
  const cardDescription = isLogin
      ? "Enter the code to finish signing in — no separate verification needed."
      : isPhone
          ? "This confirms it's really you before we let you sign in."
          : "This unlocks posting a property from your account.";

  useEffect(() => {
    if (!state || hasAutoSent.current) return;
    hasAutoSent.current = true;
    if (state.autoSent) {
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } else {
      void handleSend(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!state) {
    return (
        <div className="min-h-screen flex flex-col">
          <Header />
          <main className="flex-1 flex items-center justify-center px-4">
            <Card className="w-full max-w-md text-center">
              <CardContent className="pt-6 space-y-3">
                <p className="text-muted-foreground">
                  We don't have a verification in progress to show here.
                </p>
                <Button asChild className="w-full">
                  <Link to="/login">Back to Login</Link>
                </Button>
              </CardContent>
            </Card>
          </main>
          <Footer />
        </div>
    );
  }

  const handleSend = async (silent = false) => {
    setSending(true);
    try {
      await api.sendOtp(state.identifier, state.channel, state.purpose);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      if (!silent) toast({ title: "Code sent", description: `Check your ${isPhone ? "phone" : "email"} for the 6-digit code.` });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Couldn't send the code. Please try again.";
      toast({ title: "Couldn't send code", description: message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length !== 6) {
      toast({ title: "Enter the 6-digit code", variant: "destructive" });
      return;
    }
    setVerifying(true);
    try {
      const res = await api.verifyOtp(state.identifier, state.channel, state.purpose, code.trim());
      if (state.purpose === "PHONE_VERIFICATION" && res.auth) {
        completePhoneVerification(res.auth);
        toast({ title: "Phone verified!", description: "Welcome to RentPEasy." });
      } else if (state.purpose === "LOGIN" && res.auth) {
        completePhoneVerification(res.auth);
        toast({ title: "Welcome back!", description: "You've been logged in successfully." });
      } else {
        markEmailVerified();
        toast({ title: "Email verified!", description: "You can now post a property." });
      }
      navigate(state.returnTo ?? defaultReturnTo);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Verification failed.";
      toast({ title: "Incorrect code", description: message, variant: "destructive" });
    } finally {
      setVerifying(false);
    }
  };

  return (
      <div className="min-h-screen flex flex-col bg-gradient-hero">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                {isPhone ? <Phone className="h-6 w-6" /> : <MailCheck className="h-6 w-6" />}
              </div>
              <h1 className="text-2xl font-bold">{heading}</h1>
              <p className="text-muted-foreground mt-1">
                Enter the 6-digit code sent to{" "}
                <span className="font-medium text-foreground">{state.identifier}</span>
              </p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Enter Code</CardTitle>
                <CardDescription>
                  {cardDescription}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleVerify} className="space-y-4">
                  <Input
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      placeholder="••••••"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      className="text-center text-2xl tracking-[0.5em] h-14"
                      autoFocus
                  />
                  <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90" disabled={verifying}>
                    {verifying ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                    Verify
                  </Button>
                </form>
                <div className="mt-4 text-center text-sm text-muted-foreground">
                  Didn't get a code?{" "}
                  <button
                      type="button"
                      onClick={() => handleSend(false)}
                      disabled={cooldown > 0 || sending}
                      className="font-medium text-primary hover:underline disabled:no-underline disabled:text-muted-foreground disabled:cursor-not-allowed"
                  >
                    {sending ? "Sending…" : cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
        <Footer />
      </div>
  );
};

export default VerifyOtp;