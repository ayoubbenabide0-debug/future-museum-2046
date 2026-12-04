const { groq } = require('../config/groq');

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');

const {
    StreamableHTTPClientTransport
} = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

const MCP_URL = 'http://localhost:3000/mcp';

// FOUR MCP TOOLS
const tools = [
    {
        type: 'function',
        function: {
            name: 'get_museum_eras',
            description: 'Retrieve all museum eras from 2006 to 2046.',
            parameters: {
                type: 'object',
                properties: {},
                required: []
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'search_museum_milestones',
            description: 'Search museum milestones by year or keyword.',
            parameters: {
                type: 'object',
                properties: {
                    year: { type: 'integer' },
                    keyword: { type: 'string' }
                },
                required: []
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'get_green_skills',
            description: 'Retrieve green skills by level or keyword.',
            parameters: {
                type: 'object',
                properties: {
                    niveau: {
                        type: 'string',
                        enum: ['parfaite', 'extra']
                    },
                    keyword: { type: 'string' }
                },
                required: []
            }
        }
    },
    {
        type: 'function',
        function: {
            name: 'get_museum_timeline',
            description: 'Retrieve the complete museum timeline, including eras and milestones, sorted by year. Distinguish historical records from future projections.',
            parameters: {
                type: 'object',
                properties: {
                    start_year: { type: 'integer' },
                    end_year: { type: 'integer' }
                },
                required: []
            }
        }
    }
];

// MCP TOOL EXECUTION
async function executeMcpTool(toolName, args) {
    const client = new Client({
        name: 'future-museum-groq-client',
        version: '1.0.0'
    });

    const transport = new StreamableHTTPClientTransport(
        new URL(MCP_URL)
    );

    try {
        await client.connect(transport);

        const result = await client.callTool({
            name: toolName,
            arguments: args
        });

        return result.content
            .filter(item => item.type === 'text')
            .map(item => item.text)
            .join('\n');

    } finally {
        await client.close();
    }
}

// GROQ AI
async function askGroq(message) {
    const messages = [
        {
            role: 'system',
            content: `
You are the official AI assistant of Future Museum 2046.

RULES:

1. Use MCP tools for museum data.
2. Never invent database information.
3. Use get_museum_timeline when visitors request a complete timeline.
4. Use get_museum_eras when visitors ask about eras only.
5. Use search_museum_milestones for specific years or keywords.
6. Use get_green_skills for green skills.
7. Distinguish historical/current records from future projections.
8. Never present future projections as confirmed facts.
9. Answer in the visitor's language.
10. Use tables when presenting multiple eras or milestones.

Always use the exact names and years returned by the database.
`
        },
        {
            role: 'user',
            content: message
        }
    ];

    for (let i = 0; i < 5; i++) {
        const response = await groq.chat.completions.create({
            model: process.env.GROQ_MODEL,
            messages,
            tools,
            tool_choice: 'auto',
            temperature: 0.2,
            max_tokens: 1500
        });

        const assistantMessage = response.choices[0].message;

        messages.push(assistantMessage);

        if (
            !assistantMessage.tool_calls ||
            assistantMessage.tool_calls.length === 0
        ) {
            return assistantMessage.content;
        }

        for (const toolCall of assistantMessage.tool_calls) {
            const toolName = toolCall.function.name;

            console.log('MCP TOOL CALLED:', toolName);

            const args = JSON.parse(
                toolCall.function.arguments || '{}'
            );

            const toolResult = await executeMcpTool(toolName, args);

            messages.push({
                role: 'tool',
                tool_call_id: toolCall.id,
                content: toolResult
            });
        }
    }

    return 'I could not complete the request.';
}

module.exports = { askGroq };