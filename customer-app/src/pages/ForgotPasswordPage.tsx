import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { authApi } from "../api/store";

const schema = z.object({ email: z.email("Enter a valid email address.") });
type FormValues = z.infer<typeof schema>;

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema), defaultValues: { email: "" },
  });
  const submit = handleSubmit(async ({ email }) => {
    try { await authApi.forgotPassword(email.trim().toLowerCase()); setSent(true); }
    catch (error) { setError("root", { message: error instanceof Error ? error.message : "Unable to send the reset link." }); }
  });

  return (
    <section className="auth-section container"><div className="auth-card">
      <span className="auth-icon"><Mail /></span><span className="eyebrow">Account recovery</span>
      <h1>Reset your password</h1>
      {sent ? (
        <div className="notice notice--success" role="status">If that account exists, a password reset link has been sent.</div>
      ) : (
        <><p>Enter the email connected to your account.</p><form className="form-stack" onSubmit={submit} noValidate>
          {errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}
          <label>Email address<input autoComplete="email" type="email" {...register("email")} /></label>
          {errors.email && <span className="field-error">{errors.email.message}</span>}
          <button className="button button--primary button--wide" disabled={isSubmitting} type="submit">{isSubmitting ? "Sending…" : "Send reset link"}</button>
        </form></>
      )}
      <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
    </div></section>
  );
}
