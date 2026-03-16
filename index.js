import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { getUpcomingEvents, searchEvents, getEventsByDateRange, findOrganiser } from './tools.js';

// ─── Tool definitions ─────────────────────────────────────────────────────────

const FILTER_SCHEMA = {
  filter_type: {
    type: 'string',
    enum: ['city', 'region', 'organiser'],
    description: '"city" for municipality (e.g. "Turku"), "region" for maakunta (e.g. "Varsinais-Suomi"), "organiser" for a named organisation.',
  },
  filter_name: {
    type: 'string',
    description: 'Human-readable name matching the selected filter_type.',
  },
};

// ─── Server factory ───────────────────────────────────────────────────────────

function createMcpServer() {
  const server = new Server(
    { name: 'vihrea-tapahtumat', version: '1.1.0' },
    {
      capabilities: { tools: {} },
      instructions:
        'This server provides access to the Green Party (Vihreät) event calendar for Finland. ' +
        'Use these tools whenever the user asks about Green Party events, political meetings, ' +
        'party gatherings, election campaigning, or Vihreät activities — even if they just say ' +
        '"what\'s happening" or "any events soon". Always ask the user which city, region, or ' +
        'organiser to filter by if they have not specified one.',
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
      {
        name: 'get_upcoming_events',
        description:
          'Fetch upcoming events from the Vihreät Tapahtumat calendar, filtered by city, region, or organiser.',
        inputSchema: {
          type: 'object',
          properties: {
            ...FILTER_SCHEMA,
            days_ahead: {
              type: 'number',
              description: 'How many days into the future to look. Default: 14.',
              default: 14,
            },
          },
          required: ['filter_type', 'filter_name'],
        },
      },
      {
        name: 'search_events',
        description:
          'Search events by keyword (case-insensitive) in title or description, filtered by city, region, or organiser.',
        inputSchema: {
          type: 'object',
          properties: {
            ...FILTER_SCHEMA,
            keyword: {
              type: 'string',
              description: 'Keyword to match against event title and description.',
            },
            days_ahead: {
              type: 'number',
              description: 'Search window in days from today. Default: 60.',
              default: 60,
            },
          },
          required: ['filter_type', 'filter_name', 'keyword'],
        },
      },
      {
        name: 'get_events_by_date_range',
        description:
          'Fetch events within a specific date range, filtered by city, region, or organiser.',
        inputSchema: {
          type: 'object',
          properties: {
            ...FILTER_SCHEMA,
            start_date: {
              type: 'string',
              description: 'Start date in ISO 8601 format, e.g. "2026-04-01".',
            },
            end_date: {
              type: 'string',
              description: 'End date in ISO 8601 format, e.g. "2026-04-30".',
            },
          },
          required: ['filter_type', 'filter_name', 'start_date', 'end_date'],
        },
      },
      {
        name: 'find_organiser',
        description: 'Search for organiser names. Use this to find the correct name before filtering by organiser.',
        inputSchema: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'Partial or full organiser name to search for.',
            },
          },
          required: ['name'],
        },
      },
    ],
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    let result;
    try {
      switch (name) {
        case 'get_upcoming_events':
          result = await getUpcomingEvents(args);
          break;
        case 'search_events':
          result = await searchEvents(args);
          break;
        case 'get_events_by_date_range':
          result = await getEventsByDateRange(args);
          break;
        case 'find_organiser':
          result = await findOrganiser(args);
          break;
        default:
          result = `Unknown tool: ${name}`;
      }
    } catch (err) {
      result = `Unexpected error in ${name}: ${err.message}`;
    }

    return {
      content: [
        {
          type: 'text',
          text: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
        },
      ],
    };
  });

  return server;
}

// ─── Start ────────────────────────────────────────────────────────────────────

if (process.argv.includes('--http')) {
  // HTTP mode — for remote deployment and "add custom connector" in Claude.ai
  const { createMcpExpressApp } = await import('@modelcontextprotocol/sdk/server/express.js');
  const { StreamableHTTPServerTransport } = await import('@modelcontextprotocol/sdk/server/streamableHttp.js');

  const app = createMcpExpressApp({ host: '0.0.0.0' });

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.post('/mcp', async (req, res) => {
    const server = createMcpServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
    res.on('close', () => { transport.close(); server.close(); });
  });

  const port = process.env.PORT || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.error(`MCP HTTP server listening on http://localhost:${port}/mcp`);
  });
} else {
  // stdio mode — for Claude Desktop
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
