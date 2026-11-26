import type { ReactNode } from "react";

import { ErrorScreen } from "@/shared/error-handling/ErrorScreen";

import { useFatalError } from "../hooks/useFatalError";

type FatalErrorGateProps = {
  children: ReactNode;
};

export function FatalErrorGate({ children }: FatalErrorGateProps) {
  const fatalError = useFatalError();
  return fatalError ? <ErrorScreen details={fatalError.message} /> : children;
}
