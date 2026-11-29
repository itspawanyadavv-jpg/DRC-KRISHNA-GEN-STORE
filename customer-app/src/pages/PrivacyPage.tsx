import { ShieldCheck, Lock, MapPin, Camera, CreditCard, Mail, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";

export function PrivacyPage() {
  return (
    <div className="container" style={{ maxWidth: "800px", padding: "40px 20px" }}>
      <div style={{ marginBottom: "32px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", padding: "12px", background: "#EFF6FF", borderRadius: "50%", color: "#2563EB", marginBottom: "16px" }}>
          <ShieldCheck size={40} />
        </div>
        <h1 style={{ fontSize: "32px", fontWeight: "800", color: "#0F172A", marginBottom: "8px" }}>
          Privacy Policy
        </h1>
        <p style={{ color: "#64748B", fontSize: "15px" }}>
          Last Updated: November 18, 2026 · DRC Krishna Gen Store
        </p>
      </div>

      <div style={{ background: "#FFFFFF", borderRadius: "16px", padding: "32px", border: "1px solid #E2E8F0", display: "flex", flexDirection: "column", gap: "28px" }}>
        <section>
          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <Lock size={22} color="#2563EB" /> 1. Overview & Commitment
          </h2>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px" }}>
            DRC Krishna Gen Store ("we", "our", or "the App") is committed to protecting your privacy. This Privacy Policy explains how our customer storefront, store owner portal, and mobile application collect, use, and protect your personal data in compliance with applicable laws and Google Play Developer Policies.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <Mail size={22} color="#2563EB" /> 2. Personal Information We Collect
          </h2>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px", marginBottom: "12px" }}>
            When you register, sign in with Google, or place orders, we collect:
          </p>
          <ul style={{ color: "#334155", lineHeight: "1.8", fontSize: "15px", paddingLeft: "24px" }}>
            <li><strong>Identity & Account Data:</strong> Your name and email address (or Google profile identifier) to manage authentication and order history.</li>
            <li><strong>Contact Details:</strong> Your mobile phone number for order status updates, delivery coordination, and verification.</li>
            <li><strong>Delivery Addresses:</strong> Street address, landmark, and postal pincode to deliver physical grocery items to your doorstep.</li>
          </ul>
        </section>

        <section>
          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <MapPin size={22} color="#2563EB" /> 3. Location Data & Geofencing
          </h2>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px" }}>
            We only request your device location when you choose to pinpoint a delivery address. This coordinates data is strictly used to verify that your delivery location falls within our store's service radius (3.0 km) via the spherical Haversine distance formula. We do <strong>not</strong> track your background location.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <Camera size={22} color="#2563EB" /> 4. Camera & Storage Permissions
          </h2>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px" }}>
            Camera and Photo Library access is requested solely for authenticated <strong>Store Administrators</strong> to capture and upload product images to the grocery catalog. Regular customers are never prompted for camera access.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <CreditCard size={22} color="#2563EB" /> 5. Payment Security
          </h2>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px" }}>
            Online payments (UPI, Debit/Credit Cards, NetBanking) are processed securely through <strong>Razorpay</strong> (PCI-DSS compliant). We do not store, process, or view sensitive payment credentials such as card numbers or CVVs on our servers.
          </p>
        </section>

        <section>
          <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0F172A", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <Trash2 size={22} color="#DC2626" /> 6. Data Deletion & Account Rights
          </h2>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px", marginBottom: "12px" }}>
            In compliance with Google Play User Data policies, users have the right to request deletion of their account and all associated personal data (saved addresses, profile info, and order history).
          </p>
          <p style={{ color: "#334155", lineHeight: "1.7", fontSize: "15px" }}>
            To request full account deletion, email our grievance officer at{" "}
            <a href="mailto:support@drckrishna.shop" style={{ color: "#2563EB", fontWeight: "600", textDecoration: "underline" }}>
              support@drckrishna.shop
            </a>{" "}
            with the subject line <em>"Account Deletion Request"</em>. Requests are processed within 48 hours.
          </p>
        </section>

        <section style={{ borderTop: "1px solid #E2E8F0", paddingTop: "20px" }}>
          <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0F172A", marginBottom: "8px" }}>
            7. Contact Us
          </h2>
          <p style={{ color: "#64748B", fontSize: "14px", lineHeight: "1.6" }}>
            DRC Krishna General Store<br />
            Phone: <a href="tel:+917503797407" style={{ color: "#2563EB" }}>+91 75037 97407</a><br />
            Email: <a href="mailto:support@drckrishna.shop" style={{ color: "#2563EB" }}>support@drckrishna.shop</a><br />
            Website: <a href="https://www.drckrishna.shop" style={{ color: "#2563EB" }}>https://www.drckrishna.shop</a>
          </p>
        </section>
      </div>

      <div style={{ textAlign: "center", marginTop: "24px" }}>
        <Link to="/" style={{ color: "#2563EB", fontWeight: "600", textDecoration: "underline" }}>
          ← Back to Shop
        </Link>
      </div>
    </div>
  );
}
