import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { safeReturnTo } from "../lib/navigation";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (r: { credential?: string }) => void }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const schema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});
type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { user, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const passwordWasReset = searchParams.get("reset") === "success";
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const googleClientId =
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    "38515397055-k9tsm2ipuv7h4k4pfmdf5nrcugnfakit.apps.googleusercontent.com";

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (user) {
      if (searchParams.get("mobile") === "1") {
        window.location.href = `drckrishna://auth?token=${encodeURIComponent(user.token)}&user=${encodeURIComponent(JSON.stringify(user))}`;
        return;
      }
      navigate(returnTo, { replace: true });
    }
  }, [navigate, returnTo, searchParams, user]);

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;

    const interval = setInterval(() => {
      if (window.google?.accounts?.id && googleBtnRef.current) {
        clearInterval(interval);
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: async (response: { credential?: string }) => {
            if (response.credential) {
              try {
                await loginWithGoogle(response.credential);
                if (searchParams.get("mobile") !== "1") {
                  navigate(returnTo, { replace: true });
                }
              } catch (error) {
                setError("root", {
                  message: error instanceof Error ? error.message : "Google sign in failed.",
                });
              }
            }
          },
        });
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          theme: "outline",
          size: "large",
          width: 380,
          text: "continue_with",
          shape: "rectangular",
        });
      }
    }, 200);

    return () => clearInterval(interval);
  }, [googleClientId, loginWithGoogle, navigate, returnTo, searchParams, setError]);

  const submit = handleSubmit(async (values) => {
    try {
      await login(values.email.trim().toLowerCase(), values.password);
      if (searchParams.get("mobile") !== "1") {
        navigate(returnTo, { replace: true });
      }
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to sign in." });
    }
  });

  const isMobile = searchParams.get("mobile") === "1";

  if (user && isMobile) {
    const deepLink = `drckrishna://auth?token=${encodeURIComponent(user.token)}&user=${encodeURIComponent(JSON.stringify(user))}`;
    return (
      <section className="auth-section container">
        <div className="auth-card" style={{ textAlign: "center", padding: "40px 24px" }}>
          <div style={{ fontSize: "52px", marginBottom: "16px" }}>🎉</div>
          <h1>Login Successful!</h1>
          <p style={{ margin: "12px 0 24px", color: "#64748B", fontSize: "16px" }}>
            Welcome back, <strong>{user.name}</strong>! Returning to the DRC Krishna app...
          </p>
          <a
            href={deepLink}
            className="button button--primary button--wide"
            style={{ display: "inline-block", textDecoration: "none", padding: "14px 24px", fontSize: "16px", fontWeight: "bold" }}
          >
            Open DRC Krishna App
          </a>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-section container">
      <div className="auth-card">
        <span className="auth-icon"><LogIn /></span>
        <h1>Sign in to continue</h1>
        <p>Access your cart, delivery addresses and order history.</p>
        {passwordWasReset && (
          <div className="notice notice--success" role="status">
            Your password has been reset. Sign in with your new password.
          </div>
        )}
        <form className="form-stack" onSubmit={submit} noValidate>
          {errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}
          <label>Email address<input autoComplete="email" type="email" {...register("email")} /></label>
          {errors.email && <span className="field-error">{errors.email.message}</span>}
          <label>Password<input autoComplete="current-password" type="password" {...register("password")} /></label>
          {errors.password && <span className="field-error">{errors.password.message}</span>}
          <div className="form-link-row"><Link to="/forgot-password">Forgot password?</Link></div>
          <button className="button button--primary button--wide" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <div
          ref={googleBtnRef}
          style={{ display: "flex", justifyContent: "center", minHeight: "44px" }}
        >
          {!googleClientId && (
            <button
              type="button"
              className="button button--outline button--wide"
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
              onClick={() => {
                setError("root", {
                  message: "Google Client ID is not configured yet. Add VITE_GOOGLE_CLIENT_ID to .env.",
                });
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Sign in with Google
            </button>
          )}
        </div>

        <p className="auth-switch">New customer? <Link to={`/register?returnTo=${encodeURIComponent(returnTo)}`}>Create an account</Link></p>
      </div>
    </section>
  );
}
