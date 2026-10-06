import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LocateFixed, MapPin, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { addAddress, deleteAddress, getAddresses } from "../api/store";
import { EmptyState, ErrorState, LoadingState } from "../components/Feedback";
import type { AddressInput } from "../types";

const schema = z.object({
  fullName: z.string().trim().min(2, "Enter the recipient name."),
  phone: z.string().regex(/^\d{10}$/, "Phone number must contain 10 digits."),
  line1: z.string().trim().min(3, "Enter the street address."),
  line2: z.string(),
  city: z.string().trim().min(2, "Enter the city."),
  pincode: z.string().regex(/^\d{6}$/, "Pincode must contain 6 digits."),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
type FormValues = z.infer<typeof schema>;

const defaults: FormValues = {
  fullName: "", phone: "", line1: "", line2: "", city: "", pincode: "",
  latitude: 28.6139, longitude: 77.209,
};

export function AddressesPage() {
  const queryClient = useQueryClient();
  const [locationMessage, setLocationMessage] = useState<string>();
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: getAddresses });
  const { register, handleSubmit, reset, setValue, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema), defaultValues: defaults,
  });
  const remove = useMutation({
    mutationFn: deleteAddress,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["addresses"] }),
  });

  const submit = handleSubmit(async (values) => {
    try {
      const input: AddressInput = { ...values, line2: values.line2.trim() || undefined };
      await addAddress(input);
      reset(defaults);
      await queryClient.invalidateQueries({ queryKey: ["addresses"] });
    } catch (error) {
      setError("root", { message: error instanceof Error ? error.message : "Unable to save this address." });
    }
  });

  const useLocation = () => {
    setLocationMessage(undefined);
    if (!navigator.geolocation) { setLocationMessage("Location is not supported by this browser."); return; }
    setLocationMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setValue("latitude", Number(coords.latitude.toFixed(6)), { shouldValidate: true });
        setValue("longitude", Number(coords.longitude.toFixed(6)), { shouldValidate: true });
        setLocationMessage("Current coordinates added. Please verify the written address.");
      },
      () => setLocationMessage("Location permission was unavailable. Enter the coordinates manually."),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  return (
    <section className="container page-section">
      <div className="page-heading"><div><h1>Your addresses</h1><p>Coordinates are used only to confirm the store delivery radius.</p></div></div>
      <div className="address-grid">
        <div>
          <h2 className="subheading">Saved addresses</h2>
          {addresses.isPending ? <LoadingState label="Loading addresses…" /> : addresses.isError ? <ErrorState message={addresses.error.message} retry={() => void addresses.refetch()} /> : !addresses.data.length ? <EmptyState title="No saved addresses" message="Add your first delivery address using the form." /> : (
            <div className="address-list">{addresses.data.map((address) => (
              <article className="address-card" key={address.id}><MapPin aria-hidden="true" /><div><h3>{address.fullName}</h3><p>{address.phone}</p><p>{address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />{address.city} – {address.pincode}</p><small>{address.latitude.toFixed(5)}, {address.longitude.toFixed(5)}</small></div><button className="icon-button icon-button--danger" type="button" aria-label={`Delete address for ${address.fullName}`} disabled={remove.isPending} onClick={() => { if (window.confirm("Delete this address?")) remove.mutate(address.id); }}><Trash2 /></button></article>
            ))}</div>
          )}
          {remove.error && <div className="notice notice--error" role="alert">{remove.error.message}</div>}
        </div>

        <div className="form-card">
          <div className="form-card-heading"><div><span className="eyebrow">Add another</span><h2>New delivery address</h2></div><button className="button button--secondary button--small" type="button" onClick={useLocation}><LocateFixed size={17} /> Use my location</button></div>
          {locationMessage && <p className="form-help" role="status">{locationMessage}</p>}
          <form className="form-grid" onSubmit={submit} noValidate>
            {errors.root && <div className="notice notice--error form-full" role="alert">{errors.root.message}</div>}
            <label>Recipient name<input autoComplete="name" {...register("fullName")} />{errors.fullName && <span className="field-error">{errors.fullName.message}</span>}</label>
            <label>Phone number<input autoComplete="tel" inputMode="numeric" maxLength={10} {...register("phone")} />{errors.phone && <span className="field-error">{errors.phone.message}</span>}</label>
            <label className="form-full">Address line 1<input autoComplete="address-line1" {...register("line1")} />{errors.line1 && <span className="field-error">{errors.line1.message}</span>}</label>
            <label className="form-full">Address line 2 <small>(optional)</small><input autoComplete="address-line2" {...register("line2")} /></label>
            <label>City<input autoComplete="address-level2" {...register("city")} />{errors.city && <span className="field-error">{errors.city.message}</span>}</label>
            <label>Pincode<input autoComplete="postal-code" inputMode="numeric" maxLength={6} {...register("pincode")} />{errors.pincode && <span className="field-error">{errors.pincode.message}</span>}</label>
            <label>Latitude<input step="any" type="number" {...register("latitude", { valueAsNumber: true })} />{errors.latitude && <span className="field-error">Enter a latitude between -90 and 90.</span>}</label>
            <label>Longitude<input step="any" type="number" {...register("longitude", { valueAsNumber: true })} />{errors.longitude && <span className="field-error">Enter a longitude between -180 and 180.</span>}</label>
            <button className="button button--primary button--wide form-full" disabled={isSubmitting} type="submit">{isSubmitting ? "Saving…" : "Save address"}</button>
          </form>
        </div>
      </div>
    </section>
  );
}
