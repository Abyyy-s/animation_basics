"use client";

/**
 * SmoothScroll.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Wraps the app in Lenis for buttery, inertial smooth scrolling.
 *
 * How it works:
 *  1. On mount, a Lenis instance is created and stored in a ref.
 *  2. A requestAnimationFrame loop ticks Lenis on every frame.
 *  3. Children render normally — Lenis intercepts native scroll events
 *     and applies its own easing, then syncs window.scrollY so that
 *     everything (Framer Motion, IntersectionObserver, etc.) still works.
 *  4. On unmount the RAF loop and Lenis instance are destroyed cleanly.
 */

import { useEffect, useRef } from "react";
import Lenis from "lenis";

interface SmoothScrollProps {
    children: React.ReactNode;
}

export default function SmoothScroll({ children }: SmoothScrollProps) {
    // Keep the Lenis instance stable across renders
    const lenisRef = useRef<Lenis | null>(null);
    // Keep the RAF id so we can cancel it on unmount
    const rafRef = useRef<number | null>(null);

    useEffect(() => {
        // ── 1. Initialise Lenis ──────────────────────────────────────────────────
        const lenis = new Lenis({
            /**
             * duration  – how many seconds one "scroll unit" takes to settle.
             *             Lower = snappier, higher = floatier. 1.2 is Apple-ish.
             */
            duration: 1.2,

            /**
             * easing – controls the deceleration curve.
             *          This cubic approximates ease-out-expo for a premium feel.
             */
            easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),

            /**
             * smoothWheel – apply Lenis easing to wheel / trackpad events.
             */
            smoothWheel: true,

            /**
             * touchMultiplier – scale touch scroll velocity.
             *                   1.5 feels natural on mobile.
             */
            touchMultiplier: 1.5,
        });

        lenisRef.current = lenis;

        // ── 2. RAF tick loop ─────────────────────────────────────────────────────
        /**
         * Lenis must be called with the current DOMHighResTimeStamp each frame.
         * We keep the loop running for the full lifetime of the component.
         */
        function raf(time: number) {
            lenis.raf(time);
            rafRef.current = requestAnimationFrame(raf);
        }

        rafRef.current = requestAnimationFrame(raf);

        // ── 3. Cleanup ───────────────────────────────────────────────────────────
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            lenis.destroy();
        };
    }, []);

    // SmoothScroll is a purely behavioural wrapper — no extra DOM node needed.
    return <>{children}</>;
}
