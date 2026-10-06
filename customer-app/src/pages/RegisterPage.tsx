import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { safeReturnTo } from "../lib/navigation";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name."),
  email: z.email("Enter a valid email address."),
  phone: z.string().regex(/^\d{10}$/, "Phone number must contain 10 digits."),
  password: z.string().min(8, "Password must contain at least 8 characters."),
  confirmPassword: z.string(),
}).refine((value) => value.password === value.confirmPassword, {
  path: ["confirmPassword"],
  message: "Passwords do not match.",
});
type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const { user, register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
  });

  useEffect(() => {
    if (user) navigate(returnTo, { replace: true });
  }, [navigate, returnTo, user]);

  const submit = handleSubmit(async (values) => {
    try {
      await createAccount(values.name, values.email.trim().toLowerCase(), values.phone, values.password);
      navigate(returnTo, { replace: true });
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to create your account." });
    }
  });

  return (
    <section className="auth-section container">
      <div className="auth-card auth-card--wide">
        <span className="auth-icon"><UserPlus /></span>
        <span className="eyebrow">Join the neighbourhood store</span>
        <h1>Create your account</h1>
        <p>Save addresses, place orders and track every delivery.</p>
        <form className="form-grid" onSubmit={submit} noValidate>
          {errors.root && <div className="notice notice--error form-full" role="alert">{errors.root.message}</div>}
          <label>Full name<input autoComplete="name" {...register("name")} />{errors.name && <span className="field-error">{errors.name.message}</span>}</label>
          <label>Email address<input autoComplete="email" type="email" {...register("email")} />{errors.email && <span className="field-error">{errors.email.message}</span>}</label>
          <label>Phone number<input autoComplete="tel" inputMode="numeric" maxLength={10} {...register("phone")} />{errors.phone && <span className="field-error">{errors.phone.message}</span>}</label>
          <span />
          <label>Password<input autoComplete="new-password" type="password" {...register("password")} />{errors.password && <span className="field-error">{errors.password.message}</span>}</label>
          <label>Confirm password<input autoComplete="new-password" type="password" {...register("confirmPassword")} />{errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}</label>
          <button className="button button--primary button--wide form-full" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="auth-switch">Already registered? <Link to={`/login?returnTo=${encodeURIComponent(returnTo)}`}>Sign in</Link></p>
      </div>
    </section>
  );
}
