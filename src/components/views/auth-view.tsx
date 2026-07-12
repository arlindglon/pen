"use client";

import { useState, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { Package, Phone, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { navigateTo } from "@/lib/store";

export function AuthView({ mode }: { mode: "login" | "signup" }) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");

  // `mode` is accepted for backward compatibility but ignored — this view is
  // always the phone-only login. Signup happens via the How It Works page.
  void mode;

  useEffect(() => {
    if (session) {
      navigateTo("home");
    }
  }, [session]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await signIn("phone", {
        phone,
        redirect: false,
      });

      if (result?.error || !result?.ok) {
        toast.error("এই ফোন নম্বর দিয়ে লগইন সম্ভব নয়। অ্যাকাউন্ট অনুমোদিত কিনা যাচাই করুন।");
      } else {
        toast.success("স্বাগতম!");
        navigateTo("home");
      }
    } catch {
      toast.error("কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 md:py-20 flex items-center justify-center">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Package className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl">স্বাগতম</CardTitle>
          <CardDescription>আপনার অ্যাকাউন্টে প্রবেশ করুন</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">মোবাইল নম্বর</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-9"
                  required
                  pattern="01[0-9]{9}"
                  maxLength={11}
                />
              </div>
            </div>

            <Button type="submit" className="w-full h-11" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  সাইন ইন হচ্ছে...
                </>
              ) : (
                <>
                  সাইন ইন করুন
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            অ্যাকাউন্ট নেই?{" "}
            <button
              onClick={() => navigateTo("how-it-works")}
              className="font-semibold text-primary hover:underline"
            >
              Sign up
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
