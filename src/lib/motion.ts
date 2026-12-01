import type { Transition } from "framer-motion";

export const MOTION_TIMINGS = {
  buttonPress: 0.12,
  inputFocus: 0.18,
  modalEntrance: 0.24,
  pageTransition: 0.28,
  cardEntrance: 0.36,
  successCheck: 0.6,
  logoReveal: 0.7,
  floatingIllustration: 4.8,
  waveMotion: 10,
} as const;

export const MOTION_EASING = {
  smooth: [0.22, 1, 0.36, 1] as [number, number, number, number],
  springSoft: {
    type: "spring",
    stiffness: 340,
    damping: 28,
    mass: 0.9,
  } as Transition,
  springModal: {
    type: "spring",
    stiffness: 380,
    damping: 30,
  } as Transition,
  springTab: {
    type: "spring",
    stiffness: 420,
    damping: 32,
  } as Transition,
};

export function triggerHaptic(durationMs = 8) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore unsupported environments
    }
  }
}
