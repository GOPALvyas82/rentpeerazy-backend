import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import {
  UserPlus, Loader2, Eye, EyeOff, User, Mail, Phone, Lock, Users, Building2, Check,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Standard password policy: 8+ chars, at least one lowercase, one
// uppercase, one digit and one special character — not just "any text".
// Mirrored server-side in RegisterRequest.java so a request that somehow
// skips this client check (e.g. a raw API call) is still rejected.
function getPasswordError(password: string): string | null {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[a-z]/.test(password)) return "Password must include a lowercase letter";
  if (!/[A-Z]/.test(password)) return "Password must include an uppercase letter";
  if (!/\d/.test(password)) return "Password must include a number";
  if (!/[^A-Za-z0-9]/.test(password)) return "Password must include a special character (e.g. !@#$%)";
  return null;
}

const ROLE_OPTIONS = [
  { value: "TENANT", label: "Tenant", icon: Users },
  { value: "OWNER", label: "Owner", icon: Building2 },
] as const;

const Register = () => {
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"USER" | "TENANT" | "OWNER">("TENANT");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" }); return;
    }
    const passwordError = getPasswordError(password);
    if (passwordError) {
      toast({ title: passwordError, variant: "destructive" }); return;
    }
    if (username.length < 3) {
      toast({ title: "Username must be at least 3 characters", variant: "destructive" }); return;
    }
    if (!phone.trim()) {
      toast({ title: "Phone number is required", variant: "destructive" }); return;
    }
    setLoading(true);
    const result = await register({
      username: username.trim(),
      email: email.trim(),
      password,
      fullName: fullName.trim(),
      phoneNumber: phone.trim(),
      role,
    });
    setLoading(false);
    if (result.success) {
      // Deliberately not "Account created" — the account isn't real until
      // phone verification completes, so this stays framed as one more step.
      toast({ title: "Verify your phone", description: "We've sent a 6-digit code to finish signing up." });
      navigate("/verify-otp", {
        state: {
          identifier: result.phoneNumber ?? phone.trim(),
          channel: "PHONE",
          purpose: "PHONE_VERIFICATION",
          // register() already triggered the OTP send server-side.
          autoSent: true,
        },
      });
    } else {
      toast({ title: "Registration Failed", description: result.error, variant: "destructive" });
    }
  };

  return (
      <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-hero px-4 py-3">
        {/* Slow-drifting blurred blobs — keeps the background alive instead
            of a flat / white slab. Pure CSS (no JS), so it costs nothing and
            keeps working if this page is ever prerendered. */}
        <style>{`
          @keyframes reg-blob-a { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(40px, -30px) scale(1.12); } }
          @keyframes reg-blob-b { 0%, 100% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-35px, 30px) scale(1.08); } }
          @keyframes reg-blob-c { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.15); } }
        `}</style>
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl [animation:reg-blob-a_9s_ease-in-out_infinite]" />
        <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-emerald-300/25 blur-3xl [animation:reg-blob-b_11s_ease-in-out_infinite]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-200/20 blur-3xl [animation:reg-blob-c_13s_ease-in-out_infinite]" />

        <div className="relative w-full max-w-md space-y-2">
          <div className="text-center">
            <Link to="/" className="inline-flex items-center space-x-2 mb-1">
              <div className="h-7 w-7 rounded-lg bg-gradient-primary shadow-sm" />
              <span className="text-xl font-bold text-primary">RentEasy</span>
            </Link>
            <h1 className="text-lg font-bold">Create an Account</h1>
            <p className="text-xs text-muted-foreground">Zero brokerage. Join in under a minute.</p>
          </div>
          <Card className="rounded-2xl border-0 shadow-xl ring-1 ring-black/5 backdrop-blur-sm bg-card/95">
            <CardContent className="p-4">
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">I am a *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {ROLE_OPTIONS.map((opt) => {
                      const RoleIcon = opt.icon;
                      const active = role === opt.value;
                      return (
                          <button
                              key={opt.value}
                              type="button"
                              onClick={() => setRole(opt.value)}
                              className={`relative flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-all ${
                                  active
                                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                      : "border-input bg-background hover:border-primary/40 hover:bg-muted"
                              }`}
                          >
                            <RoleIcon className="h-4 w-4" />
                            {opt.label}
                            {active && <Check className="absolute right-2 h-3.5 w-3.5" />}
                          </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Username *</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input className="pl-9" placeholder="john_doe" value={username}
                           onChange={(e) => setUsername(e.target.value)} required autoComplete="username" autoFocus />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium">Full Name</label>
                  <Input placeholder="John Doe" value={fullName}
                         onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Email *</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-9" type="email" placeholder="you@example.com" value={email}
                             onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Phone *</label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-9" type="tel" placeholder="+91-9876543210" value={phone}
                             onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" />
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Password *</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-9 pr-9" type={showPassword ? "text" : "password"} placeholder="e.g. Rent@2024"
                             value={password} onChange={(e) => setPassword(e.target.value)}
                             required autoComplete="new-password" />
                      <button type="button"
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                              onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-sm font-medium">Confirm *</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-9" type="password" placeholder="Repeat password" value={confirmPassword}
                             onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground -mt-1">
                  8+ chars: uppercase, lowercase, number & special character.
                </p>
                <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground shadow-md transition-transform hover:scale-[1.01] hover:opacity-95" disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
                  Create Account
                </Button>
              </form>
            </CardContent>
          </Card>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-primary font-medium hover:underline">Sign In</Link>
          </p>
        </div>
      </div>
  );
};

export default Register;