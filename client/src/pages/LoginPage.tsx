import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/useToast";
import { apiSend } from "@/lib/api";

export default function LoginPage() {
  const { user, login, isLoggingIn, loginError } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      await login({ email, password, rememberMe });
    } catch {
      // surfaced via loginError below
    }
  }

  async function handleForgot(e: FormEvent) {
    e.preventDefault();
    try {
      await apiSend("POST", "/auth/forgot-password", { email: forgotEmail });
      setForgotSent(true);
    } catch {
      toast({ title: "Something went wrong", variant: "destructive" });
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-[var(--color-surface)] p-4">
      <div className="w-full max-w-sm rounded-[var(--radius-card)] border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex size-10 items-center justify-center rounded-xl bg-blue-50">
            <GraduationCap className="size-5 text-[var(--color-primary)]" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900">University Operations Portal</h1>
          <p className="text-sm text-slate-500">Sign in to manage university operations</p>
        </div>

        {!forgotOpen ? (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.com"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <Checkbox checked={rememberMe} onCheckedChange={(v) => setRememberMe(v === true)} />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-sm font-medium text-[var(--color-primary)] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            {loginError && <p className="text-sm text-red-600">{loginError}</p>}
            <Button type="submit" disabled={isLoggingIn} className="mt-2 w-full">
              {isLoggingIn ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="flex flex-col gap-4">
            {forgotSent ? (
              <p className="text-sm text-slate-600">
                If that email exists, a password reset link has been sent.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="forgot-email">Email</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@university.com"
                />
              </div>
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setForgotOpen(false);
                  setForgotSent(false);
                }}
              >
                Back to sign in
              </Button>
              {!forgotSent && (
                <Button type="submit" className="flex-1">
                  Send link
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
