const express = require('express');
const router = express.Router();

const { askGroq } = require('../services/ai.service');

router.post('/', async (req, res) => {
    try {
        const { message } = req.body;

        if (!message || typeof message !== 'string') {
            return res.status(400).json({
                success: false,
                error: 'Message is required'
            });
        }

        const answer = await askGroq(message);

        res.json({
            success: true,
            question: message,
            answer: answer
        });

    } catch (error) {
        console.error('Groq Error:', error.message);

        res.status(500).json({
            success: false,
            error: 'AI response failed'
        });
    }
});

module.exports = router;