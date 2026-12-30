"use client";

import * as React from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils/cn";

interface SortableGoalsProps {
  ids: string[];
  onMove: (fromId: string, toId: string) => void;
  onDragStart: () => void;
  children: React.ReactNode;
}

/** Goal cards reorder by press-and-hold (touch) or click-and-drag (mouse). */
export function SortableGoals({
  ids,
  onMove,
  onDragStart,
  children,
}: SortableGoalsProps) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A short hold, so that swiping still scrolls the page.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 8 },
    }),
    // Space only: Enter keeps opening the card.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: {
        start: ["Space"],
        cancel: ["Escape"],
        end: ["Space", "Enter"],
      },
    })
  );

  return (
    <DndContext
      id="goal-order"
      sensors={sensors}
      collisionDetection={closestCenter}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={() => {
        navigator.vibrate?.(15);
        onDragStart();
      }}
      onDragEnd={({ active, over }) => {
        if (over && active.id !== over.id) {
          onMove(String(active.id), String(over.id));
        }
      }}
    >
      <SortableContext items={ids} strategy={rectSortingStrategy}>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
          {children}
        </div>
      </SortableContext>
    </DndContext>
  );
}

type Handle = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  ref: (node: HTMLElement | null) => void;
};

export function SortableGoalCard({
  id,
  children,
}: {
  id: string;
  children: (handle: Handle) => React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return (
    <section
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("min-w-0", isDragging && "relative z-20")}
    >
      {/* The lift is on an inner box so it does not fight the drag transform. */}
      <div
        className={cn(
          "focus-card transition-[scale,box-shadow] duration-200 motion-reduce:transition-none",
          isDragging && "scale-[1.03] shadow-[0_18px_40px_rgba(20,27,45,0.22)]"
        )}
      >
        {children({
          ...attributes,
          ...listeners,
          // The card keeps its own expand button semantics.
          "aria-pressed": undefined,
          ref: setActivatorNodeRef,
        })}
      </div>
    </section>
  );
}
