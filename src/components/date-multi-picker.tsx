"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import {
  datesBetween,
  formatDates,
  formatMonthDay,
  toDateString,
  today,
} from "@/lib/date";

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

type SelectMode = "single" | "range";

const SELECT_MODES: { value: SelectMode; label: string }[] = [
  { value: "single", label: "1日ずつ" },
  { value: "range", label: "範囲で選ぶ" },
];

type DateMultiPickerProps = {
  value: string[];
  onChange: (dates: string[]) => void;
  labelledBy?: string;
};

type RangeStart = {
  date: string;
  // 開始日を選んだときは範囲をまとめて選び、外したときはまとめて外す
  isAdding: boolean;
};

type Drag = RangeStart & {
  // ドラッグを始めた時点の選択。なぞる範囲が変わるたびに、ここから計算し直す
  baseValue: string[];
  hasMoved: boolean;
};

// 複数の日付を選ぶカレンダー。今日より前の日は選べない。
// 押した日を1日ずつ選ぶ・外すのに加えて、まとめて選ぶ方法を端末で分けている。
// - マウス: 日付の上をドラッグでなぞる
// - 指で操作する端末: 「範囲で選ぶ」に切り替えて、開始日と終了日を押す
//   （ドラッグはページのスクロールとぶつかるため使わない）
// 投稿フォームの実施日と、一覧の「参加したい日」の絞り込みで使う
export function DateMultiPicker({
  value,
  onChange,
  labelledBy,
}: DateMultiPickerProps) {
  const now = new Date();
  const [month, setMonth] = useState(
    () => new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const [mode, setMode] = useState<SelectMode>("single");
  // 範囲で選ぶときに、1回目に押した日を覚えておく
  const [rangeStart, setRangeStart] = useState<RangeStart | null>(null);
  const dragRef = useRef<Drag | null>(null);
  // ドラッグを離した直後に届く click で、日付が切り替わらないようにする
  const suppressClickRef = useRef(false);
  const todayString = today();
  const selected = new Set(value);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const leadingBlanks = month.getDay();
  const isCurrentMonth =
    year === now.getFullYear() && monthIndex === now.getMonth();

  function toggle(date: string) {
    const next = new Set(selected);
    if (next.has(date)) {
      next.delete(date);
    } else {
      next.add(date);
    }
    onChange([...next].sort());
  }

  // base の選択に、start から end までをまとめて選ぶ・外した結果を返す。今日より前の日は含めない
  function withRange(
    base: Iterable<string>,
    { date: start, isAdding }: RangeStart,
    end: string,
  ) {
    const next = new Set(base);
    for (const date of datesBetween(start, end)) {
      if (date < todayString) continue;
      if (isAdding) {
        next.add(date);
      } else {
        next.delete(date);
      }
    }
    return [...next].sort();
  }

  function handleDateClick(date: string) {
    if (suppressClickRef.current) return;
    if (mode === "single") {
      toggle(date);
      return;
    }
    // 1回目の時点で選択に反映し、終了日を押さずに投稿しても開始日が残るようにする
    if (rangeStart === null) {
      setRangeStart({ date, isAdding: !selected.has(date) });
      toggle(date);
      return;
    }
    onChange(withRange(selected, rangeStart, date));
    setRangeStart(null);
  }

  // 座標から、その位置にある日付ボタンの日付を調べる。
  // ドラッグ中はイベントが最初に押した要素に届き続けるため、target ではなく座標で判定する
  function dateAt(x: number, y: number): string | undefined {
    const element = document.elementFromPoint(x, y);
    return element?.closest<HTMLElement>("[data-date]")?.dataset.date;
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const date = dateAt(event.clientX, event.clientY);
    if (date === undefined || (date < todayString && !selected.has(date))) {
      return;
    }
    dragRef.current = {
      date,
      isAdding: !selected.has(date),
      baseValue: value,
      hasMoved: false,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag === null) return;
    const date = dateAt(event.clientX, event.clientY);
    if (date === undefined) return;
    if (!drag.hasMoved) {
      if (date === drag.date) return;
      // 別の日に動いた時点でドラッグとみなす。カレンダーの外で離しても pointerup が届くようにする。
      // 押してすぐ離す普通のクリックでは捕まえない（捕まえると click が日付ボタンに届かなくなる）
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.hasMoved = true;
    }
    onChange(withRange(drag.baseValue, drag, date));
  }

  function handlePointerUp() {
    if (dragRef.current?.hasMoved) {
      // click は pointerup の直後に同じ流れで届くため、その1回だけ無視して元に戻す
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      });
    }
    dragRef.current = null;
  }

  function clear() {
    onChange([]);
    setRangeStart(null);
  }

  function changeMode(nextMode: SelectMode) {
    setMode(nextMode);
    setRangeStart(null);
  }

  function moveMonth(offset: number) {
    setMonth(new Date(year, monthIndex + offset, 1));
  }

  return (
    <div className="flex flex-col gap-2">
      {/* 指で操作する端末だけ、切り替えボタンを出す */}
      <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 pointer-coarse:flex">
        <div className="flex rounded-md border border-gray-300 p-0.5 text-xs">
          {SELECT_MODES.map(({ value: modeValue, label }) => (
            <button
              key={modeValue}
              type="button"
              onClick={() => changeMode(modeValue)}
              aria-pressed={mode === modeValue}
              className="rounded px-2.5 py-1 aria-pressed:bg-purple-100 aria-pressed:font-bold aria-pressed:text-purple-700"
            >
              {label}
            </button>
          ))}
        </div>
        {mode === "range" && (
          <p className="text-muted-foreground text-xs" aria-live="polite">
            {rangeStart === null
              ? "開始日を押してください"
              : `${formatMonthDay(rangeStart.date)}から、${rangeStart.isAdding ? "" : "外す範囲の"}終了日を押してください`}
          </p>
        )}
      </div>
      <p className="text-muted-foreground text-xs pointer-coarse:hidden">
        ドラッグでまとめて選べます
      </p>

      <div
        role="group"
        aria-labelledby={labelledBy}
        className="border-input rounded-lg border p-3"
      >
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            disabled={isCurrentMonth}
            aria-label="前の月"
            className="rounded-md p-1 hover:bg-gray-100 disabled:opacity-30"
          >
            <ChevronLeft className="size-5" />
          </button>
          <span className="text-sm font-bold">
            {year}年{monthIndex + 1}月
          </span>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            aria-label="次の月"
            className="rounded-md p-1 hover:bg-gray-100"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="grid grid-cols-7 gap-1 text-center text-sm select-none"
        >
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} className="text-muted-foreground py-1 text-xs">
              {weekday}
            </span>
          ))}
          {Array.from({ length: leadingBlanks }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const date = toDateString(new Date(year, monthIndex, i + 1));
            const isSelected = selected.has(date);
            const isPast = date < todayString;
            return (
              <button
                key={date}
                type="button"
                onClick={() => handleDateClick(date)}
                disabled={isPast && !isSelected}
                aria-pressed={isSelected}
                aria-label={`${monthIndex + 1}月${i + 1}日`}
                data-date={date}
                data-range-start={date === rangeStart?.date || undefined}
                className="aspect-square rounded-md hover:bg-purple-50 disabled:text-gray-300 disabled:hover:bg-transparent aria-pressed:bg-purple-500 aria-pressed:font-bold aria-pressed:text-white data-range-start:ring-2 data-range-start:ring-purple-500 data-range-start:ring-offset-1"
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      {value.length > 0 && (
        <div className="flex items-start justify-between gap-2 text-sm">
          <p className="min-w-0 break-words">
            選択中：{formatDates(value)}（{value.length}日）
          </p>
          <button
            type="button"
            onClick={clear}
            className="text-muted-foreground shrink-0 hover:underline"
          >
            クリア
          </button>
        </div>
      )}
    </div>
  );
}
