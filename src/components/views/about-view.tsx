"use client";

import { useEffect, useState } from "react";
import {
  Package, Target, Eye, Heart, Users, Award, Shield,
  TrendingUp, Building2, CheckCircle2, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { navigateTo } from "@/lib/store";
import { generateAvatar } from "@/lib/format";

const TIMELINE = [
  { year: "2022", title: "The Beginning", desc: "ছোট একটি টিম নিয়ে যাত্রা শুরু। প্রথম মাসে ৫০ জন কর্মী যোগ দেন।" },
  { year: "2023", title: "Growth Phase", desc: "১০টি জেলায় সম্প্রসারণ। ৫০০+ কর্মী এবং ৳১০ লক্ষ+ পরিশোধিত।" },
  { year: "2024", title: "Community Focus", desc: "অনলাইন কমিউনিটি চালু। ৩,০০০+ সক্রিয় কর্মী।" },
  { year: "2025", title: "Looking Forward", desc: "৬৪ জেলায় সম্প্রসারণের লক্ষ্যে কাজ চলছে।" },
];

const VALUES = [
  { icon: Shield, title: "Trust & Transparency", desc: "প্রতিটি কাজ এবং পেমেন্ট প্রকাশ্যে। কোনো লুকানো কিছু নেই।" },
  { icon: Heart, title: "Community First", desc: "আমাদের কর্মীরাই আমাদের পরিবার। তাদের সাফল্যই আমাদের সাফল্য।" },
  { icon: Award, title: "Fair Compensation", desc: "প্রতিটি কাজের জন্য ন্যায্য বেতন। সময়মতো পরিশোধ।" },
  { icon: TrendingUp, title: "Continuous Growth", desc: "নিত্যনতুন সুযোগ এবং উন্নতির পথ।" },
];

// Fallback team (used if API returns empty)
const FALLBACK_TEAM = [
  { id: "fb-1", name: "Md. Rafiqul Islam", role: "Founder & CEO", bio: "১৫ বছরের অভিজ্ঞতা সম্পন্ন উদ্যোক্তা।", image: null, isActive: true, order: 1 },
  { id: "fb-2", name: "Shahana Begum", role: "Operations Director", bio: "কমিউনিটি ম্যানেজমেন্ট বিশেষজ্ঞ।", image: null, isActive: true, order: 2 },
  { id: "fb-3", name: "Arif Hossain", role: "Tech Lead", bio: "প্ল্যাটফর্ম ডেভেলপমেন্ট এবং নিরাপত্তা।", image: null, isActive: true, order: 3 },
  { id: "fb-4", name: "Nadia Akter", role: "Community Manager", bio: "কর্মী সাপোর্ট এবং এঙ্গেজমেন্ট।", image: null, isActive: true, order: 4 },
];

interface TeamMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string | null;
  isActive: boolean;
  order: number;
}

export function AboutView() {
  const [team, setTeam] = useState<TeamMember[]>(FALLBACK_TEAM);
  const [companyName, setCompanyName] = useState<string>("ParcelWork BD");

  useEffect(() => {
    (async () => {
      try {
        const [teamRes, statsRes] = await Promise.all([
          fetch("/api/team"),
          fetch("/api/stats"),
        ]);
        if (teamRes.ok) {
          const data = await teamRes.json();
          const members = (data?.members || []) as TeamMember[];
          if (members.length > 0) setTeam(members);
        }
        if (statsRes.ok) {
          const stats = await statsRes.json();
          if (stats?.companyName) setCompanyName(stats.companyName);
        }
      } catch {
        // keep fallback
      }
    })();
  }, []);

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-amber-500/5" />
        <div className="container relative mx-auto px-4 py-16 text-center">
          <Badge variant="secondary" className="mb-4">
            <Building2 className="h-3 w-3 mr-1" />
            About Us
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold mb-4">
            আমরা <span className="gradient-text" suppressHydrationWarning>{companyName}</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            বাংলাদেশের সবচেয়ে বিশ্বস্ত পার্সেল-ভিত্তিক হোম ওয়ার্ক প্ল্যাটফর্ম।
            আমরা শুধু কাজ দিই না — আমরা আত্মনির্ভরশীলতা তৈরি করি।
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center">আমাদের গল্প</h2>
          <div className="prose prose-sm dark:prose-invert max-w-none space-y-4 text-muted-foreground">
            <p>
              ২০২২ সালে, একটি ছোট টিম একটি বড় স্বপ্ন নিয়ে যাত্রা শুরু করে —
              <strong className="text-foreground"> বাংলাদেশের গ্রামীণ এবং শহরতলির মানুষদের জন্য সত্যিকারের ঘরে বসে আয়ের সুযোগ তৈরি করা।</strong>
            </p>
            <p>
              আমরা দেখেছি অনেক মানুষ অনলাইনে আয়ের সুযোগ খোঁজেন, কিন্তু প্রতারণার ভয়ে পিছিয়ে যান।
              স্ক্যামারদের কারণে সত্যিকারের সুযোগও বিশ্বাসযোগ্য মনে হয় না।
            </p>
            <p>
              তাই আমরা এমন একটি প্ল্যাটফর্ম তৈরি করলাম যেখানে <strong className="text-foreground">প্রতিটি কাজের প্রমাণ প্রকাশ্যে থাকে</strong>,
              প্রতিটি পেমেন্টের রসিদ দেখা যায়, এবং একটি সক্রিয় কমিউনিটি একে অপরকে সাহায্য করে।
            </p>
            <p>
              আজ, ৩,০০০+ কর্মী আমাদের সাথে যুক্ত। ৬৪ জেলায় আমাদের কাজের পরিধি রয়েছে।
              এবং আমরা প্রতিদিন বড় হচ্ছি — একসাথে, সততার সাথে।
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Card className="border-primary/20">
              <CardContent className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mb-4">
                  <Target className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold mb-2">আমাদের মিশন</h3>
                <p className="text-muted-foreground">
                  বাংলাদেশের প্রতিটি ঘরে সত্যিকারের এবং নির্ভরযোগ্য আয়ের সুযোগ পৌঁছে দেওয়া —
                  যেখানে কেউ প্রতারণার শিকার না হয়, এবং প্রতিটি পরিশ্রমের সঠিক মূল্য পায়।
                </p>
              </CardContent>
            </Card>
            <Card className="border-amber-500/20">
              <CardContent className="p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-4">
                  <Eye className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold mb-2">আমাদের ভিশন</h3>
                <p className="text-muted-foreground">
                  একটি স্বচ্ছ এবং বিশ্বস্ত ডিজিটাল কর্মসংস্থানের ইকোসিস্টেম তৈরি করা —
                  যেখানে দক্ষতা এবং পরিশ্রমের মাধ্যমে যে কেউ তার আর্থিক স্বাধীনতা অর্জন করতে পারে।
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Business Model */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <Badge variant="secondary" className="mb-2">
              <Package className="h-3 w-3 mr-1" />
              Business Model
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold">আমাদের ব্যবসায়িক মডেল</h2>
          </div>
          <Card>
            <CardContent className="p-6 md:p-8">
              <div className="space-y-4">
                {[
                  { title: "Corporate Partnerships", desc: "আমরা বড় কোম্পানিগুলোর থেকে পার্সেল প্যাকেজিং এবং প্রসেসিংয়ের কাজ পাই।" },
                  { title: "Distributed Workforce", desc: "সেই কাজ আমাদের কর্মীদের মাঝে বিতরণ করি — যারা ঘরে বসে কাজ করেন।" },
                  { title: "Quality Verification", desc: "প্রতিটি কাজ আমাদের টিম যাচাই করে। মান বজায় থাকে।" },
                  { title: "Fair Payment", desc: "কর্মীদের নির্ধারিত বেতন পরিশোধ করা হয়। আমরা সার্ভিস চার্জ গ্রহণ করি।" },
                  { title: "Community Growth", desc: "কমিউনিটির মাধ্যমে নতুন কর্মী যোগ দেন এবং একে অপনকে সাহায্য করেন।" },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                      {i + 1}
                    </div>
                    <div>
                      <h4 className="font-semibold">{item.title}</h4>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Timeline */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-2">
              <TrendingUp className="h-3 w-3 mr-1" />
              Our Journey
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold">আমাদের যাত্রা</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {TIMELINE.map((item) => (
              <Card key={item.year} className="text-center">
                <CardContent className="p-6">
                  <div className="text-3xl font-bold gradient-text mb-2">{item.year}</div>
                  <h3 className="font-semibold mb-1">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-2">
            <Heart className="h-3 w-3 mr-1" />
            Our Values
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold">যে মূল্যবোধে আমরা বিশ্বাস করি</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VALUES.map((value) => {
            const Icon = value.icon;
            return (
              <Card key={value.title} className="text-center hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold mb-2">{value.title}</h3>
                  <p className="text-sm text-muted-foreground">{value.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Team */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-2">
              <Users className="h-3 w-3 mr-1" />
              Our Team
            </Badge>
            <h2 className="text-2xl md:text-3xl font-bold">নেতৃত্বে যারা</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member) => (
              <Card key={member.id} className="text-center hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <Avatar className="mx-auto mb-4 h-20 w-20 ring-2 ring-primary/20">
                    {member.image ? (
                      <AvatarImage src={member.image} alt={member.name} />
                    ) : null}
                    <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                      {generateAvatar(member.name)}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="font-semibold">{member.name}</h3>
                  <p className="text-sm text-primary font-medium mb-2">{member.role}</p>
                  {member.bio && <p className="text-xs text-muted-foreground">{member.bio}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-16">
        <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
          <CardContent className="p-8 md:p-12 text-center">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-emerald-500" />
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              আমাদের পরিবারে যোগ দিন
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              ৩,০০০+ কর্মীর সাথে যুক্ত হন। সততা এবং পরিশ্রমের মাধ্যমে গড়ে তুলুন আপনার আর্থিক ভবিষ্যৎ।
            </p>
            <Button size="lg" onClick={() => navigateTo("how-it-works")} className="h-12 px-8">
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
