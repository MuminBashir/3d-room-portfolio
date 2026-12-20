"use client";
import type { PanelId } from "./content";

/** DOM label elements, positioned every frame by the 3D objects they belong to. */
export const labelEls = new Map<PanelId, HTMLElement>();
