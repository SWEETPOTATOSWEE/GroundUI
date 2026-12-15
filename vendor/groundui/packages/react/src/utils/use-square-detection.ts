"use client";

import { useEffect, useRef, type RefObject } from "react";

let sharedSquareObserver: ResizeObserver | null = null;
const observedElements = new WeakMap<Element, () => void>();

function getSquareObserver() {
  if (typeof window === "undefined" || typeof ResizeObserver === "undefined") return null;
  if (!sharedSquareObserver) {
    sharedSquareObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const handler = observedElements.get(entry.target);
        if (handler) handler();
      }
    });
  }
  return sharedSquareObserver;
}

export function useSquareDetection<T extends HTMLElement = HTMLElement>(
  externalRef?: RefObject<T | null> | React.ForwardedRef<T>,
  isIconOnlyOrSquareClass?: boolean
) {
  const localRef = useRef<T | null>(null);

  const setRef = (node: T | null) => {
    localRef.current = node;
    if (typeof externalRef === "function") {
      externalRef(node);
    } else if (externalRef && "current" in externalRef) {
      (externalRef as React.MutableRefObject<T | null>).current = node;
    }
  };

  useEffect(() => {
    const el = localRef.current;
    if (!el) return;

    if (isIconOnlyOrSquareClass) {
      el.setAttribute("data-square", "true");
      return;
    }

    const observer = getSquareObserver();
    if (!observer) return;

    const checkSquare = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && Math.abs(w - h) <= 1) el.setAttribute("data-square", "true");
      else el.removeAttribute("data-square");
    };

    observedElements.set(el, checkSquare);
    observer.observe(el);
    checkSquare();

    return () => {
      observedElements.delete(el);
      observer.unobserve(el);
    };
  }, [isIconOnlyOrSquareClass]);

  return {ref: setRef};
}
