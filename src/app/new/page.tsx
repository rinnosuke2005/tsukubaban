import { Header } from "@/components/header";
import { NewSurveyContent } from "@/components/forms/new-survey-content";

export default function NewSurveyPage() {
  return (
    <div className="text-foreground min-h-screen bg-white">
      {/* 入力中に別ページへ移ると内容が消えるため、ここでは投稿時のログインに任せる */}
      <Header showCreateButton={false} showLogin={false} />

      <NewSurveyContent />
    </div>
  );
}
