const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { z } = require('zod');

const {
    getEres,
    getJalons,
    getCompetences
} = require('../services/museum.service');

function createMcpServer() {
    const server = new McpServer({
        name: 'future-museum',
        version: '1.0.0'
    });

    // TOOL 1: Get Museum Eras
    server.registerTool(
        'get_museum_eras',
        {
            description: 'Retrieve all historical eras of the Future Museum from 2006 to 2046.',
            inputSchema: {}
        },
        async () => {
            try {
                const data = await getEres();

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(data, null, 2)
                    }]
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{ type: 'text', text: error.message }]
                };
            }
        }
    );

    // TOOL 2: Search Museum Milestones
    server.registerTool(
        'search_museum_milestones',
        {
            description: 'Search human achievements in the museum by year or keyword.',
            inputSchema: {
                year: z.number().int().optional(),
                keyword: z.string().optional()
            }
        },
        async ({ year, keyword }) => {
            try {
                let data = await getJalons();

                if (year !== undefined) {
                    data = data.filter(item => item.annee === year);
                }

                if (keyword) {
                    const search = keyword.toLowerCase();

                    data = data.filter(item =>
                        item.titre.toLowerCase().includes(search) ||
                        (item.description || '').toLowerCase().includes(search)
                    );
                }

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(data, null, 2)
                    }]
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{ type: 'text', text: error.message }]
                };
            }
        }
    );

    // TOOL 3: Get Green Skills
    server.registerTool(
        'get_green_skills',
        {
            description: 'Retrieve green skills and filter them by level or keyword.',
            inputSchema: {
                niveau: z.enum(['parfaite', 'extra']).optional(),
                keyword: z.string().optional()
            }
        },
        async ({ niveau, keyword }) => {
            try {
                let data = await getCompetences();

                if (niveau) {
                    data = data.filter(item => item.niveau === niveau);
                }

                if (keyword) {
                    const search = keyword.toLowerCase();

                    data = data.filter(item =>
                        item.competence.toLowerCase().includes(search) ||
                        item.description.toLowerCase().includes(search)
                    );
                }

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(data, null, 2)
                    }]
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{ type: 'text', text: error.message }]
                };
            }
        }
    );

    // TOOL 4: Get Complete Museum Timeline
    server.registerTool(
        'get_museum_timeline',
        {
            description: 'Retrieve the complete museum timeline, including eras and milestones, sorted by year. Distinguish historical records from future projections.',
            inputSchema: {
                start_year: z.number().int().optional(),
                end_year: z.number().int().optional()
            }
        },
        async ({ start_year, end_year }) => {
            try {
                const [eras, milestones] = await Promise.all([
                    getEres(),
                    getJalons()
                ]);

                let filteredMilestones = milestones;

                if (start_year !== undefined) {
                    filteredMilestones = filteredMilestones.filter(
                        item => item.annee >= start_year
                    );
                }

                if (end_year !== undefined) {
                    filteredMilestones = filteredMilestones.filter(
                        item => item.annee <= end_year
                    );
                }

                filteredMilestones.sort(
                    (a, b) => a.annee - b.annee
                );

                const timeline = filteredMilestones.map(item => ({
                    ...item,
                    classification: item.annee > 2026
                        ? 'future_projection'
                        : 'historical_or_current_record'
                }));

                const filteredEras = eras.filter(era => {
                    if (
                        start_year !== undefined &&
                        era.annee_fin < start_year
                    ) {
                        return false;
                    }

                    if (
                        end_year !== undefined &&
                        era.annee_debut > end_year
                    ) {
                        return false;
                    }

                    return true;
                });

                const result = {
                    museum: 'Future Museum 2046',
                    period: {
                        start: start_year ?? 2006,
                        end: end_year ?? 2046
                    },
                    eras: filteredEras,
                    milestones: timeline,
                    total_eras: filteredEras.length,
                    total_milestones: timeline.length,
                    classification_rules: {
                        historical_or_current_record:
                            'Milestones dated 2026 or earlier.',
                        future_projection:
                            'Milestones dated after 2026. These are imagined projections, not confirmed historical facts.'
                    }
                };

                return {
                    content: [{
                        type: 'text',
                        text: JSON.stringify(result, null, 2)
                    }]
                };
            } catch (error) {
                return {
                    isError: true,
                    content: [{ type: 'text', text: error.message }]
                };
            }
        }
    );

    return server;
}

module.exports = { createMcpServer };