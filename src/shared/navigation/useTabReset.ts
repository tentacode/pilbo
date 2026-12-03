import { useNavigation } from "expo-router";
import { type ParamListBase, StackActions } from "expo-router/react-navigation";
import type { BottomTabNavigationProp } from "expo-router/tabs";
import { useEffect, useEffectEvent, useRef } from "react";
import type { ScrollView } from "react-native";

import { useReduceMotion } from "@/design-system/hooks/useReduceMotion";

import { type ResettableTab, useTabResetStore } from "./tabResetStore";

export function useTabReset(tab: ResettableTab, onReset?: () => void) {
  const scrollViewReference = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const reduceMotion = useReduceMotion();

  const scrollToTop = useEffectEvent(() => {
    scrollViewReference.current?.scrollTo({ y: 0, animated: !reduceMotion });
    onReset?.();
  });

  const reset = useEffectEvent(() => {
    if ((navigation.getState()?.index ?? 0) > 0) {
      navigation.dispatch(StackActions.popToTop());
    }
    scrollToTop();
  });

  useEffect(
    () =>
      useTabResetStore.subscribe(({ requestCounts }, previousState) => {
        if (requestCounts[tab] !== previousState.requestCounts[tab]) {
          reset();
        }
      }),
    [tab],
  );

  useEffect(() => {
    const tabNavigation = navigation.getParent<
      BottomTabNavigationProp<ParamListBase> | undefined
    >();
    if (tabNavigation === undefined) {
      return;
    }
    // The stack already pops to its first screen when its selected tab is pressed again.
    return tabNavigation.addListener("tabPress", () => {
      if (tabNavigation.isFocused()) {
        scrollToTop();
      }
    });
  }, [navigation]);

  return scrollViewReference;
}
