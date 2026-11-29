import {
  createContext,
  type ReactNode,
  type Ref,
  useCallback,
  useContext,
  useImperativeHandle,
  useRef,
} from "react";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  View,
} from "react-native";

import { spacing } from "../tokens";
import { useReduceMotion } from "./useReduceMotion";

type Reveal = (view: View) => void;

const ScrollRevealContext = createContext<Reveal | null>(null);

// Scrolls just enough so that a view, such as an expanded calendar, is entirely visible.
export function useScrollReveal(scrollReference?: Ref<ScrollView | null>) {
  const reduceMotion = useReduceMotion();
  const scrollViewReference = useRef<ScrollView>(null);
  const offset = useRef(0);
  const visibleHeight = useRef(0);
  useImperativeHandle(scrollReference, () => scrollViewReference.current as ScrollView);

  const reveal = useCallback<Reveal>(
    (view) => {
      const scrollView = scrollViewReference.current;
      // getInnerViewRef exists at runtime but is missing from the ScrollView type definitions.
      const content = (
        scrollView as (ScrollView & { getInnerViewRef: () => View | null }) | null
      )?.getInnerViewRef();
      if (scrollView === null || content === null || content === undefined) {
        return;
      }
      view.measureLayout(content, (_x, top, _width, height) => {
        const bottom = top + height + spacing.large;
        if (bottom > offset.current + visibleHeight.current) {
          scrollView.scrollTo({
            y: Math.min(top - spacing.large, bottom - visibleHeight.current),
            animated: !reduceMotion,
          });
        }
      });
    },
    [reduceMotion],
  );

  return {
    reveal,
    scrollViewReference,
    scrollProps: {
      scrollEventThrottle: 16,
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = event.nativeEvent.contentOffset.y;
      },
      onLayout: (event: LayoutChangeEvent) => {
        visibleHeight.current = event.nativeEvent.layout.height;
      },
    },
  };
}

export function ScrollRevealProvider({
  reveal,
  children,
}: {
  reveal: Reveal;
  children: ReactNode;
}) {
  return <ScrollRevealContext.Provider value={reveal}>{children}</ScrollRevealContext.Provider>;
}

export function useRevealOnLayout() {
  const reveal = useContext(ScrollRevealContext);
  return useCallback(
    (event: LayoutChangeEvent) => {
      reveal?.(event.currentTarget as unknown as View);
    },
    [reveal],
  );
}
