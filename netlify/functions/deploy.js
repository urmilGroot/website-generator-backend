const archiver = require('archiver');
const { Readable } = require('stream');

exports.handler = async (event) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Content-Type': 'application/json'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }

    try {
        const { files, siteName } = JSON.parse(event.body);
        const netlifyToken = process.env.NETLIFY_TOKEN;

        if (!netlifyToken) {
            throw new Error('NETLIFY_TOKEN not configured');
        }

        if (!files?.length) {
            throw new Error('No files provided');
        }

        // Create zip in memory
        const chunks = [];
        const archive = archiver('zip', { zlib: { level: 9 } });

        archive.on('data', chunk => chunks.push(chunk));

        const archiveFinished = new Promise((resolve, reject) => {
            archive.on('end', resolve);
            archive.on('error', reject);
        });

        for (const file of files) {
            archive.append(file.content, { name: file.path });
        }
        await archive.finalize();
        await archiveFinished;

        const zipBuffer = Buffer.concat(chunks);

        // Create new site on Netlify
        const createRes = await fetch('https://api.netlify.com/api/v1/sites', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${netlifyToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: siteName?.replace(/[^a-z0-9-]/gi, '-').toLowerCase() || undefined })
        });

        const site = await createRes.json();
        if (!createRes.ok) throw new Error(site.message || 'Failed to create site');

        // Deploy zip
        const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${site.id}/deploys`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${netlifyToken}`,
                'Content-Type': 'application/zip'
            },
            body: zipBuffer
        });

        const deploy = await deployRes.json();
        if (!deployRes.ok) throw new Error(deploy.message || 'Failed to deploy');

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                data: {
                    siteId: site.id,
                    siteName: site.name,
                    url: site.ssl_url || site.url,
                    deployId: deploy.id
                }
            })
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ success: false, error: error.message })
        };
    }
};
