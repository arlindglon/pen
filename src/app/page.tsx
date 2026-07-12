"use client";

import { useEffect } from "react";
import { useAppStore, initHashRouting } from "@/lib/store";
import { HomeView } from "@/components/views/home-view";
import { HowItWorksView } from "@/components/views/how-it-works-view";
import { CommunityView } from "@/components/views/community-view";
import { VideosView } from "@/components/views/videos-view";
import { SalaryProofView } from "@/components/views/salary-proof-view";
import { VideoProofView } from "@/components/views/video-proof-view";
import { AboutView } from "@/components/views/about-view";
import { ContactView } from "@/components/views/contact-view";
import { AuthView } from "@/components/views/auth-view";
import { ProfileView } from "@/components/views/profile-view";
import { AdminView } from "@/components/views/admin-view";

export default function Page() {
  const { currentView } = useAppStore();

  useEffect(() => {
    initHashRouting();
  }, []);

  const renderView = () => {
    switch (currentView) {
      case "home":
        return <HomeView />;
      case "how-it-works":
        return <HowItWorksView />;
      case "community":
        return <CommunityView />;
      case "videos":
        return <VideosView />;
      case "salary-proof":
        return <SalaryProofView />;
      case "video-proof":
        return <VideoProofView />;
      case "about":
        return <AboutView />;
      case "contact":
        return <ContactView />;
      case "login":
      case "signup":
        return <AuthView mode={currentView} />;
      case "profile":
        return <ProfileView />;
      case "admin":
        return <AdminView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div key={currentView}>
      {renderView()}
    </div>
  );
}
