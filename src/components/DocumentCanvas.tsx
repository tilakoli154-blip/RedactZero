"use client";

import React, { useRef, useState } from "react";
import { X } from "lucide-react";
import type { RedactionBox } from "@/lib/types";

interface DocumentCanvasProps {
  pageIndex: number;
  imageUrl: string;
  aspectRatio: number;
  boxes: RedactionBox[];
  previewBlackout: boolean;
  onToggleBox: (id: string) => void;
  onDeleteBox: (id: string) => void;
  onAddManualBox: (box: Omit<RedactionBox, "id">) => void;
}

export function DocumentCanvas({
  pageIndex,
  imageUrl,
  aspectRatio,
  boxes,
  previewBlackout,
  onToggleBox,
  onDeleteBox,
  onAddManualBox,
}: DocumentCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(
    null
  );
  const [dragCurrent, setDragCurrent] = useState<{
    x: number;
    y: number;
  } | null>(null);

  const getNormalizedCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore clicks on existing redaction boxes
    if ((e.target as HTMLElement).closest("[data-redaction-box='true']")) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedCoords(e);
    setDragStart(pt);
    setDragCurrent(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    setDragCurrent(getNormalizedCoords(e));
  };

  const handlePointerUp = () => {
    if (dragStart && dragCurrent) {
      const x = Math.min(dragStart.x, dragCurrent.x);
      const y = Math.min(dragStart.y, dragCurrent.y);
      const w = Math.abs(dragCurrent.x - dragStart.x);
      const h = Math.abs(dragCurrent.y - dragStart.y);

      // Only add if the dragged area is meaningful
      if (w > 0.01 && h > 0.008) {
        onAddManualBox({
          pageIndex,
          x,
          y,
          w,
          h,
          category: "manual",
          label: "MANUAL",
          source: "manual",
          enabled: true,
        });
      }
    }
    setDragStart(null);
    setDragCurrent(null);
  };

  const draftRect =
    dragStart && dragCurrent
      ? {
          left: `${Math.min(dragStart.x, dragCurrent.x) * 100}%`,
          top: `${Math.min(dragStart.y, dragCurrent.y) * 100}%`,
          width: `${Math.abs(dragCurrent.x - dragStart.x) * 100}%`,
          height: `${Math.abs(dragCurrent.y - dragStart.y) * 100}%`,
        }
      : null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
        <span className="font-mono font-medium text-slate-700">
          Page {pageIndex + 1}
        </span>
        <span>
          {boxes.filter((b) => b.enabled).length} active redaction
          {boxes.filter((b) => b.enabled).length === 1 ? "" : "s"} • Click &amp;
          drag to add manual box
        </span>
      </div>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{ aspectRatio: `${aspectRatio}` }}
        className="relative w-full select-none cursor-crosshair bg-white touch-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={`Document page ${pageIndex + 1}`}
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />

        {boxes.map((box) => {
          const isBlackout = previewBlackout && box.enabled;
          return (
            <div
              key={box.id}
              data-redaction-box="true"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBox(box.id);
              }}
              title={
                box.enabled
                  ? `${box.label} — Click to exclude`
                  : `${box.label} (Excluded) — Click to include`
              }
              style={{
                left: `${box.x * 100}%`,
                top: `${box.y * 100}%`,
                width: `${box.w * 100}%`,
                height: `${box.h * 100}%`,
              }}
              className={`group absolute transition-colors cursor-pointer ${
                isBlackout
                  ? "bg-[#09090B] border border-[#09090B]"
                  : box.enabled
                    ? "bg-red-600/20 border-2 border-red-600 hover:bg-red-600/30"
                    : "bg-slate-400/10 border border-dashed border-slate-400 opacity-50 hover:opacity-80"
              }`}
            >
              {!isBlackout && (
                <span className="absolute -top-4 left-0 px-1 py-0.5 text-[9px] font-mono font-semibold leading-none rounded bg-slate-900 text-white opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-10">
                  {box.label}
                </span>
              )}
              {box.source === "manual" && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteBox(box.id);
                  }}
                  aria-label="Remove manual redaction box"
                  className="absolute -top-2.5 -right-2.5 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 z-20"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })}

        {draftRect && (
          <div
            style={draftRect}
            className="absolute bg-slate-900/25 border-2 border-dashed border-slate-900 pointer-events-none"
          />
        )}
      </div>
    </div>
  );
}
