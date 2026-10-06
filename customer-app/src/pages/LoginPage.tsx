import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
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
  const passwordWasReset = searchParams.get("reset") === "success";
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (user) navigate(returnTo, { replace: true });
  }, [navigate, returnTo, user]);

  const submit = handleSubmit(async (values) => {
    try {
      await login(values.email.trim().toLowerCase(), values.password);
      navigate(returnTo, { replace: true });
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to sign in." });
    }
  });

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
        <p className="auth-switch">New customer? <Link to={`/register?returnTo=${encodeURIComponent(returnTo)}`}>Create an account</Link></p>
      </div>
    </section>
  );
}
