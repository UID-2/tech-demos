export type ProgressUpdate = {
  progress: number;
  total: number;
  message: string;
};

export type CallContext = {
  timeoutMs?: number;
  onProgress?: (update: ProgressUpdate) => void;
};

export type ToolCallResult = {
  ok: boolean;
  isError: boolean;
  summary: string;
  data: unknown;
};

export interface ToolRunner {
  call(name: string, args: Record<string, unknown>, ctx?: CallContext): Promise<ToolCallResult>;
  close(): Promise<void>;
}
