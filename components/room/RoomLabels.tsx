"use client";
import { decorObjects, roomObjects } from "@/lib/content";
import { labelEls } from "@/lib/labels";
import { useStore } from "@/lib/store";
import { blip, openPanel } from "@/lib/actions";

/** Floating labels over each room object (positioned every frame from the 3D scene). */
export default function RoomLabels() {
  const hovered = useStore((s) => s.hovered);
  const panel = useStore((s) => s.panel);
  const intro = useStore((s) => s.intro);
  const set = useStore((s) => s.set);
  const clockFocus = useStore((s) => s.clockFocus);
  const show = !panel && !clockFocus;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden>
      {[...roomObjects, ...decorObjects].map((o) => (
        <button
          key={o.id}
          tabIndex={-1}
          ref={(el) => {
            if (el) labelEls.set(o.id, el);
            else labelEls.delete(o.id);
          }}
          style={{ position: "absolute", left: 0, top: 0, pointerEvents: show ? "auto" : "none", visibility: "hidden" }}
          className={`room-label ${hovered === o.id ? "is-on" : ""} ${show ? "" : "is-hidden"} ${intro ? "is-intro" : ""}`}
          onMouseEnter={() => {
            if (useStore.getState().hovered !== o.id) blip("hover");
            set({ hovered: o.id });
          }}
          onMouseLeave={() => set({ hovered: null })}
          onClick={() => openPanel(o.id)}
        >
          <span className="room-label-dot" />
          <span className="room-label-text">{o.label}</span>
          <span className="room-label-sub">{o.object}</span>
        </button>
      ))}
    </div>
  );
}
