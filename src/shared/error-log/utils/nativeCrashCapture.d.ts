export type NativeExitInfo = {
  reason: string;
  occurredAt: number | null;
  description: string | null;
  trace: string | null;
};

export declare function getLastExitInfo(): NativeExitInfo | null;
export declare function clearLastExitInfo(): void;
export declare function simulateUnexpectedExit(): void;
