import { Application, Color, IOSHelper, Screen, Trace, Utils, View } from '@nativescript/core';
import { HorizontalPosition, PopoverOptions, VerticalPosition, _commonPopoverDismissed, _commonShowNativePopover } from '.';

export * from './index.common';

@NativeClass
class UIPopoverPresentationControllerDelegateImpl extends NSObject implements UIPopoverPresentationControllerDelegate {
    static ObjCProtocols = [UIPopoverPresentationControllerDelegate];
    private _options: any;

    static initWithOptions(options) {
        const delegate = new UIPopoverPresentationControllerDelegateImpl();
        delegate._options = options;
        return delegate;
    }

    adaptivePresentationStyleForPresentationControllerTraitCollection(controller: UIPresentationController, traitCollection): UIModalPresentationStyle {
        return UIModalPresentationStyle.None;
    }

    popoverPresentationControllerDidDismissPopover(popoverPresentationController: UIPopoverPresentationController): void {
        if (this._options.onDismiss) {
            this._options.onDismiss();
        }
    }

    popoverPresentationControllerShouldDismissPopover(popoverPresentationController: UIPopoverPresentationController): any {
        return this._options?.outsideTouchable;
    }
}

@NativeClass
class PopoverViewController extends UIViewController {
    public owner: WeakRef<View>;
    public nBackgroundColor: UIColor;
    public static initWithOwner(owner: WeakRef<View>): PopoverViewController {
        const controller = PopoverViewController.new() as PopoverViewController;
        controller.owner = owner;

        return controller;
    }
    loadView(): void {
        this.view = createUIViewAutoSizeUIViewAutoSize(this.owner.get(), this);
    }
    viewDidLoad(): void {
        super.viewDidLoad();
        this.owner.get()?.callLoaded();
        const size = this.view.systemLayoutSizeFittingSize(UILayoutFittingExpandedSize);
        this.preferredContentSize = size;
    }
    viewWillAppear(animated: boolean) {
        if (this.nBackgroundColor) {
            this.view.superview.backgroundColor = this.nBackgroundColor;
        }
        super.viewWillAppear(animated);
    }
}

@NativeClass
class UIViewAutoSizeUIViewAutoSize extends UIView {
    _view: WeakRef<View>;
    _controller: WeakRef<UIViewController>;
    systemLayoutSizeFittingSize(boundsSize: CGSize) {
        const view = this._view?.get();
        if (!view) {
            return CGSizeZero;
        }
        const widthSpec = Utils.layout.makeMeasureSpec(Math.max(Screen.mainScreen.widthPixels, Utils.layout.toDevicePixels(boundsSize.width)), Utils.layout.AT_MOST);
        const heighthSpec = Utils.layout.makeMeasureSpec(Math.max(Screen.mainScreen.widthPixels, Utils.layout.toDevicePixels(boundsSize.height)), Utils.layout.AT_MOST);
        const measuredSize = View.measureChild(null, view, widthSpec, heighthSpec);
        view.setMeasuredDimension(measuredSize.measuredWidth, measuredSize.measuredHeight);
        const size = CGSizeMake(Utils.layout.toDeviceIndependentPixels(measuredSize.measuredWidth), Utils.layout.toDeviceIndependentPixels(measuredSize.measuredHeight));
        return size;
    }
    layoutSubviews() {
        const view = this._view?.get();
        if (!view) {
            return;
        }
        // the content changed size (a section that opens): the popover follows it, then lays out again at its new size
        const controller = this._controller?.get();
        const fitted = this.systemLayoutSizeFittingSize(UILayoutFittingExpandedSize);
        if (controller && (Math.abs(fitted.width - controller.preferredContentSize.width) > 0.5 || Math.abs(fitted.height - controller.preferredContentSize.height) > 0.5)) {
            controller.preferredContentSize = fitted;
        }
        const size = this.frame.size;
        View.layoutChild(null, view, 0, 0, Utils.layout.toDevicePixels(size.width), Utils.layout.toDevicePixels(size.height));
    }
}

function createUIViewAutoSizeUIViewAutoSize(view: View, controller: UIViewController) {
    const self = UIViewAutoSizeUIViewAutoSize.new() as UIViewAutoSizeUIViewAutoSize;
    view._setupAsRootView({});
    view.parent = Application.getRootView();
    view._isAddedToNativeVisualTree = true;
    // view.callLoaded(); // will be called in viewDidLoad. doing it here would trigger requestLayout before
    // controller view is set and thus call loadView again
    self._view = new WeakRef(view);
    self._controller = new WeakRef(controller);
    self.addSubview(view.nativeViewProtected);
    (view.nativeViewProtected as UIView).autoresizingMask = UIViewAutoresizing.FlexibleWidth | UIViewAutoresizing.FlexibleHeight;
    return self;
}

export function showPopover(
    view: View,
    {
        anchor,
        vertPos = VerticalPosition.BELOW,
        horizPos = HorizontalPosition.CENTER,
        x = 0,
        y = 0,
        fitInScreen = true,
        transparent = false,
        onDismiss,
        outsideTouchable = true,
        backgroundColor,
        canOverlapSourceViewRect = false,
        passthroughViews = null,
        context = {},
        hideArrow = false,
        ignoreSafeArea = true,
        point
    }: PopoverOptions
) {
    _commonShowNativePopover(view);
    view.iosIgnoreSafeArea = ignoreSafeArea;
    let parentWithController = IOSHelper.getParentWithViewController(anchor);
    if (!parentWithController) {
        Trace.write(`Could not find parent with viewController for ${parent} while showing bottom sheet view.`, Trace.categories.ViewHierarchy, Trace.messageType.error);
        throw new Error('missing_parent_controller');
    }

    let parentController = parentWithController.viewController;
    // we loop to ensure we are showing from the top presented view controller
    while (parentController.presentedViewController) {
        parentController = parentController.presentedViewController;
        parentWithController = parentWithController['_modal'] || parentWithController;
    }
    const controller = PopoverViewController.initWithOwner(new WeakRef(view));
    controller['isPopOverController'] = true;
    view.viewController = controller;
    let result;
    function _onDismiss() {
        onDismiss?.(result);
        controller.popoverPresentationController.delegate = null;
        if (view && view.isLoaded) {
            view.callUnloaded();
        }
        _commonPopoverDismissed(view);
        view._isAddedToNativeVisualTree = false;
        view._tearDownUI();
        view.parent = null;
    }
    controller.modalPresentationStyle = UIModalPresentationStyle.Popover;
    if (!controller.popoverPresentationController.delegate) {
        controller.popoverPresentationController.delegate = UIPopoverPresentationControllerDelegateImpl.initWithOptions({
            outsideTouchable,
            onDismiss: _onDismiss
        });
    }
    //@ts-ignore
    controller.popoverPresentationController.passthroughViews = passthroughViews?.map((v) => v?.nativeViewProtected).filter((v) => !!v);
    controller.popoverPresentationController.canOverlapSourceViewRect = canOverlapSourceViewRect;
    if (transparent) {
        controller.nBackgroundColor = UIColor.clearColor;
    } else if (backgroundColor) {
        controller.nBackgroundColor = (backgroundColor instanceof Color ? backgroundColor : new Color(backgroundColor)).ios;
        // controller.popoverPresentationController.backgroundColor = backgroundColor.ios;
    } else if (view.style.backgroundColor) {
        controller.nBackgroundColor = view.style.backgroundColor.ios;
        controller.popoverPresentationController.backgroundColor = view.style.backgroundColor.ios;
    }
    const bounds = anchor.nativeViewProtected.bounds;
    const width = bounds.size.width;
    const height = bounds.size.height;
    const deltaX = 0;
    const deltaY = 0;
    if (hideArrow || transparent) {
        controller.popoverPresentationController.permittedArrowDirections = 0 as any;
        //     deltaX = Utils.layout.toDeviceIndependentPixels(x);
        //     switch (horizPos) {
        //         case HorizontalPosition.ALIGN_LEFT:
        //             deltaX -= width / 2;
        //             break;
        //         case HorizontalPosition.ALIGN_RIGHT:
        //             deltaX += width / 2;
        //             break;
        //     }
    }
    controller.popoverPresentationController.sourceView = anchor.nativeViewProtected;
    controller.popoverPresentationController.sourceRect = point ? CGRectMake(point.x, point.y, 0, 0) : CGRectOffset(bounds, Math.min(deltaX, width / 2), Math.min(deltaY, height / 2));

    parentWithController.viewController.presentModalViewControllerAnimated(controller, true);
    return {
        ios: controller,
        close: async (r) => {
            result = r;
            return new Promise<void>((resolve) => {
                parentController.dismissViewControllerAnimatedCompletion(true, () => {
                    _onDismiss();
                    resolve();
                });
            });
        }
    };
}
