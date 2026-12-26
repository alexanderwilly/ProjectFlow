import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/** An error whose message is safe and useful to show to the AI and its user. */
export class UserFacingError extends Error {}

export const projectId = z.uuid().describe("Project id, from list_projects");

export const paging = {
  limit: z.number().int().min(1).max(100).default(50).describe("How many items to return"),
  offset: z.number().int().min(0).default(0).describe("How many items to skip; use next_offset from the previous page"),
};

export function page<T>(items: T[], { limit, offset }: { limit: number; offset: number }) {
  const next = offset + limit;
  return {
    total: items.length,
    next_offset: next < items.length ? next : null,
    items: items.slice(offset, next),
  };
}

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });

/** Registers one read-only tool; `run` returns the data to send as JSON. */
export function readTool<Shape extends z.ZodRawShape>(
  server: McpServer,
  name: string,
  config: { title: string; description: string; input: Shape },
  run: (args: z.output<z.ZodObject<Shape>>) => Promise<unknown>
): void {
  server.registerTool(
    name,
    {
      title: config.title,
      description: config.description,
      inputSchema: z.object(config.input),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async (args: any) => {
      try {
        return text(JSON.stringify(await run(args), null, 1));
      } catch (error: any) {
        if (error instanceof UserFacingError) return { ...text(error.message), isError: true };
        // Database wording goes to the log, not into the answer.
        console.error(`[${name}]`, error?.message || error);
        const down = /ECONNREFUSED|ENOTFOUND|ETIMEDOUT/.test(`${error?.code} ${error?.message}`);
        return {
          ...text(down ? "The ProjectFlow database is not reachable. Start MySQL and try again." : "ProjectFlow could not read this data."),
          isError: true,
        };
      }
    }
  );
}
