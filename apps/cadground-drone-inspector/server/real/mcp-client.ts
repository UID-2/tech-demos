import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { resolve } from "node:path";

export type McpToolResult = {
  text: string;
  json: unknown;
  raw: unknown;
};

export class CadgroundMcpClient {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;

  constructor(
    private readonly options: {
      cliPath: string;
      dataDir: string;
      port: number;
      hubPort: number;
    },
  ) {}

  async connect(): Promise<void> {
    this.transport = new StdioClientTransport({
      command: "bun",
      args: [
        this.options.cliPath,
        "mcp",
        "--data-dir",
        this.options.dataDir,
        "--port",
        String(this.options.port),
        "--hub-port",
        String(this.options.hubPort),
      ],
      stderr: "pipe",
    });
    this.client = new Client({ name: "cadground-drone-inspector", version: "0.0.0" });
    await this.client.connect(this.transport);
  }

  async listTools(): Promise<string[]> {
    if (!this.client) throw new Error("MCP client is not connected.");
    const listed = await this.client.listTools();
    return listed.tools.map((tool) => tool.name);
  }

  async call(name: string, args: Record<string, unknown> = {}): Promise<McpToolResult> {
    if (!this.client) throw new Error("MCP client is not connected.");
    const raw = await this.client.callTool({ name, arguments: args });
    const content = Array.isArray((raw as { content?: unknown }).content)
      ? ((raw as { content: Array<{ type?: string; text?: string }> }).content ?? [])
      : [];
    const text = content
      .filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text)
      .join("\n");
    let json: unknown = (raw as { structuredContent?: unknown }).structuredContent ?? null;
    if (json == null && text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = { text };
      }
    }
    if ((raw as { isError?: boolean }).isError) {
      throw new Error(text || `CADground MCP tool ${name} failed.`);
    }
    return { text, json, raw };
  }

  async close(): Promise<void> {
    try {
      await this.client?.close();
    } catch {
      // ignore close races
    }
    this.client = null;
    this.transport = null;
  }
}

export function cadgroundCliPath(appRoot: string): string {
  return resolve(appRoot, "node_modules/cadground/src/local/cli.js");
}
