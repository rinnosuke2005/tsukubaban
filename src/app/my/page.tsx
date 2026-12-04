import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { Header } from "@/components/header";
import { MySurveys } from "@/components/my-surveys";

export const metadata: Metadata = {
  title: "マイページ | つくばばん",
};

export default function MyPage() {
  return (
    <div className="text-foreground min-h-screen bg-white">
      <Header />

      <main className="mx-auto w-full max-w-5xl px-4 pt-2 pb-16 sm:px-6">
        <BackLink />
        <MySurveys />
      </main>
    </div>
  );
}
