const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// MCP
const { createMcpServer } = require('./mcp/server');
const {
    StreamableHTTPServerTransport
} = require('@modelcontextprotocol/sdk/server/streamableHttp.js');

// Supabase
const { supabase } = require('./config/supabase');
const museum = require('./services/museum.service');

// Chat
const chatRoutes = require('./routes/chat.routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend files
app.use(express.static(path.join(__dirname, '../public')));

// Chat API
app.use('/api/chat', chatRoutes);

// Backend status
app.get('/api/status', (req, res) => {
    res.json({
        project: 'Future Museum 2046',
        status: 'Backend is running',
        version: '1.0.0'
    });
});

// Test Supabase
app.get('/api/test-db', async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('eres')
            .select('*');

        if (error) {
            return res.status(500).json({
                success: false,
                error: error.message
            });
        }

        res.json({
            success: true,
            message: 'Supabase connected successfully!',
            eras: data
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get all Museum Data
app.get('/api/museum', async (req, res) => {
    try {
        const [eres, jalons, competences, plan] = await Promise.all([
            museum.getEres(),
            museum.getJalons(),
            museum.getCompetences(),
            museum.getPlanAction()
        ]);

        res.json({
            success: true,
            message: 'Museum data loaded successfully!',
            total: eres.length + jalons.length + competences.length + plan.length,
            data: {
                eres,
                jalons,
                competences,
                plan
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// MCP HTTP Endpoint
app.post('/mcp', async (req, res) => {
    const mcpServer = createMcpServer();

    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined
    });

    res.on('close', () => {
        transport.close();
        mcpServer.close();
    });

    try {
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, req.body);

    } catch (error) {
        console.error('MCP Error:', error);

        if (!res.headersSent) {
            res.status(500).json({
                error: 'MCP Server Error'
            });
        }
    }
});

// Start Backend
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Future Museum Backend running on port ${PORT}`);
});