'use client';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { useRefWithInit } from '@base-ui/utils/useRefWithInit';
import { cn } from 'cn';
import * as React from 'react';

const ROOT_NAME = 'QRCode';
const CANVAS_NAME = 'QRCodeCanvas';
const SVG_NAME = 'QRCodeSvg';
const IMAGE_NAME = 'QRCodeImage';
const SKELETON_NAME = 'QRCodeSkeleton';

const StoreContext = React.createContext(null);

function useStore(selector) {
  const store = React.useContext(StoreContext);
  if (!store) {
    throw new Error(`\`useQRCode\` must be used within \`${ROOT_NAME}\``);
  }

  const getSnapshot = React.useCallback(() => selector(store.getState()), [store, selector]);

  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

const QRCodeContext = React.createContext(null);

function useQRCodeContext(consumerName) {
  const context = React.useContext(QRCodeContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

function QRCode(props) {
  const {
    value,
    size = 200,
    level = 'M',
    margin = 1,
    quality = 0.92,
    backgroundColor = '#ffffff',
    foregroundColor = '#000000',
    onError,
    onGenerated,
    className,
    style,
    render,
    ...rootProps
  } = props;

  const canvasRef = React.useRef(null);

  const listenersRef = useRefWithInit(() => new Set());
  const stateRef = useRefWithInit(() => ({
    dataUrl: null,
    svgString: null,
    isGenerating: false,
    error: null,
    generationKey: '',
  }));

  const store = React.useMemo(() => {
    function notify() {
      for (const cb of listenersRef.current) {
        cb();
      }
    }

    return {
      subscribe: (cb) => {
        listenersRef.current.add(cb);
        return () => listenersRef.current.delete(cb);
      },
      getState: () => stateRef.current,
      setState: (key, value) => {
        if (Object.is(stateRef.current[key], value)) return;
        stateRef.current[key] = value;
        notify();
      },
      setStates: (updates) => {
        let hasChanged = false;

        for (const key of Object.keys(updates)) {
          const value = updates[key];
          if (value !== undefined && !Object.is(stateRef.current[key], value)) {
            Object.assign(stateRef.current, { [key]: value });
            hasChanged = true;
          }
        }

        if (hasChanged) {
          notify();
        }
      },
      notify,
    };
  }, [listenersRef, stateRef]);

  const canvasOpts = React.useMemo(
    () => ({
      errorCorrectionLevel: level,
      type: 'image/png',
      quality,
      margin,
      color: {
        dark: foregroundColor,
        light: backgroundColor,
      },
      width: size,
    }),
    [level, margin, foregroundColor, backgroundColor, size, quality],
  );

  const generationKey = React.useMemo(() => {
    if (!value) return '';

    return JSON.stringify({
      value,
      size,
      level,
      margin,
      quality,
      foregroundColor,
      backgroundColor,
    });
  }, [value, level, margin, foregroundColor, backgroundColor, size, quality]);

  const onQRCodeGenerate = React.useCallback(
    async (targetGenerationKey) => {
      if (!value || !targetGenerationKey) return;

      const currentState = store.getState();
      if (currentState.isGenerating || currentState.generationKey === targetGenerationKey) return;

      store.setStates({
        isGenerating: true,
        error: null,
      });

      try {
        const QRCode = (await import('qrcode')).default;

        let dataUrl = null;

        try {
          dataUrl = await QRCode.toDataURL(value, canvasOpts);
        } catch {
          dataUrl = null;
        }

        if (canvasRef.current) {
          await QRCode.toCanvas(canvasRef.current, value, canvasOpts);
        }

        const svgString = await QRCode.toString(value, {
          errorCorrectionLevel: canvasOpts.errorCorrectionLevel,
          margin: canvasOpts.margin,
          color: canvasOpts.color,
          width: canvasOpts.width,
          type: 'svg',
        });

        store.setStates({
          dataUrl,
          svgString,
          isGenerating: false,
          generationKey: targetGenerationKey,
        });

        onGenerated?.();
      } catch (error) {
        const parsedError =
          error instanceof Error ? error : new Error('Failed to generate QR code');
        store.setStates({
          error: parsedError,
          isGenerating: false,
        });
        onError?.(parsedError);
      }
    },
    [value, canvasOpts, store, onError, onGenerated],
  );

  const contextValue = React.useMemo(
    () => ({
      value,
      size,
      level,
      margin,
      backgroundColor,
      foregroundColor,
      canvasRef,
    }),
    [value, size, backgroundColor, foregroundColor, level, margin],
  );

  React.useLayoutEffect(() => {
    if (generationKey) {
      const rafId = requestAnimationFrame(() => {
        void onQRCodeGenerate(generationKey);
      });

      return () => cancelAnimationFrame(rafId);
    }
  }, [generationKey, onQRCodeGenerate]);

  const element = useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn('relative flex flex-col items-center gap-1.5', className),
        style: {
          '--qr-code-size': `${size}px`,
          ...style,
        },
      },
      rootProps,
    ),
    render,
    state: { slot: 'qr-code' },
  });

  return (
    <StoreContext.Provider value={store}>
      <QRCodeContext.Provider value={contextValue}>{element}</QRCodeContext.Provider>
    </StoreContext.Provider>
  );
}

function QRCodeCanvas({ render, className, ref, ...canvasProps }) {
  const context = useQRCodeContext(CANVAS_NAME);
  const generationKey = useStore((state) => state.generationKey);

  const composedRef = useMergedRefs(ref, context.canvasRef);

  return useRender({
    defaultTagName: 'canvas',
    props: mergeProps(
      {
        ref: composedRef,
        width: context.size,
        height: context.size,
        className: cn(
          'relative max-h-(--qr-code-size) max-w-(--qr-code-size)',
          !generationKey && 'invisible',
          className,
        ),
      },
      canvasProps,
    ),
    render,
    state: { slot: 'qr-code-canvas' },
  });
}

function QRCodeSvg({ render, className, style, ...svgProps }) {
  const context = useQRCodeContext(SVG_NAME);
  const svgString = useStore((state) => state.svgString);

  const element = useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn('relative max-h-(--qr-code-size) max-w-(--qr-code-size)', className),
        style: { width: context.size, height: context.size, ...style },
        dangerouslySetInnerHTML: svgString ? { __html: svgString } : undefined,
      },
      svgProps,
    ),
    render,
    state: { slot: 'qr-code-svg' },
  });

  if (!svgString) return null;

  return element;
}

function QRCodeImage({ alt = 'QR Code', render, className, ...imageProps }) {
  const context = useQRCodeContext(IMAGE_NAME);
  const dataUrl = useStore((state) => state.dataUrl);

  const element = useRender({
    defaultTagName: 'img',
    props: mergeProps(
      {
        src: dataUrl ?? undefined,
        alt,
        width: context.size,
        height: context.size,
        className: cn('relative max-h-(--qr-code-size) max-w-(--qr-code-size)', className),
      },
      imageProps,
    ),
    render,
    state: { slot: 'qr-code-image' },
  });

  if (!dataUrl) return null;

  return element;
}

function QRCodeDownload(props) {
  const {
    filename = 'qrcode',
    format = 'png',
    render,
    className,
    onClick: onClickProp,
    children,
    ...buttonProps
  } = props;

  const dataUrl = useStore((state) => state.dataUrl);
  const svgString = useStore((state) => state.svgString);

  const onClick = React.useCallback(
    (event) => {
      onClickProp?.(event);
      if (event.defaultPrevented) return;

      const link = document.createElement('a');

      if (format === 'png' && dataUrl) {
        link.href = dataUrl;
        link.download = `${filename}.png`;
      } else if (format === 'svg' && svgString) {
        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.svg`;
      } else {
        return;
      }

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (format === 'svg' && svgString) {
        URL.revokeObjectURL(link.href);
      }
    },
    [dataUrl, svgString, filename, format, onClickProp],
  );

  return useRender({
    defaultTagName: 'button',
    props: mergeProps(
      {
        type: 'button',
        className: cn('max-w-(--qr-code-size)', className),
        onClick,
        children: children ?? `Download ${format.toUpperCase()}`,
      },
      buttonProps,
    ),
    render,
    state: { slot: 'qr-code-download' },
  });
}

function QRCodeOverlay({ render, className, ...overlayProps }) {
  return useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn(
          'absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-background',
          className,
        ),
      },
      overlayProps,
    ),
    render,
    state: { slot: 'qr-code-overlay' },
  });
}

function QRCodeSkeleton({ render, className, style, ...skeletonProps }) {
  const context = useQRCodeContext(SKELETON_NAME);
  const dataUrl = useStore((state) => state.dataUrl);
  const svgString = useStore((state) => state.svgString);
  const generationKey = useStore((state) => state.generationKey);

  const isLoaded = dataUrl || svgString || generationKey;

  const element = useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn(
          'absolute max-h-(--qr-code-size) max-w-(--qr-code-size) animate-pulse bg-accent',
          className,
        ),
        style: {
          width: context.size,
          height: context.size,
          ...style,
        },
      },
      skeletonProps,
    ),
    render,
    state: { slot: 'qr-code-skeleton' },
  });

  if (isLoaded) return null;

  return element;
}

export {
  QRCode,
  QRCodeCanvas,
  QRCodeDownload,
  QRCodeImage,
  QRCodeOverlay,
  QRCodeSkeleton,
  QRCodeSvg,
  useStore as useQRCode,
};
