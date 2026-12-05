import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { api, ApiError } from "@/lib/api";
import { Eye, EyeOff, LogIn, Loader2, User, Lock, ArrowRightLeft, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type LoginMethod = "password" | "otp";

const Login = () => {
  // OTP first — it's the faster, passwordless path. Password stays one tap
  // away behind "Try another way" instead of fighting for equal billing.
  const [method, setMethod] = useState<LoginMethod>("otp");

  // Username is the one thing both methods need — entered once, up front.
  // Which method is picked only changes what happens after that.
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast({ title: "Please fill in all fields", variant: "destructive" }); return;
    }
    setLoading(true);
    const result = await login(username.trim(), password);
    setLoading(false);
    if (result.success) {
      toast({ title: "Welcome back!", description: "You've been logged in successfully." });
      navigate("/dashboard");
    } else if (result.code === "PHONE_NOT_VERIFIED" && result.identifier) {
      toast({ title: "Phone verification required", description: "Enter the code we're sending to your phone." });
      navigate("/verify-otp", {
        state: {
          identifier: result.identifier,
          channel: "PHONE",
          purpose: "PHONE_VERIFICATION",
          // Nothing has been sent for this login attempt yet — the screen
          // fires the first send itself.
          autoSent: false,
        },
      });
    } else {
      toast({ title: "Login Failed", description: result.error ?? "Invalid username or password.", variant: "destructive" });
    }
  };

  // Passwordless path: just the username — the account's own phone number
  // (resolved server-side) is where the LOGIN-purpose OTP actually goes, so
  // nobody has to remember or retype it here. The Verify OTP screen (same
  // one the password path lands on) finishes the job from there.
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      toast({ title: "Enter your username", variant: "destructive" }); return;
    }
    setSendingOtp(true);
    try {
      const res = await api.sendLoginOtp(username.trim());
      toast({ title: "Code sent", description: `Enter the 6-digit code sent to ${res.maskedIdentifier}.` });
      navigate("/verify-otp", {
        state: {
          identifier: res.identifier,
          channel: "PHONE",
          purpose: "LOGIN",
          autoSent: true,
          returnTo: "/dashboard",
        },
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === "PHONE_NOT_VERIFIED" && err.identifier) {
        toast({ title: "Phone verification required", description: "Enter the code we're sending to your phone." });
        navigate("/verify-otp", {
          state: {
            identifier: err.identifier,
            channel: "PHONE",
            purpose: "PHONE_VERIFICATION",
            autoSent: false,
          },
        });
        return;
      }
      const message = err instanceof ApiError ? err.message : "Couldn't send the code. Please try again.";
      toast({ title: "Couldn't send code", description: message, variant: "destructive" });
    } finally {
      setSendingOtp(false);
    }
  };

  return (
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-hero px-4 py-6">
        {/* Same slow-drifting blurred-blob treatment as the register page —
            keeps the two auth screens feeling like one product. */}
        <style>{`
          @keyframes login-blob-a { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-35px, 25px) scale(1.1); } }
          @keyframes login-blob-b { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(30px, -25px) scale(1.08); } }
        `}</style>
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl [animation:login-blob-a_10s_ease-in-out_infinite]" />
        <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-emerald-300/25 blur-3xl [animation:login-blob-b_12s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md space-y-4">
          <div className="text-center">
            <Link to="/" className="inline-flex items-center space-x-2 mb-2">
              <div className="h-8 w-8 rounded-lg bg-gradient-primary shadow-sm" />
              <span className="text-2xl font-bold text-primary">RentEasy</span>
            </Link>
            <h1 className="text-2xl font-bold">Welcome Back</h1>
            <p className="text-muted-foreground mt-1">Sign in to your account</p>
          </div>

          <Card className="rounded-2xl border-0 shadow-xl ring-1 ring-black/5 backdrop-blur-sm bg-card/95">
            <CardContent className="p-5 space-y-4">
              <form onSubmit={method === "otp" ? handleOtpSubmit : handlePasswordSubmit} className="space-y-3">
                {/* Username is the one field every login method starts
                    from — which method is picked below only changes what
                    happens after this, never what's asked here. */}
                <div className="space-y-1">
                  <label className="text-sm font-medium">Username</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-9" type="text" placeholder="your_username" value={username}
                           onChange={(e) => setUsername(e.target.value)} required autoComplete="username" autoFocus />
                  </div>
                </div>

                {method === "password" && (
                    <div className="space-y-1">
                      <label className="text-sm font-medium">Password</label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input className="pl-9 pr-9" type={showPassword ? "text" : "password"} placeholder="Enter password"
                               value={password} onChange={(e) => setPassword(e.target.value)}
                               required autoComplete="current-password" />
                        <button type="button"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                onClick={() => setShowPassword(!showPassword)}>
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                )}

                {method === "otp" ? (
                    <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground shadow-md transition-transform hover:scale-[1.01] hover:opacity-95" disabled={sendingOtp}>
                      {sendingOtp ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ArrowRight className="h-4 w-4 mr-2" />}
                      Send Code
                    </Button>
                ) : (
                    <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground shadow-md transition-transform hover:scale-[1.01] hover:opacity-95" disabled={loading}>
                      {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <LogIn className="h-4 w-4 mr-2" />}
                      Sign In
                    </Button>
                )}

                {method === "otp" && (
                    <p className="text-xs text-muted-foreground text-center">
                      No password needed — we'll text a 6-digit code to the phone on your account.
                    </p>
                )}
              </form>

              <button
                  type="button"
                  onClick={() => setMethod(method === "otp" ? "password" : "otp")}
                  className="flex w-full items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
                {method === "otp" ? "Try another way — use your password" : "Try another way — use OTP instead"}
              </button>
            </CardContent>
          </Card>
          <p className="text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/register" className="text-primary font-medium hover:underline">Sign Up</Link>
          </p>
        </div>
      </div>
  );
};

export default Login;