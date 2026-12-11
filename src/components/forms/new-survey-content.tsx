"use client";

import { useState } from "react";
import { cn } from "cn";
import { BackLink } from "@/components/back-link";
import {
  EXAMPLE_PANEL_DEFAULT_WIDTH,
  examplePanelWidthStyle,
  SurveyExampleSheet,
} from "@/components/forms/survey-example-sheet";
import { SurveyForm } from "@/components/forms/survey-form";

export function NewSurveyContent() {
  const [isExampleOpen, setIsExampleOpen] = useState(false);
  const [examplePanelWidth, setExamplePanelWidth] = useState(
    EXAMPLE_PANEL_DEFAULT_WIDTH,
  );

  return (
    <main
      className={cn(
        // スマホ・タブレット幅の下の余白は、下端の記入例のつまみ（高さ 48px）が送信ボタンに重ならない高さにする
        "flex flex-col items-center px-6 pt-2 pb-18 lg:pb-6",
        // 記入例パネルとフォームが重ならないよう、開いている間はパネルの分だけ余白を空ける。
        // PC 幅は右（パネル幅＋間隔）、それより狭い幅は下（パネルの高さ 50dvh）
        isExampleOpen &&
          "pb-[50dvh] lg:pr-[calc(var(--example-panel-width)+1.5rem)] lg:pb-6",
      )}
      style={examplePanelWidthStyle(examplePanelWidth)}
    >
      {/* フォームの最大幅はここで決める（SurveyForm 側は w-full） */}
      <div className="flex w-full max-w-xl flex-col gap-2">
        <div>
          <BackLink />
        </div>
        <SurveyForm />
      </div>
      <SurveyExampleSheet
        open={isExampleOpen}
        onOpenChange={setIsExampleOpen}
        width={examplePanelWidth}
        onWidthChange={setExamplePanelWidth}
      />
    </main>
  );
}
