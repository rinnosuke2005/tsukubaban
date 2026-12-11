"use client";

import { BookOpen, ChevronLeft, ChevronUp } from "lucide-react";
import { type CSSProperties, useRef } from "react";
import { cn } from "cn";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDates } from "@/lib/date";
import { SURVEY_EXAMPLE } from "@/lib/survey-example";
import { SURVEY_FIELD_HINTS } from "@/lib/survey-field-hints";
import {
  ANSWER_METHOD_LABELS,
  CONTACT_TYPE_LABELS,
  formatReward,
} from "@/lib/types/survey";

// フォームの項目順に並べる。項目名はフォームのラベルにそろえる。
// 説明は SURVEY_FIELD_HINTS、記入例は SURVEY_EXAMPLE の値を使う。
// タイトル・投稿者名・所属は迷いにくいため説明を付けない
const EXAMPLE_ITEMS: {
  label: string;
  hint?: string;
  value: string | string[];
}[] = [
  { label: "アンケートのタイトル", value: SURVEY_EXAMPLE.title },
  { label: "投稿者名", value: SURVEY_EXAMPLE.recruiterName },
  { label: "所属", value: SURVEY_EXAMPLE.affiliation },
  ...(SURVEY_EXAMPLE.answerMethod
    ? [
        {
          label: "回答方法",
          hint: SURVEY_FIELD_HINTS.answerMethod,
          value: ANSWER_METHOD_LABELS[SURVEY_EXAMPLE.answerMethod],
        },
      ]
    : []),
  {
    label: "実施日",
    hint: SURVEY_FIELD_HINTS.availableDates,
    value:
      SURVEY_EXAMPLE.availableDates.length > 0
        ? formatDates(SURVEY_EXAMPLE.availableDates)
        : "指定なし",
  },
  {
    label: "回答先・連絡先",
    hint: SURVEY_FIELD_HINTS.contact,
    value: `${CONTACT_TYPE_LABELS[SURVEY_EXAMPLE.contactType]}：${SURVEY_EXAMPLE.contactValue}`,
  },
  {
    label: "謝礼",
    hint: SURVEY_FIELD_HINTS.reward,
    value: formatReward(SURVEY_EXAMPLE) ?? "",
  },
  {
    label: "アンケートの概要",
    hint: SURVEY_FIELD_HINTS.description,
    value: SURVEY_EXAMPLE.description,
  },
  {
    label: "必須条件",
    hint: SURVEY_FIELD_HINTS.requirements,
    value: SURVEY_EXAMPLE.requirements,
  },
  {
    label: "歓迎条件",
    hint: SURVEY_FIELD_HINTS.preferredRequirements,
    value: SURVEY_EXAMPLE.preferredRequirements,
  },
];

// PC 幅でのパネルの幅（px）。左端のつまみをドラッグして変えられる
export const EXAMPLE_PANEL_DEFAULT_WIDTH = 384;
const EXAMPLE_PANEL_MIN_WIDTH = 320;
const EXAMPLE_PANEL_MAX_WIDTH = 800;
// フォーム（最大幅 36rem＋左右の余白）を潰さないよう、パネルの横に残す幅（40rem）
const FORM_SPACE = 640;
const KEYBOARD_STEP = 16;

function clampPanelWidth(width: number) {
  const max = Math.max(
    EXAMPLE_PANEL_MIN_WIDTH,
    Math.min(EXAMPLE_PANEL_MAX_WIDTH, window.innerWidth - FORM_SPACE),
  );
  return Math.round(Math.min(Math.max(width, EXAMPLE_PANEL_MIN_WIDTH), max));
}

// パネルとフォーム側の余白で同じ幅を使うための CSS 変数。
// ウィンドウを狭めたときもフォームの幅が残るよう、CSS の min() でも上限をかける
export function examplePanelWidthStyle(width: number) {
  return {
    "--example-panel-width": `min(${width}px, calc(100vw - 40rem))`,
  } as CSSProperties;
}

// 記入例は見せるだけにし、フォームへの自動入力はしない（例のまま投稿されるのを防ぐため）。
// 開いたままフォームに入力できるよう、Sheet は modal={false} で使い、外側を触っても閉じない
export function SurveyExampleSheet({
  open,
  onOpenChange,
  width,
  onWidthChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  width: number;
  onWidthChange: (width: number) => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  // 閉じる直前にフォーカスがパネル内にあったか
  const focusWasInsideRef = useRef(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      focusWasInsideRef.current =
        contentRef.current?.contains(document.activeElement) ?? false;
    }
    onOpenChange(nextOpen);
  }

  return (
    <>
      {/* 入口は、パネルが出てくる画面の端に固定した「つまみ」1つにする。
          どこまでスクロールしても同じ位置にあり、PC 幅は右端の縦タブ、それより狭い幅は下端のバー。
          開いている間はパネルが同じ場所を覆うため隠す */}
      <button
        ref={handleRef}
        type="button"
        aria-expanded={open}
        aria-hidden={open}
        tabIndex={open ? -1 : undefined}
        onClick={() => handleOpenChange(true)}
        className={cn(
          "focus-visible:ring-ring/50 fixed z-40 flex items-center justify-center gap-1.5 border border-purple-200 bg-white text-sm font-bold text-purple-700 shadow-[0_-2px_10px_rgba(0,0,0,0.08)] outline-none hover:bg-purple-50 focus-visible:ring-3",
          // スマホ・タブレット幅：画面の下端に高さ 48px のバー
          "inset-x-0 bottom-0 h-12 rounded-t-xl border-b-0",
          // PC 幅：画面の右端、上下中央に縦書きのタブ
          "lg:inset-x-auto lg:top-1/2 lg:right-0 lg:bottom-auto lg:h-auto lg:-translate-y-1/2 lg:flex-col lg:rounded-t-none lg:rounded-l-xl lg:border-r-0 lg:border-b lg:px-2.5 lg:py-4 lg:shadow-[-2px_0_10px_rgba(0,0,0,0.08)]",
          open && "invisible",
        )}
      >
        <BookOpen aria-hidden className="size-4" />
        <span className="lg:[writing-mode:vertical-rl]">記入例を見る</span>
        <ChevronUp aria-hidden className="size-4 lg:hidden" />
        <ChevronLeft aria-hidden className="hidden size-4 lg:block" />
      </button>
      <Sheet open={open} onOpenChange={handleOpenChange} modal={false}>
        <SheetContent
          ref={contentRef}
          side="bottom"
          // スマホ・タブレット幅は画面の下から半分の高さで、PC 幅は右端に出す（幅はドラッグで変えられる）
          className="lg:data-[state=closed]:slide-out-to-right lg:data-[state=closed]:slide-out-to-bottom-0 lg:data-[state=open]:slide-in-from-right lg:data-[state=open]:slide-in-from-bottom-0 h-[50dvh] gap-0 rounded-t-xl lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-(--example-panel-width) lg:rounded-none lg:border-t-0 lg:border-l"
          style={examplePanelWidthStyle(width)}
          // パネルの外（フォーム）をクリック・フォーカスしても閉じないようにする。閉じるのは×と Esc だけ
          onInteractOutside={(e) => e.preventDefault()}
          // フォームに入力中に Esc で閉じた場合は、入力欄からフォーカスを奪わない。
          // ×などパネル内から閉じた場合は、つまみへ戻す
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (focusWasInsideRef.current) {
              handleRef.current?.focus({ preventScroll: true });
            }
          }}
        >
          {/* PC 幅だけ、パネルの左端をドラッグして幅を変えられるようにする。
              キーボードでも ← → で変えられ、ダブルクリックで元の幅に戻る */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="記入例の幅を変更"
            aria-valuenow={width}
            aria-valuemin={EXAMPLE_PANEL_MIN_WIDTH}
            aria-valuemax={EXAMPLE_PANEL_MAX_WIDTH}
            tabIndex={0}
            onPointerDown={(e) => {
              // ドラッグ中に文字が選択されないようにする
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              onWidthChange(clampPanelWidth(window.innerWidth - e.clientX));
            }}
            onDoubleClick={() =>
              onWidthChange(clampPanelWidth(EXAMPLE_PANEL_DEFAULT_WIDTH))
            }
            onKeyDown={(e) => {
              const step =
                e.key === "ArrowLeft"
                  ? KEYBOARD_STEP
                  : e.key === "ArrowRight"
                    ? -KEYBOARD_STEP
                    : 0;
              if (step === 0) return;
              e.preventDefault();
              onWidthChange(clampPanelWidth(width + step));
            }}
            className="group absolute inset-y-0 left-0 z-10 hidden w-3 -translate-x-1/2 cursor-col-resize touch-none outline-none lg:block"
          >
            {/* 触れる範囲は幅 12px にし、見た目は細い線とつまみにする */}
            <div className="mx-auto h-full w-0.5 transition-colors group-hover:bg-purple-300 group-focus-visible:bg-purple-400 group-active:bg-purple-400" />
            <div className="absolute top-1/2 left-1/2 h-10 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gray-300 transition-colors group-hover:bg-purple-400 group-focus-visible:bg-purple-500 group-active:bg-purple-500" />
          </div>
          <SheetHeader className="shrink-0 border-b border-gray-200 pr-14">
            <SheetTitle>記入例</SheetTitle>
            <SheetDescription>
              開いたままフォームに入力できます。例の内容はフォームには入力されません。
            </SheetDescription>
          </SheetHeader>
          {/* ×ボタンを常に見せるため、本文だけをスクロールさせる */}
          <dl className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
            {EXAMPLE_ITEMS.map(({ label, hint, value }) => (
              <div
                key={label}
                className="border-b border-gray-100 py-3 first:pt-0 last:border-0"
              >
                <dt className="text-sm font-bold">{label}</dt>
                {hint && (
                  <dd className="text-muted-foreground mt-0.5 text-xs leading-relaxed">
                    {hint}
                  </dd>
                )}
                {/* 記入例だとわかるよう、背景付きの枠に入れる */}
                <dd className="mt-1.5 rounded-md bg-gray-50 px-3 py-2 text-sm leading-relaxed break-words">
                  {Array.isArray(value) ? (
                    <ul className="list-disc space-y-1 pl-5">
                      {value.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="whitespace-pre-wrap">{value}</p>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </SheetContent>
      </Sheet>
    </>
  );
}
