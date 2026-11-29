import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";

import { useIntakeDraft } from "./useIntakeDraft";

// The first step guards the whole wizard: the last step releases that guard before leaving.
export function useWizardLeaving() {
  const navigation = useNavigation();
  const { allowClosing } = useIntakeDraft();
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    if (isLeaving) {
      navigation.getParent()?.goBack();
    }
  }, [navigation, isLeaving]);

  return () => {
    allowClosing();
    setIsLeaving(true);
  };
}
