import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { authApi } from "../api/store";
import { useAuth } from "../context/AuthContext";

const schema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: z.string().min(8, "Use at least 8 characters."),
  confirmPassword: z.string(),
}).refine((value) => value.newPassword === value.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });
type FormValues = z.infer<typeof schema>;

export function ProfilePage() {
  const { user, logout } = useAuth();
  const [success, setSuccess] = useState<string>();
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setSuccess(undefined);
    try { await authApi.changePassword(currentPassword, newPassword); reset(); setSuccess("Password changed successfully."); }
    catch (error) { setError("root", { message: error instanceof Error ? error.message : "Unable to change password." }); }
  });
  return <section><div className="page-toolbar"><div><span className="eyebrow">Administrator identity</span><h2>Owner account</h2><p>Review the active account and update its password.</p></div></div><div className="profile-grid"><article className="panel profile-card"><span className="profile-avatar">{user?.name.charAt(0).toUpperCase()}</span><h2>{user?.name}</h2><p>{user?.email}</p><span className="role-badge"><ShieldCheck /> Administrator</span><dl><div><dt>Access level</dt><dd>Full store management</dd></div><div><dt>Session storage</dt><dd>This browser only</dd></div></dl><button className="button button--danger-ghost button--wide" type="button" onClick={logout}><LogOut /> Sign out</button></article><article className="panel"><div className="panel-heading"><div><span className="eyebrow">Security</span><h2>Change password</h2></div><KeyRound /></div>{success && <div className="notice notice--success" role="status">{success}</div>}<form className="form-stack" onSubmit={submit} noValidate>{errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}<label>Current password<input type="password" autoComplete="current-password" {...register("currentPassword")} />{errors.currentPassword && <span className="field-error">{errors.currentPassword.message}</span>}</label><label>New password<input type="password" autoComplete="new-password" {...register("newPassword")} />{errors.newPassword && <span className="field-error">{errors.newPassword.message}</span>}</label><label>Confirm new password<input type="password" autoComplete="new-password" {...register("confirmPassword")} />{errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}</label><button className="button button--primary" disabled={isSubmitting}>{isSubmitting ? "Updating…" : "Change password"}</button></form></article></div></section>;
}
