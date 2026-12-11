"use client";

import { useParams } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { EditSurvey } from "@/components/edit-survey";
import { Header } from "@/components/header";

export default function EditSurveyPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="text-foreground min-h-screen bg-white">
      <Header showCreateButton={false} />

      <main className="flex flex-col items-center px-6 pt-2 pb-6">
        <div className="flex w-full max-w-md flex-col gap-2">
          <div>
            <BackLink />
          </div>
          <EditSurvey id={id} />
        </div>
      </main>
    </div>
  );
}
