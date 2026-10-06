import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { authApi } from "../api/store";

const schema = z.object({ password: z.string().min(8, "Use at least 8 characters."), confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });
type FormValues = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const navigate = useNavigate();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const submit = handleSubmit(async ({ password }) => {
    if (!token) return;
    try { await authApi.resetPassword(token, password); navigate("/login?reset=success", { replace: true }); }
    catch (error) { setError("root", { message: error instanceof Error ? error.message : "Unable to reset password." }); }
  });
  return <main className="simple-auth"><section className="auth-card"><span className="auth-icon"><KeyRound /></span><span className="eyebrow">Choose a secure password</span><h1>Set a new password</h1>{!token && <div className="notice notice--error" role="alert">This link has no reset token. Request another link.</div>}<form className="form-stack" onSubmit={submit} noValidate>{errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}<label>New password<input type="password" autoComplete="new-password" {...register("password")} />{errors.password && <span className="field-error">{errors.password.message}</span>}</label><label>Confirm password<input type="password" autoComplete="new-password" {...register("confirmPassword")} />{errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}</label><button className="button button--primary button--wide" disabled={isSubmitting || !token}>{isSubmitting ? "Saving…" : "Save new password"}</button></form><p className="auth-switch"><Link to="/forgot-password">Request another link</Link></p></section></main>;
}
