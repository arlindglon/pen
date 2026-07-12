"use client";

import { useEffect, useState } from "react";
import {
  Mail, Phone, MapPin, MessageCircle, Send,
  Clock, Building2, CheckCircle2, Loader2, ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { navigateTo } from "@/lib/store";

interface ContactMethod {
  id: string;
  type: string;
  label: string;
  value: string;
  href: string;
  icon: string;
  isActive: boolean;
  order: number;
}

// Icon + color mapping for each contact method type
const METHOD_STYLES: Record<
  string,
  { icon: React.ElementType; bg: string; ring: string; text: string; glow: string; cta: string }
> = {
  WHATSAPP: {
    icon: MessageCircle,
    bg: "bg-gradient-to-br from-green-500 to-green-600",
    ring: "ring-green-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(34,197,94,0.45)]",
    cta: "Chat with us",
  },
  MESSENGER: {
    icon: MessageCircle,
    bg: "bg-gradient-to-br from-cyan-500 to-blue-600",
    ring: "ring-cyan-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(6,182,212,0.45)]",
    cta: "Message us",
  },
  TELEGRAM: {
    icon: Send,
    bg: "bg-gradient-to-br from-sky-400 to-sky-600",
    ring: "ring-sky-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(56,189,248,0.45)]",
    cta: "Open Telegram",
  },
  IMO: {
    icon: Phone,
    bg: "bg-gradient-to-br from-teal-400 to-cyan-600",
    ring: "ring-teal-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(45,212,191,0.45)]",
    cta: "Call on IMO",
  },
  FACEBOOK: {
    icon: MessageCircle,
    bg: "bg-gradient-to-br from-blue-500 to-indigo-600",
    ring: "ring-blue-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(59,130,246,0.45)]",
    cta: "Visit Page",
  },
  EMAIL: {
    icon: Mail,
    bg: "bg-gradient-to-br from-emerald-500 to-teal-600",
    ring: "ring-emerald-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(16,185,129,0.45)]",
    cta: "Send Email",
  },
  PHONE: {
    icon: Phone,
    bg: "bg-gradient-to-br from-amber-500 to-orange-600",
    ring: "ring-amber-400/40",
    text: "text-white",
    glow: "shadow-[0_0_30px_rgba(245,158,11,0.45)]",
    cta: "Call Now",
  },
};

function getStyle(type: string) {
  return (
    METHOD_STYLES[type] || {
      icon: MessageCircle,
      bg: "bg-gradient-to-br from-primary to-primary/80",
      ring: "ring-primary/40",
      text: "text-white",
      glow: "shadow-[0_0_30px_rgba(16,185,129,0.35)]",
      cta: "Contact us",
    }
  );
}

export function ContactView() {
  const [methods, setMethods] = useState<ContactMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/contact-methods");
        if (res.ok) {
          const data = await res.json();
          setMethods(data.methods || []);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-amber-500/10" />
        <div className="absolute top-10 right-10 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="container relative mx-auto px-4 py-12 md:py-16 text-center">
          <Badge variant="secondary" className="mb-3">
            <Mail className="h-3 w-3 mr-1" />
            Contact Us
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">
            আমাদের সাথে <span className="gradient-text">যোগাযোগ করুন</span>
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            যেকোনো প্রশ্ন, জিজ্ঞাসা বা সাহায্যের জন্য আমরা সবসময় পাশে আছি।
            নিচের যেকোনো মাধ্যমে যোগাযোগ করুন।
          </p>
        </div>
      </section>

      {/* Contact Method Cards */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : methods.length === 0 ? (
          <div className="text-center py-20">
            <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              এই মুহূর্তে কোনো যোগাযোগের মাধ্যম উপলব্ধ নেই।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 max-w-4xl mx-auto">
            {methods.map((method) => {
              const style = getStyle(method.type);
              const Icon = style.icon;
              return (
                <a
                  key={method.id}
                  href={method.href}
                  target={method.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="block group"
                >
                  <Card
                    className={[
                      "relative overflow-hidden h-full transition-all duration-300",
                      "hover:-translate-y-1 hover:shadow-2xl",
                      "ring-2 border-0",
                      style.ring,
                    ].join(" ")}
                  >
                    {/* Gradient header band */}
                    <div className={`relative ${style.bg} p-6`}>
                      <div className="absolute top-0 right-0 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
                      <div className="relative flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                          <Icon className="h-7 w-7 text-white" />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white">
                            {method.label}
                          </h3>
                          <p className="text-sm text-white/80">{style.cta}</p>
                        </div>
                        <ArrowRight className="ml-auto h-5 w-5 text-white/70 transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                    <CardContent className="p-5">
                      <p className="text-xs text-muted-foreground mb-1">
                        {method.type === "PHONE" || method.type === "WHATSAPP" || method.type === "IMO"
                          ? "নম্বর"
                          : "আইডি / লিংক"}
                      </p>
                      <p className="font-semibold text-sm break-all">
                        {method.value || method.href}
                      </p>
                    </CardContent>
                  </Card>
                </a>
              );
            })}
          </div>
        )}
      </section>

      {/* Info Section */}
      <section className="container mx-auto px-4 pb-16">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="font-semibold mb-1">Office Address</h3>
              <p className="text-sm text-muted-foreground">
                Level 5, BDBL Bhaban, 12 Kawran Bazar, Dhaka-1215, Bangladesh
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="font-semibold mb-1">Office Hours</h3>
              <p className="text-sm text-muted-foreground">
                Saturday - Thursday: 9:00 AM - 6:00 PM
                <br />
                Friday: Closed
              </p>
            </CardContent>
          </Card>
          <Card className="border-emerald-500/20 bg-emerald-500/5">
            <CardContent className="p-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="font-semibold mb-1">Quick Response</h3>
              <p className="text-sm text-muted-foreground">
                আমরা প্রতিটি বার্তার গুরুত্ব দিয়ে থাকি। দ্রুত উত্তর পাবেন।
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="text-center mt-10">
          <Button
            size="lg"
            onClick={() => navigateTo("signup")}
            className="gap-2"
          >
            এখনই রেজিস্টার করুন
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>
    </div>
  );
}
