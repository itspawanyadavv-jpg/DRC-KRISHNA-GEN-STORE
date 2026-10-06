import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { authApi } from "../api/store";
import { useAuth } from "../context/AuthContext";

const schema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "New password must contain at least 8 characters."),
  confirmPassword: z.string(),
}).refine((value) => value.newPassword === value.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." });
type FormValues = z.infer<typeof schema>;

export function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });
  const submit = handleSubmit(async ({ currentPassword, newPassword }) => {
    setSaved(false);
    try { await authApi.changePassword(currentPassword, newPassword); reset(); setSaved(true); }
    catch (error) { setError("root", { message: error instanceof Error ? error.message : "Unable to change your password." }); }
  });
  const signOut = () => { logout(); navigate("/"); };

  return (
    <section className="container page-section"><div className="page-heading"><div><h1>Profile</h1></div><button className="button button--danger-ghost" type="button" onClick={signOut}><LogOut size={18} /> Sign out</button></div>
      <div className="profile-grid"><div><article className="profile-card"><span className="profile-avatar"><UserRound /></span><div><h2>{user?.name}</h2><p>{user?.email}</p><small>Customer account</small></div></article><div className="profile-links"><Link to="/orders"><Package /><span><strong>Your orders</strong><small>Track deliveries and payments</small></span></Link><Link to="/addresses"><MapPin /><span><strong>Delivery addresses</strong><small>Manage saved destinations</small></span></Link></div></div>
        <div className="form-card"><div className="form-card-heading"><div><span className="eyebrow">Account security</span><h2><KeyRound /> Change password</h2></div></div>{saved && <div className="notice notice--success" role="status">Your password has been changed.</div>}<form className="form-stack" onSubmit={submit} noValidate>{errors.root && <div className="notice notice--error" role="alert">{errors.root.message}</div>}<label>Current password<input autoComplete="current-password" type="password" {...register("currentPassword")} />{errors.currentPassword && <span className="field-error">{errors.currentPassword.message}</span>}</label><label>New password<input autoComplete="new-password" type="password" {...register("newPassword")} />{errors.newPassword && <span className="field-error">{errors.newPassword.message}</span>}</label><label>Confirm new password<input autoComplete="new-password" type="password" {...register("confirmPassword")} />{errors.confirmPassword && <span className="field-error">{errors.confirmPassword.message}</span>}</label><button className="button button--primary" disabled={isSubmitting} type="submit">{isSubmitting ? "Saving…" : "Update password"}</button></form></div>
      </div>
    </section>
  );
}
