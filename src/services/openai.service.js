const Groq = require('groq-sdk');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

/**
 * Generate a structured website plan and files using Groq AI
 */
async function generateWebsite({ prompt, tone, pages }) {
    const pagesStr = pages.slice(0, 3).join(', ');

    // Extract keywords for Unsplash images
    const keywords = prompt.toLowerCase().includes('real estate') ? 'real-estate,building,luxury' :
        prompt.toLowerCase().includes('portfolio') ? 'workspace,design,creative' :
            prompt.toLowerCase().includes('restaurant') ? 'restaurant,food,dining' :
                'business,office,modern';

    const systemPrompt = `You are a JSON API that generates websites. Output ONLY valid JSON.

IMPORTANT: Use these Unsplash image URLs in the HTML:
- Hero/Banner: https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1920&h=1080&fit=crop
- About section: https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&h=600&fit=crop  
- Project/Card 1: https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&h=400&fit=crop
- Project/Card 2: https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&h=400&fit=crop
- Project/Card 3: https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&h=400&fit=crop
- Team/Testimonial: https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop
- Contact bg: https://images.unsplash.com/photo-1497366216548-37526070297c?w=1920&h=600&fit=crop

Generate this JSON structure:
{
  "sitePlan": {
    "name": "string",
    "description": "string", 
    "tone": "string",
    "structure": {
      "pages": [{"name": "string", "path": "string", "sections": ["string"]}],
      "navigation": ["string"],
      "features": ["string"]
    },
    "colorScheme": {"primary": "#hex", "secondary": "#hex", "accent": "#hex", "background": "#hex", "text": "#hex"},
    "typography": {"headingFont": "string", "bodyFont": "string"}
  },
  "files": [
    {"path": "index.html", "content": "FULL HTML with Unsplash images"},
    {"path": "styles.css", "content": "FULL CSS with modern design"}
  ]
}

Create professional HTML5/CSS3 with the Unsplash images embedded.`;

    const userPrompt = `Website: ${prompt.substring(0, 250)}
Style: ${tone || 'modern professional'}
Pages: ${pagesStr}
Use the Unsplash image URLs provided.

Generate JSON:`;

    try {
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
        console.log('Response received, length:', content.length);

        // Clean markdown
        content = content.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();

        // Extract JSON
        const start = content.indexOf('{');
        if (start === -1) throw new Error('No JSON found');

        let depth = 0, end = -1;
        for (let i = start; i < content.length; i++) {
            if (content[i] === '{') depth++;
            else if (content[i] === '}') { depth--; if (depth === 0) { end = i + 1; break; } }
        }

        if (end === -1) throw new Error('Incomplete JSON');

        const jsonStr = content.substring(start, end);
        const result = JSON.parse(jsonStr);

        if (!result.sitePlan || !result.files) {
            throw new Error('Missing required fields');
        }

        console.log('Success! Generated', result.files?.length, 'files with Unsplash images');
        return result;

    } catch (error) {
        console.error('Error:', error.message);

        if (error.message?.includes('api_key')) {
            throw new Error('Invalid API key. Get one from https://console.groq.com/keys');
        }
        if (error instanceof SyntaxError) {
            throw new Error('JSON parse error. Try a shorter description.');
        }
        throw new Error(`Error: ${error.message}`);
    }
}

module.exports = { generateWebsite };
