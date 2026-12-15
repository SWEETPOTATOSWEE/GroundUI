// Single source for GroundUI physical springs. Keep stiffness / damping / mass in this order.
export const GROUNDUI_MOTION_TOKENS = {
  fade: {
    durationMs: 200,
    easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
  },
  spring: {
    dropletHeight: {type: "spring", stiffness: 300, damping: 20, mass: 0.8},  // Anchored popup height lead spring (trigger -> popup).
    dropletWidth:   {type: "spring", stiffness: 190, damping: 20, mass: 0.95}, // Anchored popup width spring (slightly trails height).
    dropletTrigger: {
      open:  {type: "spring", stiffness: 380, damping: 24, mass: 0.5}, // Trigger directional nudge spring when popup opens.
      close: {type: "spring", stiffness: 380, damping: 24, mass: 0.5}, // Trigger directional nudge spring when popup closes.
    },
    dynamicPress: {
      hover:   {type: "spring", stiffness: 500, damping: 15, mass: 0.4},  // Dynamic/mild hover grow.
      press:   {type: "spring", stiffness: 400, damping: 28, mass: 0.4},  // Dynamic press down.
      release: {type: "spring", stiffness: 320, damping: 20, mass: 0.35}, // Dynamic release rebound.
      return:  {type: "spring", stiffness: 500, damping: 32, mass: 0.4},  // Rest, cancel and mild press.
    },
    accordion: {
      open:      {type: "spring", stiffness: 340, damping: 28, mass: 0.7},
      close:     {type: "spring", stiffness: 380, damping: 32, mass: 0.7},
      indicator: {type: "spring", stiffness: 420, damping: 28, mass: 0.5},
    },
    toast: {
      enterY:      {type: "spring", stiffness: 500, damping: 26, mass: 0.7},
      enterHeight: {type: "spring", stiffness: 300, damping: 17, mass: 0.8},
      enterWidth:  {type: "spring", stiffness: 300, damping: 23, mass: 0.85},
      height:      {type: "spring", stiffness: 320, damping: 24, mass: 0.75},
      exit:        {type: "spring", stiffness: 380, damping: 30, mass: 0.7},
      stack:       {type: "spring", stiffness: 400, damping: 24, mass: 0.75},
    },
    tabsIndicator: {type: "spring", stiffness: 420, damping: 30, mass: 0.65},
    switchThumb:   {type: "spring", stiffness: 500, damping: 34, mass: 0.8},
    modal: {
      scaleEnter:         {type: "spring", stiffness: 360, damping: 28, mass: 0.75},
      scaleExit:          {type: "spring", stiffness: 420, damping: 32, mass: 0.65},
      triggerEnterHeight: {type: "spring", stiffness: 350, damping: 24, mass: 0.78},
      triggerEnterWidth:  {type: "spring", stiffness: 310, damping: 23, mass: 0.82},
      triggerExitHeight:  {type: "spring", stiffness: 420, damping: 32, mass: 0.68},
      triggerExitWidth:   {type: "spring", stiffness: 390, damping: 31, mass: 0.72},
      backdrop:           {type: "spring", stiffness: 340, damping: 32, mass: 0.7},
    },
    drawer: {
      open:     {type: "spring", stiffness: 340, damping: 30, mass: 0.8},
      close:    {type: "spring", stiffness: 380, damping: 34, mass: 0.75},
      backdrop: {type: "spring", stiffness: 340, damping: 32, mass: 0.7},
    },
  },
  toast: {
    enterOffsetPx: 100,
    enterHeightDeltaPx: 100,
    enterWidthDeltaPx: 390,
    enterHeightDelayMs: 20,
    enterWidthDelayMs: 115,
    exitOffsetPx: 100,
    exitScale: 0.9,
  },
  modal: {
    initialScale: 1.08,
    exitScale: 1.04,
    blurPx: 12,
    triggerWidthDelayMs: 55,
    triggerExitWidthDelayMs: 25,
  },
  drawer: {
    blurPx: 12,
  },
  popup: {
    enterDurationMs: 160,
    exitDurationMs: 120,
    enterEasing: [0.16, 1, 0.3, 1] as const,
    exitEasing: [0.4, 0, 1, 1] as const,
    offsetPx: 6,
    initialScale: 0.96,
    exitScale: 0.97,
  },
  droplet: {
    entryPointerBlockMs: 100, // Ignore the opening press's initial release, then allow input.
    triggerContentHoldEnd: 0.12, // Keep trigger inner content and color at 100% during initial expansion.
    triggerContentFadeOutEnd: 0.38, // Trigger inner content stays longer and fades out by 38% morph progress.
    triggerColorFadeOutEnd: 0.55, // Trigger surface color persists longer and blends into popup surface color by 55%.
    radiusMorphStart: 0.35, // Hold G2 Pill curvature through the first 35% of morph progress before morphing radius.
    radiusMorphExponent: 1.35, // Weight corner radius morphing toward the later half of the expansion.
    triggerNudge: {
      open: {
        distancePx: 10,        // Peak directional displacement (px) of trigger and surface when opening.
        startProgress: 0,     // Opening progress (0..1) where trigger starts moving in opening direction.
        returnProgress: 0.28, // Opening progress (0..1) where trigger returns to 0.
      },
      close: {
        distancePx: 10,        // Peak directional displacement (px) of trigger and surface when closing.
        startProgress: 0.8,   // Closing progress (0..1) where trigger starts moving in closing direction as popup collapses into it.
        returnProgress: 1, // Closing progress (0..1) where trigger returns to 0.
      },
    },
    popupContentFadeInStart: 0.25, // Popup inner content begins fading in after initial trigger expansion.
    popupContentFadeInSpan: 0.45,  // Popup inner content reaches full opacity across 25% -> 70% morph progress.
  },
} as const;
