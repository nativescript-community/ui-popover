package com.nativescript.popover;

import android.annotation.TargetApi;
import android.content.Context;
import android.graphics.Rect;
import android.os.Build;
import android.util.AttributeSet;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.PopupWindow;

import androidx.annotation.IntDef;
import androidx.annotation.NonNull;
import androidx.core.widget.PopupWindowCompat;

import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;

/**
 * @author kakajika
 * @since 2016/07/01
 * @contributor akylas
 * @since 2022/03/30
 */
public class RelativePopupWindow extends PopupWindow {

    @IntDef({
            VerticalPosition.CENTER,
            VerticalPosition.ABOVE,
            VerticalPosition.BELOW,
            VerticalPosition.ALIGN_TOP,
            VerticalPosition.ALIGN_BOTTOM,
    })
    @Retention(RetentionPolicy.SOURCE)
    public @interface VerticalPosition {
        int CENTER = 0;
        int ABOVE = 1;
        int BELOW = 2;
        int ALIGN_TOP = 3;
        int ALIGN_BOTTOM = 4;
    }

    @IntDef({
            HorizontalPosition.CENTER,
            HorizontalPosition.LEFT,
            HorizontalPosition.RIGHT,
            HorizontalPosition.ALIGN_LEFT,
            HorizontalPosition.ALIGN_RIGHT,
    })
    @Retention(RetentionPolicy.SOURCE)
    public @interface HorizontalPosition {
        int CENTER = 0;
        int LEFT = 1;
        int RIGHT = 2;
        int ALIGN_LEFT = 3;
        int ALIGN_RIGHT = 4;
    }

    private View anchor;
    private int rectLeft;
    private int rectTop;
    private int rectRight;
    private int rectBottom;
    private @VerticalPosition int vertPos;
    private @HorizontalPosition int horizPos;
    private int offsetX;
    private int offsetY;
    private boolean fitInScreen;
    private int shownWidth;
    private int shownHeight;

    public RelativePopupWindow(Context context) {
        super(context);
    }
    public RelativePopupWindow(View contentView, int width, int height, boolean focusable) {
        super(contentView, width, height, focusable);
    }

    /**
     * Show at relative position to anchor View with translation.
     * @param anchor Anchor View
     * @param vertPos Vertical Position Flag
     * @param horizPos Horizontal Position Flag
     * @param x Translation X
     * @param y Translation Y
     * @param fitInScreen Automatically fit in screen or not
     */
    public void showOnAnchor(
            @NonNull View anchor,
            @VerticalPosition int vertPos,
            @HorizontalPosition int horizPos,
            int x,
            int y,
            boolean fitInScreen
    ) {
        show(anchor, 0, 0, anchor.getWidth(), anchor.getHeight(), vertPos, horizPos, x, y, fitInScreen);
    }

    /**
     * Same as showOnAnchor, with a point of the anchor View as anchor.
     * @param pointX X of the point, in pixels from the left of the anchor View
     * @param pointY Y of the point, in pixels from the top of the anchor View
     */
    public void showOnPoint(
            @NonNull View anchor,
            int pointX,
            int pointY,
            @VerticalPosition int vertPos,
            @HorizontalPosition int horizPos,
            int x,
            int y,
            boolean fitInScreen
    ) {
        show(anchor, pointX, pointY, pointX, pointY, vertPos, horizPos, x, y, fitInScreen);
    }

    /** The anchor is a rectangle of the anchor View: its left, top, right and bottom in the View. */
    private void show(
            View anchor,
            int rectLeft,
            int rectTop,
            int rectRight,
            int rectBottom,
            @VerticalPosition int vertPos,
            @HorizontalPosition int horizPos,
            int x,
            int y,
            boolean fitInScreen
    ) {
        this.anchor = anchor;
        this.rectLeft = rectLeft;
        this.rectTop = rectTop;
        this.rectRight = rectRight;
        this.rectBottom = rectBottom;
        this.vertPos = vertPos;
        this.horizPos = horizPos;
        this.offsetX = x;
        this.offsetY = y;
        this.fitInScreen = fitInScreen;
        setClippingEnabled(fitInScreen);
        final View contentView = getContentView();
        final Rect windowRect = new Rect();
        contentView.getWindowVisibleDisplayFrame(windowRect);
        contentView.measure(
                makeDropDownMeasureSpec(getWidth(), windowRect.width()),
                makeDropDownMeasureSpec(getHeight(), windowRect.height())
        );
        shownWidth = contentView.getMeasuredWidth();
        shownHeight = contentView.getMeasuredHeight();
        final int[] position = computePosition();
        if (fitInScreen) {
            PopupWindowCompat.showAsDropDown(this, anchor, position[0], position[1], Gravity.NO_GRAVITY);
        } else {
            showAtLocation(anchor, Gravity.NO_GRAVITY, position[0], position[1]);
        }
        // the window wraps its content and follows it when it changes size: the position follows the window
        contentView.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            @Override
            public void onLayoutChange(View view, int left, int top, int right, int bottom, int oldLeft, int oldTop, int oldRight, int oldBottom) {
                final int width = right - left;
                final int height = bottom - top;
                if (isShowing() && (width != shownWidth || height != shownHeight)) {
                    shownWidth = width;
                    shownHeight = height;
                    final int[] newPosition = computePosition();
                    if (RelativePopupWindow.this.fitInScreen) {
                        update(RelativePopupWindow.this.anchor, newPosition[0], newPosition[1], -1, -1);
                    } else {
                        update(newPosition[0], newPosition[1], -1, -1);
                    }
                }
            }
        });
    }

    /** The offsets for showAsDropDown (from the bottom left of the anchor) or the location in the window, for the size of the content shown. */
    private int[] computePosition() {
        final Rect windowRect = new Rect();
        getContentView().getWindowVisibleDisplayFrame(windowRect);
        final int windowH = windowRect.height();
        final int anchorW = rectRight - rectLeft;
        final int anchorH = rectBottom - rectTop;
        final int[] anchorLocation = new int[2];
        anchor.getLocationInWindow(anchorLocation);
        final int anchorBottom = anchorLocation[1] + rectBottom;
        int x = offsetX;
        int y = offsetY;
        switch (vertPos) {
            case VerticalPosition.ABOVE:
                y -= shownHeight + anchorH;
                break;
            case VerticalPosition.ALIGN_BOTTOM:
                y -= shownHeight;
                break;
            case VerticalPosition.CENTER:
                y -= anchorH / 2 + shownHeight / 2;
                break;
            case VerticalPosition.ALIGN_TOP:
                y -= anchorH;
                break;
            case VerticalPosition.BELOW:
                // Default position.
                break;
        }
        switch (horizPos) {
            case HorizontalPosition.LEFT:
                x -= shownWidth;
                break;
            case HorizontalPosition.ALIGN_RIGHT:
                x -= shownWidth - anchorW;
                break;
            case HorizontalPosition.CENTER:
                x += anchorW / 2 - shownWidth / 2;
                break;
            case HorizontalPosition.ALIGN_LEFT:
                // Default position.
                break;
            case HorizontalPosition.RIGHT:
                x += anchorW;
                break;
        }
        if (fitInScreen) {
            if (y + anchorBottom < 0) {
                y = -anchorBottom;
            } else if (y + anchorBottom + shownHeight > windowH) {
                y = windowH - anchorBottom - shownHeight;
            }
            return new int[] { x + rectLeft, y + rectBottom - anchor.getHeight() };
        }
        return new int[] { x + anchorLocation[0] + rectLeft, y + anchorBottom };
    }

    private static int makeDropDownMeasureSpec(int measureSpec, int maxSize) {
        return View.MeasureSpec.makeMeasureSpec(
                getDropDownMeasureSpecSize(measureSpec, maxSize),
                getDropDownMeasureSpecMode(measureSpec)
        );
    }

    private static int getDropDownMeasureSpecSize(int measureSpec, int maxSize) {
        switch (measureSpec) {
            case ViewGroup.LayoutParams.MATCH_PARENT:
                return maxSize;
            default:
                return View.MeasureSpec.getSize(measureSpec);
        }
    }

    private static int getDropDownMeasureSpecMode(int measureSpec) {
        switch (measureSpec) {
            case ViewGroup.LayoutParams.WRAP_CONTENT:
                return View.MeasureSpec.UNSPECIFIED;
            default:
                return View.MeasureSpec.EXACTLY;
        }
    }
}
