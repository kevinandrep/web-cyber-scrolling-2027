"use client";

import { createContext, type RefObject } from "react";
import type gsap from "gsap";

export const SectionTransitionContext = createContext<RefObject<gsap.core.Timeline | null> | null>(null);
