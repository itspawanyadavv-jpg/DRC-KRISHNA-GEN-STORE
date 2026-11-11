import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole, Store } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { safeReturnTo } from "../lib/navigation";

const schema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});
type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const resetSucceeded = searchParams.get("reset") === "success";
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => { if (user) navigate(returnTo, { replace: true }); }, [navigate, returnTo, user]);

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      await login(email.trim().toLowerCase(), password);
      navigate(returnTo, { replace: true });
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to sign in." });
    }
  });

  return (
    <main className="auth-page">
      <section className="auth-intro"><div className="auth-intro-inner"><span className="auth-brand-mark"><Store /></span><span className="eyebrow">DRC Krishna Gen Store</span><h1>Run your store with clarity.</h1><p>Inventory, orders, payments and daily performance in one focused workspace.</p><ul><li>Live stock controls</li><li>Order fulfilment workflow</li><li>Payment and refund visibility</li></ul></div></section>
      <section className="auth-form-panel"><div className="auth-card"><span className="auth-icon"><LockKeyhole /></span><span className="eyebrow">Secure owner access</span><h2>Welcome back</h2><p>Sign in with the administrator account configured on the backend.</p>
        {resetSucceeded && <div className="notice notice--success" role="status">Password reset complete. Use your new password to sign in.</div>}
        <form className="form-stack" onSubmit={submit} noValidate>
          {errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}
          <label>Email address<input type="email" autoComplete="email" placeholder="itspawanyadavv@gmail.com" {...register("email")} />{errors.email && <span className="field-error">{errors.email.message}</span>}</label>
          <label>Password<input type="password" autoComplete="current-password" placeholder="Enter your password" {...register("password")} />{errors.password && <span className="field-error">{errors.password.message}</span>}</label>
          <div className="form-link-row"><Link to="/forgot-password">Forgot password?</Link></div>
          <button className="button button--primary button--wide" type="submit" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in to owner portal"}</button>
        </form>
      </div></section>
    </main>
  );
}
