"use client";

import type { CSSProperties, MutableRefObject, RefObject } from "react";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

export type ModalPlacement =
  | "center"
  | "right"
  | "left"
  | "top"
  | "bottom"
  | "auto"
  | "anchored";

export type ModalAnchor =
  | Element
  | RefObject<Element | null>
  | MutableRefObject<Element | null>
  | DOMRect
  | {
      left: number;
      top: number;
      width?: number;
      height?: number;
      right?: number;
      bottom?: number;
    }
  | null;

export interface UseModalPlacementOptions {
  placement?: ModalPlacement;
  anchor?: ModalAnchor;
  triggerElement?: HTMLElement | null;
  containerRef: RefObject<HTMLElement | null>;
  offset?: number;
  crossOffset?: number;
  isOpen?: boolean;
}

export interface UseModalPlacementReturn {
  style?: CSSProperties;
  actualPlacement: ModalPlacement;
  isPositioned: boolean;
}

const resolveAnchorRect = (
  anchor?: ModalAnchor,
  triggerElement?: HTMLElement | null,
): DOMRect | null => {
  if (anchor) {
    if ("current" in anchor) {
      const el = anchor.current;
      if (el && typeof el.getBoundingClientRect === "function") {
        if ("isConnected" in el && !el.isConnected) {
          return null;
        }
        const r = el.getBoundingClientRect();
        if (r.width > 0 || r.height > 0 || r.top !== 0 || r.left !== 0) {
          return r;
        }
      }
      return null;
    }
    if (typeof (anchor as any).getBoundingClientRect === "function") {
      const el = anchor as any;
      if ("isConnected" in el && !el.isConnected) {
        return null;
      }
      const r = el.getBoundingClientRect();
      if (r.width > 0 || r.height > 0 || r.top !== 0 || r.left !== 0) {
        return r;
      }
      return null;
    }
    if ("top" in anchor && "left" in anchor) {
      const a = anchor as any;
      const width =
        typeof a.width === "number"
          ? a.width
          : typeof a.right === "number"
            ? a.right - a.left
            : 0;
      const height =
        typeof a.height === "number"
          ? a.height
          : typeof a.bottom === "number"
            ? a.bottom - a.top
            : 0;
      const right = typeof a.right === "number" ? a.right : a.left + width;
      const bottom = typeof a.bottom === "number" ? a.bottom : a.top + height;

      return {
        top: a.top,
        left: a.left,
        width,
        height,
        right,
        bottom,
        x: a.left,
        y: a.top,
        toJSON: () => {},
      } as DOMRect;
    }
  }

  if (triggerElement && typeof triggerElement.getBoundingClientRect === "function") {
    if ("isConnected" in triggerElement && !triggerElement.isConnected) {
      return null;
    }
    const r = triggerElement.getBoundingClientRect();
    if (r.width > 0 || r.height > 0 || r.top !== 0 || r.left !== 0) {
      return r;
    }
  }

  return null;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

export function useModalPlacement({
  placement = "center",
  anchor,
  triggerElement,
  containerRef,
  offset = 8,
  crossOffset = 12,
  isOpen = true,
}: UseModalPlacementOptions): UseModalPlacementReturn {
  const isAnchored =
    placement === "right" ||
    placement === "left" ||
    placement === "top" ||
    placement === "bottom";

  const [position, setPosition] = useState<{
    left: number;
    top: number;
    actualPlacement: ModalPlacement;
  } | null>(null);

  const calculatePosition = useCallback(() => {
    if (!isAnchored || typeof window === "undefined") {
      return null;
    }

    const anchorRect = resolveAnchorRect(anchor, triggerElement);
    const container = containerRef.current;

    if (!anchorRect || !container) {
      return null;
    }

    const dialog =
      container.querySelector<HTMLElement>('[data-slot="modal-dialog"]') ??
      (container.firstElementChild as HTMLElement | null) ??
      container;
    const dialogRect = dialog.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const modalWidth = dialogRect.width || containerRect.width || 330;
    const modalHeight = dialogRect.height || containerRect.height || 400;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let left = 0;
    let top = 0;
    let actualPlacement: ModalPlacement = placement;

    if (placement === "right" || placement === "left") {
      const spaceRight = viewportWidth - anchorRect.right - crossOffset;
      const spaceLeft = anchorRect.left - crossOffset;
      const neededWidth = modalWidth + offset;

      if (placement === "right") {
        if (spaceRight >= neededWidth) {
          left = anchorRect.right + offset;
          actualPlacement = "right";
        } else if (spaceLeft >= neededWidth) {
          left = anchorRect.left - offset - modalWidth;
          actualPlacement = "left";
        } else {
          // Both tight, pick side with more space
          if (spaceRight >= spaceLeft) {
            left = anchorRect.right + offset;
            actualPlacement = "right";
          } else {
            left = anchorRect.left - offset - modalWidth;
            actualPlacement = "left";
          }
        }
      } else {
        // placement === "left"
        if (spaceLeft >= neededWidth) {
          left = anchorRect.left - offset - modalWidth;
          actualPlacement = "left";
        } else if (spaceRight >= neededWidth) {
          left = anchorRect.right + offset;
          actualPlacement = "right";
        } else {
          if (spaceLeft >= spaceRight) {
            left = anchorRect.left - offset - modalWidth;
            actualPlacement = "left";
          } else {
            left = anchorRect.right + offset;
            actualPlacement = "right";
          }
        }
      }

      // Clamp left to viewport bounds
      const maxLeft = Math.max(crossOffset, viewportWidth - crossOffset - modalWidth);
      left = clamp(left, crossOffset, maxLeft);

      // Vertical offset: Trigger element's vertical center aligns with modal's vertical center
      const triggerCenterY = anchorRect.top + anchorRect.height / 2;
      const desiredTop = triggerCenterY - modalHeight / 2;
      const maxTop = Math.max(crossOffset, viewportHeight - crossOffset - modalHeight);
      top = clamp(desiredTop, crossOffset, maxTop);
    } else if (placement === "top" || placement === "bottom") {
      const spaceTop = anchorRect.top - crossOffset;
      const spaceBottom = viewportHeight - anchorRect.bottom - crossOffset;
      const neededHeight = modalHeight + offset;

      if (placement === "top") {
        if (spaceTop >= neededHeight) {
          top = anchorRect.top - offset - modalHeight;
          actualPlacement = "top";
        } else if (spaceBottom >= neededHeight) {
          top = anchorRect.bottom + offset;
          actualPlacement = "bottom";
        } else {
          if (spaceTop >= spaceBottom) {
            top = anchorRect.top - offset - modalHeight;
            actualPlacement = "top";
          } else {
            top = anchorRect.bottom + offset;
            actualPlacement = "bottom";
          }
        }
      } else {
        // placement === "bottom"
        if (spaceBottom >= neededHeight) {
          top = anchorRect.bottom + offset;
          actualPlacement = "bottom";
        } else if (spaceTop >= neededHeight) {
          top = anchorRect.top - offset - modalHeight;
          actualPlacement = "top";
        } else {
          if (spaceBottom >= spaceTop) {
            top = anchorRect.bottom + offset;
            actualPlacement = "bottom";
          } else {
            top = anchorRect.top - offset - modalHeight;
            actualPlacement = "top";
          }
        }
      }

      // Clamp top to viewport bounds
      const maxTop = Math.max(crossOffset, viewportHeight - crossOffset - modalHeight);
      top = clamp(top, crossOffset, maxTop);

      // Horizontal offset: Trigger element's horizontal center aligns with modal's horizontal center
      const triggerCenterX = anchorRect.left + anchorRect.width / 2;
      const desiredLeft = triggerCenterX - modalWidth / 2;
      const maxLeft = Math.max(crossOffset, viewportWidth - crossOffset - modalWidth);
      left = clamp(desiredLeft, crossOffset, maxLeft);
    }

    return {
      left: Math.round(left),
      top: Math.round(top),
      actualPlacement,
    };
  }, [anchor, containerRef, crossOffset, isAnchored, offset, placement, triggerElement]);

  const updatePosition = useCallback(() => {
    const next = calculatePosition();
    setPosition((prev) => {
      if (!next && !prev) return prev;
      if (
        next &&
        prev &&
        next.left === prev.left &&
        next.top === prev.top &&
        next.actualPlacement === prev.actualPlacement
      ) {
        return prev;
      }
      return next;
    });
  }, [calculatePosition]);

  useLayoutEffect(() => {
    if (!isOpen || !isAnchored) {
      setPosition(null);
      return;
    }
    updatePosition();
  }, [isOpen, isAnchored, updatePosition]);

  useEffect(() => {
    if (!isOpen || !isAnchored) return;

    window.addEventListener("resize", updatePosition, { passive: true });
    window.addEventListener("scroll", updatePosition, { passive: true, capture: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updatePosition();
      });
      const container = containerRef.current;
      if (container) {
        resizeObserver.observe(container);
        const dialog =
          container.querySelector<HTMLElement>('[data-slot="modal-dialog"]') ??
          (container.firstElementChild as HTMLElement | null);
        if (dialog && dialog !== container) {
          resizeObserver.observe(dialog);
        }
      }
    }

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      resizeObserver?.disconnect();
    };
  }, [isOpen, isAnchored, updatePosition, containerRef]);

  if (!isAnchored) {
    return {
      style: undefined,
      actualPlacement: placement,
      isPositioned: true,
    };
  }

  const isPositioned = position !== null;

  return {
    style: {
      position: "fixed",
      left: position ? `${position.left}px` : 0,
      top: position ? `${position.top}px` : 0,
      visibility: isPositioned ? "visible" : "hidden",
      margin: 0,
      padding: 0,
      height: "fit-content",
      width: "fit-content",
      boxSizing: "border-box",
    },
    actualPlacement: position?.actualPlacement ?? placement,
    isPositioned,
  };
}
