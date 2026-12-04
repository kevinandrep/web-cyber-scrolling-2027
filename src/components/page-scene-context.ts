"use client";

import { createContext, type RefObject } from "react";
import type gsap from "gsap";

export type PageScene = { element: HTMLElement; timeline: gsap.core.Timeline };
export const PageSceneContext = createContext<RefObject<Map<string, PageScene>> | null>(null);
