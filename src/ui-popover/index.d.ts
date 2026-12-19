import { HorizontalPosition, VerticalPosition } from './index.common';
import { Color, View } from '@nativescript/core';
export * from './index.common';

export interface PopoverOptions {
    anchor: View;
    /** A point of the anchor, in dips from its top left: the popover points at it instead of at the whole anchor view */
    point?: { x: number; y: number };
    vertPos?: VerticalPosition; // Android
    horizPos?: HorizontalPosition; // Android
    x?: number;
    y?: number;
    fitInScreen?: boolean; // Android
    outsideTouchable?: boolean;
    focusable?: boolean; // Android
    transparent?: boolean; // iOS
    backgroundColor?: Color | string; // iOS
    canOverlapSourceViewRect?: boolean; // iOS
    passthroughViews?: View[]; // iOS
    context?: any;
    hideArrow?: boolean; // iOS
    /** iOS, default true: the content is not inset by the safe area (it sets `iosIgnoreSafeArea` on the view) */
    ignoreSafeArea?: boolean;
    onDismiss?: Function;
}
export function showPopover(view: View, options: PopoverOptions): { android: any; ios: any; close: () => void };
