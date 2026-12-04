import { useEffect, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function SortableRow({
  rowId,
  showHandle,
  handleLabel,
  children,
}: {
  rowId: string;
  showHandle: boolean;
  handleLabel: string;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: rowId });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex gap-2 ${isDragging ? "relative z-10 opacity-80" : ""}`}
    >
      {showHandle && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          ref={setActivatorNodeRef}
          aria-label={handleLabel}
          className="cursor-grab touch-none"
          {...attributes}
          {...listeners}
        >
          ⠿
        </Button>
      )}
      {children}
    </div>
  );
}

export function RequirementFields({
  id,
  label,
  description,
  placeholder,
  values,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  placeholder: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pendingFocusIndex = useRef<number | null>(null);
  const idCounter = useRef(0);
  const [ids, setIds] = useState<string[]>(() =>
    values.map((_, i) => `${id}-row-init-${i}`),
  );
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // 親が values の件数を変えた場合に備え、足りないIDは index から補う
  const rowIds = values.map((_, i) => ids[i] ?? `${id}-row-fallback-${i}`);

  function newId() {
    idCounter.current += 1;
    return `${id}-row-${idCounter.current}`;
  }

  useEffect(() => {
    const index = pendingFocusIndex.current;
    if (index === null) return;
    inputRefs.current[index]?.focus();
    pendingFocusIndex.current = null;
  }, [values.length]);

  function addRequirement() {
    pendingFocusIndex.current = values.length;
    setIds([...rowIds, newId()]);
    onChange([...values, ""]);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = rowIds.indexOf(String(active.id));
    const to = rowIds.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    setIds(arrayMove(rowIds, from, to));
    onChange(arrayMove(values, from, to));
  }

  function handleKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) {
    if (
      event.nativeEvent.isComposing ||
      (event.key !== "Enter" && event.key !== "NumpadEnter")
    )
      return;
    event.preventDefault();
    if (!values[index].trim()) return;
    const nextInput = inputRefs.current[index + 1];
    if (nextInput) nextInput.focus();
    else addRequirement();
  }

  return (
    <Field>
      <FieldLabel htmlFor={`${id}-0`}>{label}</FieldLabel>
      <FieldDescription id={`${id}-description`}>
        {description}
      </FieldDescription>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {values.map((value, index) => (
              <SortableRow
                key={rowIds[index]}
                rowId={rowIds[index]}
                showHandle={values.length > 1}
                handleLabel={`${label} ${index + 1}を並び替え`}
              >
                <Input
                  id={`${id}-${index}`}
                  ref={(element) => {
                    inputRefs.current[index] = element;
                  }}
                  type="text"
                  aria-label={`${label} ${index + 1}`}
                  aria-describedby={`${id}-description`}
                  placeholder={placeholder}
                  value={value}
                  onChange={(event) =>
                    onChange(
                      values.map((item, i) =>
                        i === index ? event.target.value : item,
                      ),
                    )
                  }
                  onKeyDown={(event) => handleKeyDown(event, index)}
                />
                {values.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`${label} ${index + 1}を削除`}
                    onClick={() => {
                      pendingFocusIndex.current = Math.min(
                        index,
                        values.length - 2,
                      );
                      setIds(rowIds.filter((_, i) => i !== index));
                      onChange(values.filter((_, i) => i !== index));
                    }}
                  >
                    削除
                  </Button>
                )}
              </SortableRow>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={addRequirement}
      >
        ＋ {label}を追加
      </Button>
      <FieldDescription>
        条件を入力してEnterキーを押すと、次の入力欄を追加できます
      </FieldDescription>
    </Field>
  );
}
