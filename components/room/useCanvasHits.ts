"use client";
import { useMemo, useRef } from "react";
import type * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { setCursor } from "../scenes/common";

export type CanvasHit = { x0: number; y0: number; x1: number; y1: number; run: () => void };

/**
 * Clickable regions drawn onto a canvas texture. Register them while drawing
 * (clearHits / addHit), spread `handlers` on the mesh showing the texture.
 */
export function useCanvasHits(w: number, h: number, enabled: () => boolean) {
  const hits = useRef<CanvasHit[]>([]);
  const handlers = useMemo(() => {
    const find = (uv?: THREE.Vector2) => {
      if (!enabled() || !uv) return undefined;
      const x = uv.x * w;
      const y = (1 - uv.y) * h;
      return hits.current.find((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1);
    };
    return {
      /** Runs a hit under the pointer; returns whether one was hit. */
      onClick: (e: ThreeEvent<MouseEvent>) => {
        const hit = find(e.uv);
        if (hit) {
          e.stopPropagation();
          hit.run();
        }
        return !!hit;
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        if (enabled()) setCursor(!!find(e.uv));
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h]);
  const clearHits = () => {
    hits.current = [];
  };
  const addHit = (hit: CanvasHit) => {
    hits.current.push(hit);
  };
  return { handlers, clearHits, addHit };
}
