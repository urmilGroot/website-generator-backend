const Groq = require('groq-sdk');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

exports.handler = async (event) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }

    try {
        const { prompt, tone, pages } = JSON.parse(event.body);

        if (!prompt || !pages?.length) {
            return { statusCode: 400, headers, body: JSON.stringify({ success: false, error: 'Missing prompt or pages' }) };
        }

        const pagesStr = pages.slice(0, 3).join(', ');

        const systemPrompt = `You are a JSON API that generates websites. Output ONLY valid JSON.

Use these Unsplash images:
- Hero: https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1920&h=1080&fit=crop
- About: https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&h=600&fit=crop
- Card 1: https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop
- Card 2: https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&h=400&fit=crop
- Card 3: https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&h=400&fit=crop

Generate JSON:
{"sitePlan":{"name":"string","description":"string","tone":"string","structure":{"pages":[{"name":"string","path":"string","sections":["string"]}],"navigation":["string"],"features":["string"]},"colorScheme":{"primary":"#hex","secondary":"#hex","accent":"#hex","background":"#hex","text":"#hex"},"typography":{"headingFont":"string","bodyFont":"string"}},"files":[{"path":"index.html","content":"HTML"},{"path":"styles.css","content":"CSS"}]}`;

        const userPrompt = `Website: ${prompt.substring(0, 250)}
Style: ${tone || 'modern professional'}
Pages: ${pagesStr}
Generate JSON:`;

        const completion = await groq.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            temperature: 0.3,
            max_tokens: 16000
        });

        let content = completion.choices[0].message.content || '';
        content = content.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();

        const start = content.indexOf('{');
        if (start === -1) throw new Error('No JSON found');

        let depth = 0, end = -1;
        for (let i = start; i < content.length; i++) {
            if (content[i] === '{') depth++;
            else if (content[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
        }

        if (end === -1) throw new Error('Incomplete JSON');

        const result = JSON.parse(content.substring(start, end));

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ success: true, data: result })
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ success: false, error: error.message })
        };
    }
};
