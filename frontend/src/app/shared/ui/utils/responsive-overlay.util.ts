import { BreakpointObserver } from "@angular/cdk/layout";
import { ConnectedPosition, Overlay, OverlayConfig, OverlayRef } from "@angular/cdk/overlay";
import { ElementRef } from "@angular/core";

export const MOBILE_OVERLAY_BREAKPOINT = "(max-width: 767.98px)";

const DEFAULT_CONNECTED_POSITIONS: ConnectedPosition[] = [
  { originX: "start", originY: "bottom", overlayX: "start", overlayY: "top", offsetY: 6 },
  { originX: "start", originY: "top", overlayX: "start", overlayY: "bottom", offsetY: -6 },
  { originX: "end", originY: "bottom", overlayX: "end", overlayY: "top", offsetY: 6 },
  { originX: "end", originY: "top", overlayX: "end", overlayY: "bottom", offsetY: -6 },
];

export interface IResponsiveOverlayOptions {
  matchTriggerWidth?: boolean;
  desktopMinWidth?: number;
}

export function isMobileViewport(breakpointObserver: BreakpointObserver): boolean {
  return breakpointObserver.isMatched(MOBILE_OVERLAY_BREAKPOINT);
}

export function createResponsiveOverlay(
  overlay: Overlay,
  breakpointObserver: BreakpointObserver,
  origin: ElementRef<HTMLElement>,
  options: IResponsiveOverlayOptions = {}
): { overlayRef: OverlayRef; isMobile: boolean } {
  const isMobile = isMobileViewport(breakpointObserver);
  const triggerWidth = origin.nativeElement.getBoundingClientRect().width;

  const config: OverlayConfig = isMobile
    ? {
        hasBackdrop: true,
        backdropClass: "oneiros-overlay-backdrop",
        scrollStrategy: overlay.scrollStrategies.block(),
        positionStrategy: overlay.position().global().centerHorizontally().bottom("0"),
        width: "100%",
        maxWidth: "32rem",
      }
    : {
        hasBackdrop: true,
        backdropClass: "oneiros-overlay-backdrop-transparent",
        scrollStrategy: overlay.scrollStrategies.reposition(),
        positionStrategy: overlay
          .position()
          .flexibleConnectedTo(origin)
          .withPositions(DEFAULT_CONNECTED_POSITIONS)
          .withPush(true),
        width: options.matchTriggerWidth && triggerWidth > 0 ? triggerWidth : undefined,
        minWidth: options.desktopMinWidth,
      };

  return {
    overlayRef: overlay.create(config),
    isMobile,
  };
}
