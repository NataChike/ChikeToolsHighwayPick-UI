import puppeteer from 'puppeteer';
import { preview } from 'vite';
import fs from 'fs';
import path from 'path';

// コンテンツのある実ページのみ対象。ログイン系フォームは対象外
const routes = [
    '/',
];

const server = await preview({ preview: { port: 4173 } });
const baseUrl = `http://localhost:4173/highway-pick`;

const browser = await puppeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/chromium-browser',
});

for (const route of routes) {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', (req) => {
        const url = req.url();
        const blocked = [
            'googlesyndication.com',
            'doubleclick.net',
            'google.com/recaptcha',
            'googleadservices.com',
        ];
        if (blocked.some((domain) => url.includes(domain))) {
            req.abort();
        } else {
            req.continue();
        }
    });
    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle0' });

    // React Router/Helmetのレンダリングが完了するまで少し待機
    await new Promise((r) => setTimeout(r, 300));

    let html = await page.content();
    html = html.replace(/http:\/\/localhost:4173/g, 'https://chiketools.com');
    const outFile = route === '/' ? 'dist/index.html' : `dist${route}.html`;
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, html);

    console.log(`✔ prerendered: ${route}`);
    await page.close();
}

await browser.close();
await server.httpServer.close();