import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { remarkAlert } from 'remark-github-blockquote-alert';
import buildCommit from 'cmdesigns/build-commit';
import { fonts } from 'cmdesigns/fonts';
import pagefind from './src/pagefind';

export default defineConfig({
    fonts,
    site: 'https://chrissx.de',
    redirects: { '/experiments/repos': '/repos' },
    image: {
        remotePatterns: [{
            protocol: 'https',
            hostname: 'storage.googleapis.com',
            pathname: '/routenote-release-cloudfiles/**',
        }],
        domains: ['yt3.googleusercontent.com', 'yt3.ggpht.com', 'i.imgflip.com'],
    },
    integrations: [pagefind, buildCommit('github:chrissxMedia/new.chrissx.de')],
    markdown: {
        processor: unified({ remarkPlugins: [remarkAlert] }),
    },
});
