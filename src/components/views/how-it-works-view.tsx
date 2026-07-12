"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { signIn } from "next-auth/react";
import {
  Package, CheckCircle2, Send, Wallet, ArrowRight,
  Shield, Clock, Users, Award, BookOpen, Headphones, Star,
  PenTool, MapPin, Phone, User, Home, FileText, CreditCard,
  Truck, Banknote, ClipboardList, AlertCircle, Copy,
  Zap, Loader2, Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DISTRICTS } from "@/lib/constants";
import { navigateTo } from "@/lib/store";

const STEPS = [
  {
    step: 1,
    title: "Receive Packets",
    titleBn: "পার্সেল গ্রহণ করুন",
    description: "আমরা আপনার ঠিকানায় পার্সেল পৌঁছে দেব। প্রতিটি পার্সেলে সুস্পষ্ট নির্দেশনা থাকবে।",
    details: [
      "Doorstep delivery via courier",
      "Clear instructions in each packet",
      "No upfront cost to you",
    ],
    icon: Package,
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    step: 2,
    title: "Complete Assigned Work",
    titleBn: "নির্ধারিত কাজ সম্পন্ন করুন",
    description: "প্রতিটি পার্সেলের সাথে থাকা নির্দেশনা অনুসরণ করে কাজ সম্পন্ন করুন। সহজ এবং পরিষ্কার।",
    details: [
      "Simple, step-by-step tasks",
      "No special skills required",
      "Work at your own pace",
      "Free training videos provided",
    ],
    icon: CheckCircle2,
    color: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },
  {
    step: 3,
    title: "Send Finished Packets",
    titleBn: "সম্পন্ন পার্সেল পাঠান",
    description: "কাজ শেষ হলে পার্সেল আমাদের ওয়্যারহাউজে ফেরত পাঠান। কুরিয়ার চার্জ আমরা বহন করি।",
    details: [
      "Free return shipping",
      "Pickup available on request",
      "Quality check within 24 hours",
    ],
    icon: Send,
    color: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
  },
  {
    step: 4,
    title: "Receive Salary",
    titleBn: "বেতন গ্রহণ করুন",
    description: "কাজ যাচাই হওয়ার পর আপনার বেতন সরাসরি বিকাশ/নগদ/ব্যাংকে প্রেরণ করা হবে।",
    details: [
      "Payment within 7 days of verification",
      "bKash, Nagad, Rocket, or Bank transfer",
      "Full transparency — see others' payments in community",
    ],
    icon: Wallet,
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
];

const FEATURES = [
  { icon: Shield, title: "100% Safe & Secure", desc: "নো স্ক্যাম, নো ফ্রড। আমরা প্রমাণ দিয়ে বিশ্বাস তৈরি করি।" },
  { icon: Clock, title: "Flexible Hours", desc: "আপনার সময় অনুযায়ী কাজ করুন। কোনো নির্দিষ্ট সময় নেই।" },
  { icon: Users, title: "Active Community", desc: "৩,২০০+ কর্মীর সাথে যুক্ত হন এবং অভিজ্ঞতা শেয়ার করুন।" },
  { icon: Award, title: "Fair Payment", desc: "প্রতিটি পার্সেলের জন্য নির্ধারিত বেতন। কোনো লুকানো চার্জ নেই।" },
  { icon: BookOpen, title: "Free Training", desc: "ভিডিও টিউটোরিয়াল এবং গাইডলাইন সম্পূর্ণ ফ্রি।" },
  { icon: Headphones, title: "24/7 Support", desc: "যেকোনো সমস্যায় আমাদের সাপোর্ট টিম পাশে আছে।" },
];

// Bengali digit helpers — convert 0-9 to ০-৯ and format numbers as Bengali BDT
function toBnDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
}
function toBnBDT(n: number): string {
  return `${toBnDigits(n.toLocaleString("en-US"))}৳`;
}

export function HowItWorksView() {
  const [pub, setPub] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/public-settings")
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => setPub(d || {}))
      .catch(() => {});
  }, []);

  const registrationFee = parseInt(pub.registration_fee) || 510;
  const totalSalary = parseInt(pub.job_total_salary) || 25000;
  const advancePayment = parseInt(pub.job_advance_payment) || 12500;
  const deliveryCharge = parseInt(pub.job_delivery_charge) || 0;
  const withdrawCondition = parseInt(pub.job_withdraw_condition) || 2000;
  const registrationNumber = pub.registration_number || "01351030191";
  const paymentMethod = pub.payment_method || "বিকাশ পার্সোনাল";
  const paymentNumber = pub.payment_number || registrationNumber;

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-amber-500/5" />
        <div className="container relative mx-auto px-4 py-16 text-center">
          <Badge variant="secondary" className="mb-4">
            <Package className="h-3 w-3 mr-1" />
            How It Works
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold mb-4">
            মাত্র <span className="gradient-text">৪টি ধাপে</span> শুরু করুন
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            সহজ, স্বচ্ছ, এবং দ্রুত। নিবন্ধন থেকে প্রথম বেতন পর্যন্ত — পুরো প্রক্রিয়াটি এখানে ব্যাখ্যা করা হলো।
          </p>
        </div>
      </section>

      {/* ============ JOB DETAILS ============ */}
      <JobDetailsSection
        registrationFee={registrationFee}
        totalSalary={totalSalary}
        advancePayment={advancePayment}
        deliveryCharge={deliveryCharge}
        withdrawCondition={withdrawCondition}
        jobDetailsIntro={pub.job_details_intro}
        jobRequirements={pub.job_requirements}
        jobImportantNotes={pub.job_important_notes}
        jobDeliveryPaymentProcess={pub.job_delivery_payment_process}
      />

      {/* Timeline */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            const isLast = index === STEPS.length - 1;
            return (
              <div key={step.step} className="relative flex gap-6 pb-12">
                {/* Timeline line */}
                {!isLast && (
                  <div className="absolute left-7 top-16 bottom-0 w-0.5 bg-gradient-to-b from-primary/30 to-primary/10" />
                )}

                {/* Step icon */}
                <div className={`relative z-10 flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full ${step.color} border-2 border-background shadow-md`}>
                  <Icon className="h-6 w-6" />
                  <div className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                    {step.step}
                  </div>
                </div>

                {/* Content */}
                <Card className="flex-1 hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-2 flex-wrap gap-2">
                      <div>
                        <h3 className="text-xl font-bold">{step.title}</h3>
                        <p className="text-sm text-primary font-medium">{step.titleBn}</p>
                      </div>
                    </div>
                    <p className="text-muted-foreground mb-4">{step.description}</p>
                    <ul className="space-y-2">
                      {step.details.map((detail, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-2">
              <Star className="h-3 w-3 mr-1" />
              Why Choose Us
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold">
              কেন হাজারো মানুষ আমাদের বিশ্বাস করে
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-4">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-semibold mb-1">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.desc}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Process Summary */}
      <section className="container mx-auto px-4 py-16">
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="p-8">
            <h2 className="text-2xl font-bold mb-6 text-center">পুরো প্রক্রিয়া এক নজরে</h2>
            <div className="flex flex-col md:flex-row items-center justify-center gap-4">
              {STEPS.map((step, i) => {
                const Icon = step.icon;
                return (
                  <div key={step.step} className="flex items-center gap-4">
                    <div className="flex flex-col items-center text-center max-w-[140px]">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-2">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-medium">{step.title}</span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <ArrowRight className="h-5 w-5 text-primary/40 hidden md:block" />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* ============ APPLICATION FORM ============ */}
      <ApplicationFormSection
        registrationNumber={registrationNumber}
        registrationFee={registrationFee}
        paymentMethod={paymentMethod}
        paymentNumber={paymentNumber}
      />

      {/* CTA */}
      <section className="container mx-auto px-4 pb-28 md:pb-16">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">প্রস্তুত শুরু করতে?</h2>
          <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
            নিবন্ধন সম্পূর্ণ ফ্রি। আজই যোগ দিন এবং বাড়িতে বসে আয় শুরু করুন।
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigateTo("signup")} className="h-12 px-8">
              Register Now — Free
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigateTo("community")} className="h-12 px-8">
              See Community First
            </Button>
          </div>
        </div>
      </section>

      {/* ============ STICKY BRAIN-WASH REGISTRATION BUTTON ============ */}
      {/* Always-visible sticky pill on the How It Works page. Mobile:
          full-width bottom bar. Desktop: centered floating pill.
          Pulses + glows to feel urgent. Clicking smooth-scrolls to
          #application-form. NOTE: avoid CSS transform on this wrapper
          — transform creates a containing block that breaks fixed
          positioning of the button. */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center px-3 pb-3 md:bottom-6 md:px-0 md:pb-0">
        <button
          type="button"
          onClick={() =>
            document
              .getElementById("application-form")
              ?.scrollIntoView({ behavior: "smooth", block: "start" })
          }
          aria-label="এখনই রেজিস্টার করুন"
          className="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-500 to-emerald-600 px-6 py-4 text-base font-extrabold text-white shadow-2xl shadow-amber-500/50 ring-2 ring-amber-300/60 animate-pulse transition-all hover:from-amber-600 hover:to-emerald-700 hover:shadow-amber-500/70 hover:scale-[1.02] active:scale-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/70 md:w-auto md:rounded-full md:py-4 md:px-8"
        >
          <Zap className="h-5 w-5 flex-shrink-0" />
          <span className="whitespace-nowrap">📝 এখনই রেজিস্টার করুন</span>
          <ArrowRight className="h-4 w-4 flex-shrink-0 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </div>
  );
}

// ============================================================
// JOB DETAILS SECTION — কাজের বিস্তারিত বিবরণ
// ============================================================

const JOB_HIGHLIGHTS = [
  {
    icon: MapPin,
    title: "যেকোনো জেলা থেকে কাজ",
    desc: "বাংলাদেশের যেকোনো জেলা থেকে কাজ করতে পারবেন এবং বাসায় বসে কাজ করতে পারবেন।",
    color: "bg-emerald-500/10 text-emerald-600",
  },
  {
    icon: PenTool,
    title: "১০ হাজার পিস কলম",
    desc: "একেক টার্মে ১০ হাজার পিস করে কলম ও প্যাকেট দেওয়া হবে।",
    color: "bg-teal-500/10 text-teal-600",
  },
  {
    icon: Package,
    title: "১২ পিস প্রতি প্যাকেট",
    desc: "একেকটা প্যাকেটে ১২ পিস করে কলম ভরে প্যাকেটের মুখে থাকা গাম স্টিকার তুলে মুখ লাগিয়ে দিতে হবে।",
    color: "bg-cyan-500/10 text-cyan-600",
  },
  {
    icon: Clock,
    title: "১ মাসে কমপ্লিট",
    desc: "১ মাসে প্যাকিং কাজ কমপ্লিট করার চেষ্টা করতে হবে। আগে শেষ হলে নতুন প্রোডাক্ট নিতে পারবেন।",
    color: "bg-amber-500/10 text-amber-600",
  },
];

interface JobDetailsProps {
  registrationFee: number;
  totalSalary: number;
  advancePayment: number;
  deliveryCharge: number;
  withdrawCondition: number;
  jobDetailsIntro?: string;
  jobRequirements?: string;
  jobImportantNotes?: string;
  jobDeliveryPaymentProcess?: string;
}

function JobDetailsSection({
  registrationFee,
  totalSalary,
  advancePayment,
  deliveryCharge,
  withdrawCondition,
  jobDetailsIntro,
  jobRequirements,
  jobImportantNotes,
  jobDeliveryPaymentProcess,
}: JobDetailsProps) {
  const paymentBreakdown = [
    { label: "মোট বেতন", amount: toBnBDT(totalSalary), note: "১ মাসে কমপ্লিট করলে", highlight: true },
    { label: "অ্যাডভান্স পেমেন্ট", amount: toBnBDT(advancePayment), note: "পার্সেল পৌঁছানোর সাথে ডেলিভারি ম্যান আডভান্স দেবে" },
    { label: "কাজ শেষে", amount: toBnBDT(totalSalary - advancePayment), note: "কাজ কমপ্লিট হলে বাকি বেতন পাবেন" },
  ];

  const requirements = jobRequirements
    ? jobRequirements.split("\n").map((l) => l.trim()).filter(Boolean)
    : [
        "নিজের ছবি (পাসপোর্ট সাইজ)",
        "ভোটার আইডি কার্ড বা জন্ম নিবন্ধনের ছবি",
        "মোবাইল নাম্বার",
        `${toBnBDT(registrationFee)} রেজিস্ট্রেশন ফি`,
        "সঠিক ঠিকানা (গ্রাম, থানা, জেলা)",
      ];

  const deliveryChargeText = deliveryCharge > 0 ? toBnBDT(deliveryCharge) : "ফ্রি";
  const importantNotes = jobImportantNotes
    ? jobImportantNotes.split("\n").map((l) => l.trim()).filter(Boolean)
    : [
        "রেজিস্ট্রেশন ছাড়া কাজ প্রদান করা হয় না।",
        `ডেলিভারি চার্জ ${deliveryChargeText} (কুরিয়ার সার্ভিসের)।`,
        "আমাদের কোম্পানির নিয়ম মেনে কাজ করতে হবে।",
        "আপনি আমাদের ঠিকানায় এসে ভিজিট করতে পারেন।",
      ];

  const introText = jobDetailsIntro ||
    `কলম প্যাকিংয়ের কাজ — বাসায় বসেই করুন, মাসে ${toBnBDT(totalSalary)} পর্যন্ত আয় করুন।`;

  const deliveryProcessParagraph = jobDeliveryPaymentProcess ||
    `ডেলিভারি ম্যান যে পার্সেল দেবে — ওই কাটুনের ভিতরে খামের ভিতর ${toBnBDT(advancePayment)} পাবেন। আপনার কলম রেডি হয়ে গেলে ডেলিভারি ম্যান যখন আনতে যাবে তখন বাকি ${toBnBDT(totalSalary - advancePayment)} দেবে। আবার নতুন পণ্য দেবে।`;

  return (
    <section className="container mx-auto px-4 py-16">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <Badge className="mb-3 bg-primary/10 text-primary border-primary/20">
            <FileText className="h-3 w-3 mr-1" />
            জব ডিটেইলস
          </Badge>
          <h2 className="text-3xl md:text-4xl font-extrabold mb-3">
            কাজের বিস্তারিত <span className="gradient-text">বিবরণ</span>
          </h2>
          <p suppressHydrationWarning className="text-muted-foreground max-w-2xl mx-auto">
            {introText}
          </p>
        </div>

        {/* Job Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {JOB_HIGHLIGHTS.map((item, i) => {
            const Icon = item.icon;
            return (
              <Card key={i} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl flex-shrink-0 ${item.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold mb-1">{item.title}</h3>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Payment Breakdown */}
        <Card className="border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-transparent overflow-hidden">
          <CardContent className="p-6 md:p-8">
            <div className="flex items-center gap-2 mb-6">
              <Banknote className="h-6 w-6 text-emerald-600" />
              <h3 className="text-xl font-bold">পেমেন্ট ব্রেকডাউন</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {paymentBreakdown.map((p, i) => (
                <div
                  key={i}
                  className={[
                    "rounded-xl p-5 text-center",
                    p.highlight
                      ? "bg-emerald-600 text-white shadow-lg"
                      : "bg-card border border-border",
                  ].join(" ")}
                >
                  <p className={`text-xs mb-2 ${p.highlight ? "text-emerald-50" : "text-muted-foreground"}`}>
                    {p.label}
                  </p>
                  <p className={`text-3xl font-extrabold mb-2 ${p.highlight ? "text-white" : "text-emerald-600"}`}>
                    {p.amount}
                  </p>
                  <p className={`text-xs ${p.highlight ? "text-emerald-50/90" : "text-muted-foreground"}`}>
                    {p.note}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Requirements */}
        <Card>
          <CardContent className="p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <ClipboardList className="h-6 w-6 text-primary" />
              <h3 className="text-xl font-bold">যা যা লাগবে</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {requirements.map((r, i) => (
                <div key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{r}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Registration Process */}
        <Card className="border-primary/20">
          <CardContent className="p-6 md:p-8">
            <div className="flex items-center gap-2 mb-6">
              <CreditCard className="h-6 w-6 text-primary" />
              <h3 className="text-xl font-bold">রেজিস্ট্রেশন প্রক্রিয়া</h3>
            </div>
            <div className="space-y-4">
              {[
                { step: "১", title: "আবেদন ফর্ম পূরণ", desc: "নিচের ফর্মটি পূরণ করুন অথবা মেসেঞ্জারে সুন্দর করে ঠিকানা লিখে পাঠান।" },
                { step: "২", title: `${toBnBDT(registrationFee)} রেজিস্ট্রেশন ফি`, desc: "নির্দেশিত বিকাশ নম্বরে পার্সোনাল সেন্ড মানি করুন। টাকা পাঠিয়ে লাস্ট নম্বর বা স্ক্রিনশট দিন।" },
                { step: "৩", title: "ডেলিভারি কনফার্মেশন", desc: "রেজিস্ট্রেশন হলে ২৪-৪৮ ঘন্টার মধ্যে ডেলিভারি পাবেন। ডেলিভারি ম্যান কল দিলে কোড দিয়ে পার্সেল রিসিভ করুন।" },
                { step: "৪", title: "অ্যাডভান্স গ্রহণ ও কাজ শুরু", desc: `পার্সেলের খামের ভিতর ${toBnBDT(advancePayment)} অ্যাডভান্স পাবেন। কাজ শেষ হলে বাকি ${toBnBDT(totalSalary - advancePayment)}।` },
              ].map((s, i) => (
                <div key={i} className="flex items-start gap-4">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-sm">
                    {s.step}
                  </div>
                  <div className="pt-1">
                    <p className="font-semibold">{s.title}</p>
                    <p className="text-sm text-muted-foreground">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Important Notes */}
        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-2 text-sm">
                <p className="font-semibold text-amber-700 dark:text-amber-400">গুরুত্বপূর্ণ নোট:</p>
                <ul suppressHydrationWarning className="space-y-1 text-muted-foreground">
                  {importantNotes.map((n, i) => (
                    <li key={i}>• {n}</li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Delivery Process */}
        <Card className="border-cyan-500/20">
          <CardContent className="p-6 md:p-8">
            <div className="flex items-center gap-2 mb-4">
              <Truck className="h-6 w-6 text-cyan-600" />
              <h3 className="text-xl font-bold">ডেলিভারি ও পেমেন্ট প্রক্রিয়া</h3>
            </div>
            <div className="bg-muted/50 rounded-lg p-4 text-sm text-muted-foreground leading-relaxed space-y-2">
              <p suppressHydrationWarning>{deliveryProcessParagraph}</p>
              <div className="flex items-start gap-2 rounded-md bg-amber-500/10 border border-amber-500/20 p-3 mt-3">
                <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-foreground">
                  <strong>গুরুত্বপূর্ণ:</strong> ডেলিভারি ম্যান কল দিলে{" "}
                  <span suppressHydrationWarning className="font-bold text-amber-600">{toBnBDT(withdrawCondition)} উইথড্র কন্ডিশনে</span>{" "}
                  আমাদের অফিসে পেমেন্ট করবেন। পেমেন্ট করে লাস্ট নম্বর অথবা স্ক্রিনশট দিবেন।
                </p>
              </div>
              <p className="text-xs italic mt-2">আপনার নম্বরে একটা কোড যাবে — কোডটি ডেলিভারি ম্যানকে দিয়ে দিবেন। ডেলিভারি ম্যান কোড দেখে আপনার পার্সেল চিনে বের করে আপনার বাসায় চলে যাবে।</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

// ============================================================
// APPLICATION FORM SECTION — আবেদন ফর্ম
// ============================================================

interface ApplicationFormProps {
  registrationNumber: string;
  registrationFee: number;
  paymentMethod: string;
  paymentNumber: string;
}

function ApplicationFormSection({
  registrationNumber,
  registrationFee,
  paymentMethod,
  paymentNumber,
}: ApplicationFormProps) {
  const [form, setForm] = useState({
    name: "",
    village: "",
    thana: "",
    district: "",
    phone: "",
    photoUrl: "",
    voterIdUrl: "",
    transactionId: "",
    paymentScreenshotUrl: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Read an image File as a base64 data URL and stash it in form state.
  // The phone-signup API stores this directly in User.image (photo) and
  // User.bio (voter ID) — no separate upload endpoint is needed.
  const handleFile =
    (key: "photoUrl" | "voterIdUrl" | "paymentScreenshotUrl") =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast.error("শুধুমাত্র ছবি ফাইল আপলোড করুন");
        e.target.value = "";
        return;
      }
      // 3 MB cap — base64 inflates by ~33%, and we POST it inline.
      if (file.size > 3 * 1024 * 1024) {
        toast.error("ছবির সাইজ ৩MB এর কম রাখুন");
        e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        setForm((prev) => ({ ...prev, [key]: dataUrl }));
      };
      reader.onerror = () => toast.error("ছবি পড়তে সমস্যা হয়েছে");
      reader.readAsDataURL(file);
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields: name, phone, district, photoUrl, voterIdUrl
    // (village + thana are optional but recommended).
    if (!form.name.trim()) {
      toast.error("নাম লিখুন");
      return;
    }
    if (!form.phone.trim()) {
      toast.error("ফোন নম্বর দিন");
      return;
    }
    if (!/^\+?880?1\d{9}$|^01\d{9}$/.test(form.phone.replace(/[\s-]/g, ""))) {
      toast.error("সঠিক ফোন নম্বর দিন (যেমন 01XXXXXXXXX)");
      return;
    }
    if (!form.district) {
      toast.error("জেলা নির্বাচন করুন");
      return;
    }
    if (!form.photoUrl) {
      toast.error("আপনার ছবি আপলোড করুন");
      return;
    }
    if (!form.voterIdUrl) {
      toast.error("ভোটার আইডি / জন্ম নিবন্ধনের ছবি আপলোড করুন");
      return;
    }
    if (!form.transactionId.trim()) {
      toast.error("ট্রানজেকশন আইডি দিন");
      return;
    }

    setLoading(true);
    try {
      // 1. Create the phone-based account (no password).
      const res = await fetch("/api/auth/phone-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          village: form.village,
          thana: form.thana,
          district: form.district,
          photoUrl: form.photoUrl,
          voterIdUrl: form.voterIdUrl,
          transactionId: form.transactionId,
          paymentScreenshotUrl: form.paymentScreenshotUrl,
        }),
      });

      // Phone already registered → send user to login.
      if (res.status === 409) {
        toast.error("এই নম্বরে অ্যাকাউন্ট আছে। লগইন করুন।");
        navigateTo("login");
        return;
      }
      // Validation error from server.
      if (res.status === 400) {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.error || "তথ্য সঠিক নয়। আবার চেষ্টা করুন।");
        return;
      }
      if (!res.ok) {
        toast.error("অ্যাকাউন্ট তৈরিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
        return;
      }

      // 2. Auto-login via the NextAuth "phone" provider.
      const normalizedPhone = form.phone.replace(/[\s-]/g, "");
      const loginResult = await signIn("phone", {
        phone: normalizedPhone,
        redirect: false,
      });

      // 3. Reveal the success card (with bKash payment instructions)
      //    regardless of whether auto-login succeeded — the account
      //    exists, and the user must still pay the registration fee.
      setSubmitted(true);

      if (loginResult?.error) {
        // Account created but auto-login failed — user can log in later
        // from the auth page using their phone number.
        toast.success("অ্যাকাউন্ট তৈরি! পেমেন্ট সম্পন্ন করুন।");
      } else {
        toast.success("অ্যাকাউন্ট তৈরি! স্বাগতম।");
      }
    } catch {
      toast.error("নেটওয়ার্ক সমস্যা। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  const copyNumber = (value: string, label = "নম্বর") => {
    navigator.clipboard.writeText(value);
    toast.success(`${label} কপি হয়েছে`);
  };

  return (
    <section id="application-form" className="bg-muted/30 py-16 scroll-mt-4">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <Badge className="mb-3 bg-primary/10 text-primary border-primary/20">
              <ClipboardList className="h-3 w-3 mr-1" />
              আবেদন ফর্ম
            </Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-3">
              এখনই <span className="gradient-text">আবেদন করুন</span>
            </h2>
            <p suppressHydrationWarning className="text-muted-foreground">
              নিচের ফর্মটি পূরণ করুন এবং {toBnBDT(registrationFee)} রেজিস্ট্রেশন ফি প্রদান করে কাজ শুরু করুন।
            </p>
          </div>

          {!submitted ? (
            <Card>
              <CardContent className="p-6 md:p-8">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="name" className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" /> আপনার নাম *
                      </Label>
                      <Input
                        id="name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="আপনার পূর্ণ নাম"
                        required
                        disabled={loading}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> ফোন নম্বর *
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        inputMode="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="01XXXXXXXXX"
                        maxLength={14}
                        required
                        disabled={loading}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="village" className="flex items-center gap-1.5">
                        <Home className="h-3.5 w-3.5" /> গ্রামের নাম
                        <span className="text-xs text-muted-foreground">(ঐচ্ছিক)</span>
                      </Label>
                      <Input
                        id="village"
                        value={form.village}
                        onChange={(e) => setForm({ ...form, village: e.target.value })}
                        placeholder="গ্রামের নাম"
                        disabled={loading}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="thana" className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" /> থানার নাম
                        <span className="text-xs text-muted-foreground">(ঐচ্ছিক)</span>
                      </Label>
                      <Input
                        id="thana"
                        value={form.thana}
                        onChange={(e) => setForm({ ...form, thana: e.target.value })}
                        placeholder="থানার নাম"
                        disabled={loading}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="district" className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" /> জেলার নাম *
                    </Label>
                    <select
                      id="district"
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      required
                      disabled={loading}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="">জেলা নির্বাচন করুন</option>
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  {/* ============ PHOTO UPLOADS ============ */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {/* Passport photo */}
                    <div className="space-y-1.5">
                      <Label htmlFor="photo" className="flex items-center gap-1.5">
                        <Upload className="h-3.5 w-3.5" /> আপনার ছবি (পাসপোর্ট সাইজ) *
                      </Label>
                      <div className="flex items-center gap-3">
                        <Input
                          id="photo"
                          type="file"
                          accept="image/*"
                          onChange={handleFile("photoUrl")}
                          disabled={loading}
                          className="cursor-pointer p-1.5 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:text-primary"
                        />
                        {form.photoUrl && (
                           
                          <img
                            src={form.photoUrl}
                            alt="ছবি প্রিভিউ"
                            className="h-16 w-16 flex-shrink-0 rounded-md border border-emerald-500/30 object-cover"
                          />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">JPG/PNG, ৩MB এর কম।</p>
                    </div>

                    {/* Voter ID / birth registration photo */}
                    <div className="space-y-1.5">
                      <Label htmlFor="voterId" className="flex items-center gap-1.5">
                        <Upload className="h-3.5 w-3.5" /> ভোটার আইডি কার্ড বা জন্ম নিবন্ধনের ছবি *
                      </Label>
                      <div className="flex items-center gap-3">
                        <Input
                          id="voterId"
                          type="file"
                          accept="image/*"
                          onChange={handleFile("voterIdUrl")}
                          disabled={loading}
                          className="cursor-pointer p-1.5 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:text-primary"
                        />
                        {form.voterIdUrl && (
                           
                          <img
                            src={form.voterIdUrl}
                            alt="ভোটার আইডি প্রিভিউ"
                            className="h-16 w-16 flex-shrink-0 rounded-md border border-amber-500/30 object-cover"
                          />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">স্পষ্ট ছবি দিন, লেখা পড়ার মতো।</p>
                    </div>
                  </div>

                  {/* ============ PAYMENT SECTION ============ */}
                  <div className="rounded-xl border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-emerald-500/5 to-transparent p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex-shrink-0">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-amber-700 dark:text-amber-400">
                        💳 রেজিস্ট্রেশন ফি পরিশোধ করুন
                      </h3>
                    </div>

                    {/* Method / Number / Amount grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-lg bg-background/70 border border-amber-500/20 p-3">
                        <p className="text-xs text-muted-foreground mb-1">পেমেন্ট মেথড</p>
                        <p suppressHydrationWarning className="font-semibold text-sm leading-snug">
                          {paymentMethod}
                        </p>
                      </div>
                      <div className="rounded-lg bg-background/70 border-2 border-emerald-500/30 p-3">
                        <p className="text-xs text-muted-foreground mb-1">পেমেন্ট নম্বর</p>
                        <div className="flex items-center justify-between gap-2">
                          <p
                            suppressHydrationWarning
                            className="text-lg sm:text-xl font-extrabold tracking-wider text-emerald-700 dark:text-emerald-400"
                          >
                            {paymentNumber}
                          </p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => copyNumber(paymentNumber, "পেমেন্ট নম্বর")}
                            className="h-7 px-2 flex-shrink-0"
                            aria-label="পেমেন্ট নম্বর কপি করুন"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="rounded-lg bg-background/70 border border-amber-500/20 p-3">
                        <p className="text-xs text-muted-foreground mb-1">পরিমাণ</p>
                        <p
                          suppressHydrationWarning
                          className="text-lg sm:text-xl font-extrabold text-amber-600 dark:text-amber-400"
                        >
                          {toBnBDT(registrationFee)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 rounded-md bg-amber-500/10 border border-amber-500/20 p-3">
                      <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs sm:text-sm text-foreground leading-relaxed">
                        উপরের নম্বরে পার্সোনাল সেন্ড মানি করুন। টাকা পাঠিয়ে ট্রানজেকশন আইডি (TrxID) নিচে লিখুন।
                      </p>
                    </div>
                  </div>

                  {/* Transaction ID (required) */}
                  <div className="space-y-1.5">
                    <Label htmlFor="transactionId" className="flex items-center gap-1.5">
                      <CreditCard className="h-3.5 w-3.5" /> ট্রানজেকশন আইডি (TrxID) *
                    </Label>
                    <Input
                      id="transactionId"
                      value={form.transactionId}
                      onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                      placeholder="যেমন 9XK4ABCD12"
                      required
                      disabled={loading}
                      className="font-mono uppercase"
                      autoComplete="off"
                    />
                    <p className="text-xs text-muted-foreground">
                      বিকাশ স্টেটমেন্ট বা কনফার্মেশন এসএমএস থেকে TrxID কপি করুন।
                    </p>
                  </div>

                  {/* Payment screenshot (optional) */}
                  <div className="space-y-1.5">
                    <Label htmlFor="paymentScreenshot" className="flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5" /> পেমেন্ট স্ক্রিনশট
                      <span className="text-xs text-muted-foreground">(ঐচ্ছিক)</span>
                    </Label>
                    <div className="flex items-center gap-3">
                      <Input
                        id="paymentScreenshot"
                        type="file"
                        accept="image/*"
                        onChange={handleFile("paymentScreenshotUrl")}
                        disabled={loading}
                        className="cursor-pointer p-1.5 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-amber-500/10 file:px-3 file:py-1 file:text-amber-700 dark:file:text-amber-400"
                      />
                      {form.paymentScreenshotUrl && (
                        <img
                          src={form.paymentScreenshotUrl}
                          alt="পেমেন্ট স্ক্রিনশট প্রিভিউ"
                          className="h-16 w-16 flex-shrink-0 rounded-md border border-amber-500/30 object-cover"
                        />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">JPG/PNG, ৩MB এর কম।</p>
                  </div>

                  <Button type="submit" size="lg" className="w-full h-12" disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        অ্যাকাউন্ট তৈরি হচ্ছে...
                      </>
                    ) : (
                      <>
                        আবেদন জমা দিন
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    জমা দিলে আপনার ফোন নম্বর দিয়ে একটি অ্যাকাউন্ট তৈরি হবে এবং স্বয়ংক্রিয়ভাবে লগইন হবে।
                  </p>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-emerald-500/30">
              <CardContent className="p-6 md:p-8">
                <div className="text-center mb-6">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">আপনার অ্যাকাউন্ট তৈরি হয়ে গেছে!</h3>
                  <p suppressHydrationWarning className="text-muted-foreground">
                    আপনার {toBnBDT(registrationFee)} রেজিস্ট্রেশন ফি রেকর্ড গ্রহণ করা হয়েছে।
                  </p>
                  <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-500/10 border border-amber-500/30 px-4 py-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    পেমেন্ট যাচাই হচ্ছে...
                  </div>
                </div>

                {/* Payment record — number + amount + TrxID */}
                <div className="rounded-xl border-2 border-emerald-500/30 bg-emerald-500/5 p-5 mb-6">
                  <div className="flex items-center justify-between mb-3 gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground mb-1">পেমেন্ট নম্বর ({paymentMethod})</p>
                      <p
                        suppressHydrationWarning
                        className="text-xl sm:text-2xl font-bold tracking-wider truncate"
                      >
                        {paymentNumber}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyNumber(paymentNumber, "পেমেন্ট নম্বর")}
                      className="flex-shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1" /> কপি
                    </Button>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-emerald-500/20">
                    <span className="text-sm text-muted-foreground">রেজিস্ট্রেশন ফি</span>
                    <span
                      suppressHydrationWarning
                      className="text-xl font-bold text-emerald-600"
                    >
                      {toBnBDT(registrationFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-emerald-500/20">
                    <span className="text-sm text-muted-foreground">ট্রানজেকশন আইডি</span>
                    <span
                      suppressHydrationWarning
                      className="font-mono font-bold text-amber-600 dark:text-amber-400"
                    >
                      {form.transactionId}
                    </span>
                  </div>
                </div>

                {/* Summary */}
                <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm mb-6">
                  <p className="font-semibold mb-2">আপনার তথ্য:</p>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                    <span>নাম:</span><span className="font-medium text-foreground">{form.name}</span>
                    <span>ফোন:</span><span className="font-medium text-foreground">{form.phone}</span>
                    <span>গ্রাম:</span><span className="font-medium text-foreground">{form.village || "—"}</span>
                    <span>থানা:</span><span className="font-medium text-foreground">{form.thana || "—"}</span>
                    <span>জেলা:</span><span className="font-medium text-foreground">{form.district}</span>
                    <span>TrxID:</span>
                    <span suppressHydrationWarning className="font-mono font-medium text-foreground break-all">{form.transactionId}</span>
                    {form.paymentScreenshotUrl && (
                      <>
                        <span>স্ক্রিনশট:</span>
                        <span className="font-medium text-emerald-600">✓ দেওয়া হয়েছে</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2 mb-6">
                  <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">
                    আপনার ট্রানজেকশন আইডি যাচাই হলে রেজিস্ট্রেশন কনফার্ম হবে এবং ২৪-৪৮ ঘন্টার মধ্যে ডেলিভারি পাবেন। প্রয়োজনে আমাদের WhatsApp/Messenger-এ স্ক্রিনশট পাঠাতে পারেন।
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button className="flex-1 h-11" onClick={() => navigateTo("community")}>
                    <Users className="h-4 w-4 mr-2" /> কমিউনিটিতে যান
                  </Button>
                  <Button variant="outline" className="flex-1 h-11" onClick={() => navigateTo("home")}>
                    <ArrowRight className="h-4 w-4 mr-2" /> হোম পেজে যান
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
