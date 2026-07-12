"use client";

import { useEffect, useState } from "react";
import { Package, Mail, Phone, MapPin, Facebook, MessageCircle } from "lucide-react";
import { APP_NAME, APP_TAGLINE, CONTACT_INFO } from "@/lib/constants";
import { navigateTo, type ViewId } from "@/lib/store";

/**
 * Footer
 *
 * Brand, quick links, and contact info. Brand name / contact details /
 * tagline / description / copyright / trusted-by line are all driven by
 * the public `GET /api/public-settings` endpoint and fall back to the
 * constants in `@/lib/constants` when unset.
 *
 * If `site_logo_url` is set (and looks like a valid absolute or root-
 * relative URL) it replaces the Package icon next to the brand name.
 *
 * Emerald/teal/amber only — never blue/indigo.
 */

interface PublicSettings {
  site_title?: string;
  site_logo_url?: string;
  top_marquee_text?: string;
  company_name?: string;
  established_year?: string;
  footer_tagline?: string;
  footer_description?: string;
  footer_copyright?: string;
  footer_trusted_by?: string;
  contact_email?: string;
  contact_phone?: string;
  contact_office_address?: string;
  contact_office_hours?: string;
  contact_quick_response?: string;
}

/** Accept http(s) absolute URLs and root-relative paths ("/..."). */
function isValidLogoUrl(url: string | undefined | null): url is string {
  if (!url || typeof url !== "string") return false;
  const v = url.trim();
  if (!v) return false;
  return v.startsWith("http://") || v.startsWith("https://") || v.startsWith("/");
}

export function Footer() {
  const [pub, setPub] = useState<PublicSettings>({});

  useEffect(() => {
    let active = true;
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/public-settings", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as PublicSettings;
        if (active) setPub(data);
      } catch {
        /* ignore — keep defaults */
      }
    };
    fetchSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleNav = (view: ViewId) => navigateTo(view);

  const brandName = pub.site_title || pub.company_name || APP_NAME;
  const email = pub.contact_email || CONTACT_INFO.email;
  const phone = pub.contact_phone || CONTACT_INFO.phone;
  const address = pub.contact_office_address || CONTACT_INFO.address;
  const tagline = pub.footer_tagline || APP_TAGLINE;
  const description =
    pub.footer_description ||
    `${APP_TAGLINE}. Bangladesh's most trusted parcel-based home work platform. Real work, real salary, real community.`;
  const year = new Date().getFullYear();
  const copyright =
    pub.footer_copyright || `© ${year} ${brandName}. All rights reserved.`;
  const trustedBy =
    pub.footer_trusted_by || "Trusted by 3,200+ workers across Bangladesh";

  const logoUrl = isValidLogoUrl(pub.site_logo_url) ? pub.site_logo_url : null;

  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 font-bold text-lg mb-3">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="h-9 w-9 rounded-xl object-cover"
                  style={{ maxWidth: "36px", maxHeight: "36px" }}
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Package className="h-5 w-5" />
                </div>
              )}
              <span suppressHydrationWarning>{brandName}</span>
            </div>
            <p
              className="text-sm text-muted-foreground mb-4 max-w-md"
              suppressHydrationWarning
            >
              {description}
            </p>
            <div className="flex gap-2">
              <a
                href={CONTACT_INFO.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="h-4 w-4" />
              </a>
              <a
                href={CONTACT_INFO.messenger}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground transition-colors"
                aria-label="Messenger"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={CONTACT_INFO.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground transition-colors"
                aria-label="WhatsApp"
              >
                <Phone className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold mb-3 text-sm">Quick Links</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><button onClick={() => handleNav("home")} className="hover:text-primary transition-colors">Home</button></li>
              <li><button onClick={() => handleNav("how-it-works")} className="hover:text-primary transition-colors">How It Works</button></li>
              <li><button onClick={() => handleNav("community")} className="hover:text-primary transition-colors">Community</button></li>
              <li><button onClick={() => handleNav("videos")} className="hover:text-primary transition-colors">Video Gallery</button></li>
              <li><button onClick={() => handleNav("about")} className="hover:text-primary transition-colors">About Us</button></li>
              <li><button onClick={() => handleNav("contact")} className="hover:text-primary transition-colors">Contact</button></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold mb-3 text-sm">Contact Info</h3>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <Mail className="h-4 w-4 mt-0.5 flex-shrink-0 text-primary" />
                <a
                  href={`mailto:${email}`}
                  className="hover:text-primary transition-colors break-all"
                  suppressHydrationWarning
                >
                  {email}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Phone className="h-4 w-4 mt-0.5 flex-shrink-0 text-primary" />
                <span suppressHydrationWarning>{phone}</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0 text-primary" />
                <span suppressHydrationWarning>{address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
          <p suppressHydrationWarning>{copyright}</p>
          <p className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 trust-pulse" />
            <span suppressHydrationWarning>{trustedBy}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
