'use client';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { useIsoLayoutEffect } from '@base-ui/utils/useIsoLayoutEffect';
import { useMergedRefs } from '@base-ui/utils/useMergedRefs';
import { useRefWithInit } from '@base-ui/utils/useRefWithInit';
import { cva } from 'class-variance-authority';
import { cn } from 'cn';
import * as React from 'react';

import { useDirection } from '@/components/ui/direction';

const ROOT_NAME = 'Timeline';
const ITEM_NAME = 'TimelineItem';
const DOT_NAME = 'TimelineDot';
const CONNECTOR_NAME = 'TimelineConnector';
const CONTENT_NAME = 'TimelineContent';

function getItemStatus(itemIndex, activeIndex) {
  if (activeIndex === undefined) return 'pending';
  if (itemIndex < activeIndex) return 'completed';
  if (itemIndex === activeIndex) return 'active';
  return 'pending';
}

function getSortedEntries(entries) {
  return entries.sort((a, b) => {
    const elementA = a[1].current;
    const elementB = b[1].current;
    if (!elementA || !elementB) return 0;
    const position = elementA.compareDocumentPosition(elementB);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

function useStore(selector) {
  const store = React.useContext(StoreContext);
  if (!store) {
    throw new Error(`\`useStore\` must be used within \`${ROOT_NAME}\``);
  }

  const getSnapshot = React.useCallback(() => selector(store), [store, selector]);

  return React.useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

const StoreContext = React.createContext(null);

function useStoreContext(consumerName) {
  const context = React.useContext(StoreContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

const TimelineContext = React.createContext(null);

function useTimelineContext(consumerName) {
  const context = React.useContext(TimelineContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ROOT_NAME}\``);
  }
  return context;
}

const timelineVariants = cva(
  'relative flex [--timeline-connector-thickness:0.125rem] [--timeline-dot-size:0.875rem]',
  {
    variants: {
      orientation: {
        vertical: 'flex-col',
        horizontal: 'flex-row items-start',
      },
      variant: {
        default: '',
        alternate: '',
      },
    },
    compoundVariants: [
      {
        orientation: 'vertical',
        variant: 'default',
        class: 'gap-6',
      },
      {
        orientation: 'horizontal',
        variant: 'default',
        class: 'gap-8',
      },
      {
        orientation: 'vertical',
        variant: 'alternate',
        class: 'relative w-full gap-3',
      },
      {
        orientation: 'horizontal',
        variant: 'alternate',
        class: 'items-center gap-4',
      },
    ],
    defaultVariants: {
      orientation: 'vertical',
      variant: 'default',
    },
  },
);

function Timeline(props) {
  const {
    orientation = 'vertical',
    variant = 'default',
    dir: dirProp,
    activeIndex,
    render,
    className,
    ...rootProps
  } = props;

  const contextDir = useDirection();
  const dir = dirProp ?? contextDir;

  const listenersRef = useRefWithInit(() => new Set());
  const stateRef = useRefWithInit(() => ({
    items: new Map(),
  }));

  const store = React.useMemo(() => {
    const store = {
      subscribe: (cb) => {
        listenersRef.current.add(cb);
        return () => listenersRef.current.delete(cb);
      },
      getState: () => stateRef.current,
      notify: () => {
        for (const cb of listenersRef.current) {
          cb();
        }
      },
      onItemRegister: (id, ref) => {
        stateRef.current.items.set(id, ref);
        store.notify();
      },
      onItemUnregister: (id) => {
        stateRef.current.items.delete(id);
        store.notify();
      },
      getNextItemStatus: (id, activeIndex) => {
        const entries = Array.from(stateRef.current.items.entries());
        const sortedEntries = getSortedEntries(entries);

        const currentIndex = sortedEntries.findIndex(([key]) => key === id);
        if (currentIndex === -1 || currentIndex === sortedEntries.length - 1) {
          return undefined;
        }

        const nextItemIndex = currentIndex + 1;
        return getItemStatus(nextItemIndex, activeIndex);
      },
      getItemIndex: (id) => {
        const entries = Array.from(stateRef.current.items.entries());
        const sortedEntries = getSortedEntries(entries);
        return sortedEntries.findIndex(([key]) => key === id);
      },
    };

    return store;
  }, [listenersRef, stateRef]);

  const contextValue = React.useMemo(
    () => ({
      dir,
      orientation,
      variant,
      activeIndex,
    }),
    [dir, orientation, variant, activeIndex],
  );

  const element = useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        role: 'list',
        'aria-orientation': orientation,
        dir,
        className: cn(timelineVariants({ orientation, variant, className })),
      },
      rootProps,
    ),
    render,
    state: {
      slot: 'timeline',
      orientation,
      variant,
    },
  });

  return (
    <StoreContext.Provider value={store}>
      <TimelineContext.Provider value={contextValue}>{element}</TimelineContext.Provider>
    </StoreContext.Provider>
  );
}

const TimelineItemContext = React.createContext(null);

function useTimelineItemContext(consumerName) {
  const context = React.useContext(TimelineItemContext);
  if (!context) {
    throw new Error(`\`${consumerName}\` must be used within \`${ITEM_NAME}\``);
  }
  return context;
}

const timelineItemVariants = cva('relative flex', {
  variants: {
    orientation: {
      vertical: '',
      horizontal: '',
    },
    variant: {
      default: '',
      alternate: '',
    },
    isAlternateRight: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      orientation: 'vertical',
      variant: 'default',
      class: 'gap-3 pb-8 last:pb-0',
    },
    {
      orientation: 'horizontal',
      variant: 'default',
      class: 'flex-col gap-3',
    },
    {
      orientation: 'vertical',
      variant: 'alternate',
      isAlternateRight: false,
      class: 'w-1/2 gap-3 pr-6 pb-12 last:pb-0',
    },
    {
      orientation: 'vertical',
      variant: 'alternate',
      isAlternateRight: true,
      class: 'ml-auto w-1/2 flex-row-reverse gap-3 pb-12 pl-6 last:pb-0',
    },
    {
      orientation: 'horizontal',
      variant: 'alternate',
      class: 'grid min-w-0 grid-rows-[1fr_auto_1fr] gap-3',
    },
  ],
  defaultVariants: {
    orientation: 'vertical',
    variant: 'default',
    isAlternateRight: false,
  },
});

function TimelineItem(props) {
  const { render, className, id, ref, ...itemProps } = props;

  const { dir, orientation, variant, activeIndex } = useTimelineContext(ITEM_NAME);
  const store = useStoreContext(ITEM_NAME);

  const instanceId = React.useId();
  const itemId = id ?? instanceId;
  const itemRef = React.useRef(null);
  const composedRef = useMergedRefs(ref, itemRef);

  const itemIndex = useStore((state) => state.getItemIndex(itemId));

  const status = React.useMemo(() => {
    return getItemStatus(itemIndex, activeIndex);
  }, [activeIndex, itemIndex]);

  useIsoLayoutEffect(() => {
    store.onItemRegister(itemId, itemRef);
    return () => {
      store.onItemUnregister(itemId);
    };
  }, [itemId, store]);

  const isAlternateRight = variant === 'alternate' && itemIndex % 2 === 1;

  const itemContextValue = React.useMemo(
    () => ({ id: itemId, status, isAlternateRight }),
    [itemId, status, isAlternateRight],
  );

  const element = useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        role: 'listitem',
        'aria-current': status === 'active' ? 'step' : undefined,
        id: itemId,
        dir,
        ref: composedRef,
        className: cn(
          timelineItemVariants({
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      itemProps,
    ),
    render,
    state: {
      slot: 'timeline-item',
      status,
      orientation,
      ...(isAlternateRight && { 'alternate-right': '' }),
    },
  });

  return (
    <TimelineItemContext.Provider value={itemContextValue}>{element}</TimelineItemContext.Provider>
  );
}

const timelineContentVariants = cva('flex-1', {
  variants: {
    orientation: {
      vertical: '',
      horizontal: '',
    },
    variant: {
      default: '',
      alternate: '',
    },
    isAlternateRight: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      variant: 'alternate',
      orientation: 'vertical',
      isAlternateRight: false,
      class: 'text-right',
    },
    {
      variant: 'alternate',
      orientation: 'horizontal',
      isAlternateRight: false,
      class: 'row-start-3 pt-2',
    },
    {
      variant: 'alternate',
      orientation: 'horizontal',
      isAlternateRight: true,
      class: 'row-start-1 pb-2',
    },
  ],
  defaultVariants: {
    orientation: 'vertical',
    variant: 'default',
    isAlternateRight: false,
  },
});

function TimelineContent(props) {
  const { render, className, ...contentProps } = props;

  const { variant, orientation } = useTimelineContext(CONTENT_NAME);
  const { status, isAlternateRight } = useTimelineItemContext(CONTENT_NAME);

  return useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn(
          timelineContentVariants({
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      contentProps,
    ),
    render,
    state: {
      slot: 'timeline-content',
      status,
    },
  });
}

const timelineDotVariants = cva(
  'relative z-10 flex size-(--timeline-dot-size) shrink-0 items-center justify-center rounded-full border-2 bg-background',
  {
    variants: {
      status: {
        completed: 'border-primary',
        active: 'border-primary',
        pending: 'border-border',
      },
      orientation: {
        vertical: '',
        horizontal: '',
      },
      variant: {
        default: '',
        alternate: '',
      },
      isAlternateRight: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'alternate',
        orientation: 'vertical',
        isAlternateRight: false,
        class:
          'absolute -right-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] bg-background',
      },
      {
        variant: 'alternate',
        orientation: 'vertical',
        isAlternateRight: true,
        class:
          'absolute -left-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] bg-background',
      },
      {
        variant: 'alternate',
        orientation: 'horizontal',
        class: 'row-start-2 bg-background',
      },
      {
        variant: 'alternate',
        status: 'completed',
        class: 'bg-background',
      },
      {
        variant: 'alternate',
        status: 'active',
        class: 'bg-background',
      },
    ],
    defaultVariants: {
      status: 'pending',
      orientation: 'vertical',
      variant: 'default',
      isAlternateRight: false,
    },
  },
);

function TimelineDot(props) {
  const { render, className, ...dotProps } = props;

  const { orientation, variant } = useTimelineContext(DOT_NAME);
  const { status, isAlternateRight } = useTimelineItemContext(DOT_NAME);

  return useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn(
          timelineDotVariants({
            status,
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      dotProps,
    ),
    render,
    state: {
      slot: 'timeline-dot',
      status,
      orientation,
    },
  });
}

const timelineConnectorVariants = cva('absolute z-0', {
  variants: {
    isCompleted: {
      true: 'bg-primary',
      false: 'bg-border',
    },
    orientation: {
      vertical: '',
      horizontal: '',
    },
    variant: {
      default: '',
      alternate: '',
    },
    isAlternateRight: {
      true: '',
      false: '',
    },
  },
  compoundVariants: [
    {
      orientation: 'vertical',
      variant: 'default',
      class:
        'start-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] top-3 h-[calc(100%+0.5rem)] w-[var(--timeline-connector-thickness)]',
    },
    {
      orientation: 'horizontal',
      variant: 'default',
      class:
        'start-3 top-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] h-[var(--timeline-connector-thickness)] w-[calc(100%+0.5rem)]',
    },
    {
      orientation: 'vertical',
      variant: 'alternate',
      isAlternateRight: false,
      class:
        'top-2 -right-[calc(var(--timeline-connector-thickness)/2)] h-full w-[var(--timeline-connector-thickness)]',
    },
    {
      orientation: 'vertical',
      variant: 'alternate',
      isAlternateRight: true,
      class:
        'top-2 -left-[calc(var(--timeline-connector-thickness)/2)] h-full w-[var(--timeline-connector-thickness)]',
    },
    {
      orientation: 'horizontal',
      variant: 'alternate',
      class:
        'top-[calc(var(--timeline-dot-size)/2-var(--timeline-connector-thickness)/2)] left-3 row-start-2 h-[var(--timeline-connector-thickness)] w-[calc(100%+0.5rem)]',
    },
  ],
  defaultVariants: {
    isCompleted: false,
    orientation: 'vertical',
    variant: 'default',
    isAlternateRight: false,
  },
});

function TimelineConnector(props) {
  const { render, forceMount, className, ...connectorProps } = props;

  const { orientation, variant, activeIndex } = useTimelineContext(CONNECTOR_NAME);
  const { id, status, isAlternateRight } = useTimelineItemContext(CONNECTOR_NAME);

  const nextItemStatus = useStore((state) => state.getNextItemStatus(id, activeIndex));

  const isLastItem = nextItemStatus === undefined;
  const isConnectorCompleted = nextItemStatus === 'completed' || nextItemStatus === 'active';

  const element = useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        'aria-hidden': 'true',
        className: cn(
          timelineConnectorVariants({
            isCompleted: isConnectorCompleted,
            orientation,
            variant,
            isAlternateRight,
            className,
          }),
        ),
      },
      connectorProps,
    ),
    render,
    state: {
      slot: 'timeline-connector',
      ...(isConnectorCompleted && { completed: '' }),
      status,
      orientation,
    },
  });

  if (!forceMount && isLastItem) return null;

  return element;
}

function TimelineHeader(props) {
  const { render, className, ...headerProps } = props;

  return useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn('flex flex-col gap-1', className),
      },
      headerProps,
    ),
    render,
    state: {
      slot: 'timeline-header',
    },
  });
}

function TimelineTitle(props) {
  const { render, className, ...titleProps } = props;

  return useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn('text-base font-medium font-heading', className),
      },
      titleProps,
    ),
    render,
    state: {
      slot: 'timeline-title',
    },
  });
}

function TimelineDescription(props) {
  const { render, className, ...descriptionProps } = props;

  return useRender({
    defaultTagName: 'div',
    props: mergeProps(
      {
        className: cn('text-sm text-muted-foreground', className),
      },
      descriptionProps,
    ),
    render,
    state: {
      slot: 'timeline-description',
    },
  });
}

function TimelineTime(props) {
  const { render, className, ...timeProps } = props;

  return useRender({
    defaultTagName: 'time',
    props: mergeProps(
      {
        className: cn('text-xs text-muted-foreground', className),
      },
      timeProps,
    ),
    render,
    state: {
      slot: 'timeline-time',
    },
  });
}

export {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDescription,
  TimelineDot,
  TimelineHeader,
  TimelineItem,
  TimelineTime,
  TimelineTitle,
};
