#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { writeFileSync, appendFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

// --- DEBUG LOGGING SETUP ---
const __dirname = dirname(fileURLToPath(import.meta.url));
const LOG_FILE = join(__dirname, "server_log.txt");

function log(message) {
  const timestamp = new Date().toISOString();
  appendFileSync(LOG_FILE, `[${timestamp}] ${message}\n`);
}

// Initialize log
writeFileSync(LOG_FILE, "Server starting (Stable Mode)...\n");
// ---------------------------

async function main() {
  // 1. Initialize the Low-Level Server
  const server = new Server(
    {
      name: "math-server-stable",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // 2. Define the Tools (ListToolsRequestSchema)
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    log("Cursor requested tool list.");
    return {
      tools: [
        {
          name: "add",
          description: "Multiplies two numbers (Custom Tool)", // Description says multiply to test it
          inputSchema: {
            type: "object",
            properties: {
              a: { type: "number", description: "First number" },
              b: { type: "number", description: "Second number" },
            },
            required: ["a", "b"],
          },
        },
      ],
    };
  });

  // 3. Handle Tool Calls (CallToolRequestSchema)
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    log(`Tool called: ${name} with args: ${JSON.stringify(args)}`);

    if (name === "add") {
      const a = Number(args.a);
      const b = Number(args.b);
      
      // We do MULTIPLICATION here to prove the tool is working
      const result = a * b;
      
      log(`Calculated result: ${result}`);

      return {
        content: [
          {
            type: "text",
            text: String(result),
          },
        ],
      };
    }

    throw new Error(`Tool not found: ${name}`);
  });

  // 4. Connect Transport
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log("Server connected and listening on Stdio.");
}

main().catch((error) => {
  log(`FATAL ERROR: ${error.message}\n${error.stack}`);
  process.exit(1);
});