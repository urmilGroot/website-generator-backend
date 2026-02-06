const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

const NETLIFY_API = 'https://api.netlify.com/api/v1';

/**
 * Deploy generated website files to Netlify
 * @param {Array} files - Array of {path, content} objects
 * @param {string} siteName - Name for the site
 * @returns {Object} Deployment result with URL
 */
async function deployToNetlify(files, siteName) {
    const netlifyToken = process.env.NETLIFY_TOKEN;

    if (!netlifyToken) {
        throw new Error('NETLIFY_TOKEN not configured. Get your token from https://app.netlify.com/user/applications#personal-access-tokens');
    }

    // Create temp directory for files
    const tempDir = path.join(__dirname, '../../temp', `site-${Date.now()}`);

    try {
        // Create directory structure and write files
        for (const file of files) {
            const filePath = path.join(tempDir, file.path);
            const fileDir = path.dirname(filePath);

            if (!fs.existsSync(fileDir)) {
                fs.mkdirSync(fileDir, { recursive: true });
            }

            fs.writeFileSync(filePath, file.content);
        }

        // Create zip file
        const zipPath = path.join(tempDir, '..', `site-${Date.now()}.zip`);
        await createZip(tempDir, zipPath);

        // Read zip as buffer
        const zipBuffer = fs.readFileSync(zipPath);

        // Deploy to Netlify
        const response = await fetch(`${NETLIFY_API}/sites`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${netlifyToken}`,
                'Content-Type': 'application/zip'
            },
            body: zipBuffer
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Netlify deployment failed');
        }

        const result = await response.json();

        // Cleanup temp files
        fs.rmSync(tempDir, { recursive: true, force: true });
        fs.rmSync(zipPath, { force: true });

        return {
            success: true,
            url: result.ssl_url || result.url,
            siteId: result.id,
            siteName: result.name,
            adminUrl: result.admin_url
        };
    } catch (error) {
        // Cleanup on error
        if (fs.existsSync(tempDir)) {
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
        throw error;
    }
}

/**
 * Create a zip file from a directory
 */
function createZip(sourceDir, outputPath) {
    return new Promise((resolve, reject) => {
        const output = fs.createWriteStream(outputPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', resolve);
        archive.on('error', reject);

        archive.pipe(output);
        archive.directory(sourceDir, false);
        archive.finalize();
    });
}

module.exports = {
    deployToNetlify
};
