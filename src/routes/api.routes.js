const express = require('express');
const router = express.Router();
const openaiService = require('../services/openai.service');
const deployService = require('../services/deploy.service');

// GET /api/health - Health check endpoint
router.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString()
    });
});

// POST /api/generate - Generate website structure using AI
router.post('/generate', async (req, res, next) => {
    try {
        const { prompt, tone, pages } = req.body;

        // Validate required fields
        if (!prompt) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field: prompt'
            });
        }

        if (!pages || !Array.isArray(pages) || pages.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field: pages (must be a non-empty array)'
            });
        }

        // Call AI service to generate website structure
        const result = await openaiService.generateWebsite({ prompt, tone, pages });

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
});

// POST /api/deploy - Deploy generated files to Netlify
router.post('/deploy', async (req, res, next) => {
    try {
        const { files, siteName } = req.body;

        // Validate required fields
        if (!files || !Array.isArray(files) || files.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Missing required field: files (must be a non-empty array)'
            });
        }

        // Deploy to Netlify
        const result = await deployService.deployToNetlify(files, siteName);

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
