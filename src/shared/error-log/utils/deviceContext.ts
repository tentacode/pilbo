import { nativeApplicationVersion, nativeBuildVersion } from "expo-application";
import * as Device from "expo-device";

import { IS_DEV_VARIANT } from "@/config/appVariant";

import { SYSTEM_NAME } from "./systemName";

export type DeviceContext = {
  version: string | null;
  build: string | null;
  variant: "dev" | "prod";
  system: string;
  model: string | null;
};

export function getDeviceContext(): DeviceContext {
  return {
    version: nativeApplicationVersion,
    build: nativeBuildVersion,
    variant: IS_DEV_VARIANT ? "dev" : "prod",
    system: [SYSTEM_NAME, Device.osVersion].filter(Boolean).join(" "),
    model: Device.modelName,
  };
}
