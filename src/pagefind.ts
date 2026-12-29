// stolen from: https://github.com/withastro/starlight/commit/703fab085b99303c0c01325c9bb869ea7e1418c4
// Copyright (c) 2023 [Astro contributors](https://github.com/withastro/starlight/graphs/contributors)
// License: https://github.com/withastro/starlight/blob/703fab085b99303c0c01325c9bb869ea7e1418c4/LICENSE

import type { AstroIntegration, HookParameters } from "astro";
import * as pagefind from "pagefind";
import { album } from "./lib";
import * as YAML from "js-yaml";
import { basename } from "node:path";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";

async function buildIndex(astroLogger: HookParameters<"astro:build:done">["logger"]) {
    const logger = astroLogger.fork("pagefind");

    function assertPagefindResponse<T extends { errors: string[]; }>(response: T) {
        if (response.errors.length > 0) {
            for (const err of response.errors) logger.error(`Pagefind error: ${err}`);
            throw new Error("Pagefind response contained errors.");
        }
        return response as Required<T>;
    }

    try {
        const now = performance.now();
        logger.info("Building search index...");

        const newIndexResp = await pagefind.createIndex();
        const { index } = assertPagefindResponse(newIndexResp);

        const dir = new URL("./data/albums/", import.meta.url);
        const albums = (await readdir(dir)).filter(file => file.endsWith(".yaml"));
        // Separate records keep metadata out of the lyric excerpts.
        function add(isrc: string, kind: "lyrics" | "info", content: string) {
            return index.addCustomRecord({
                url: kind === "lyrics" ? isrc : isrc + "#info",
                content,
                language: "de",
                meta: { isrc },
                filters: { isrc: [isrc], kind: [kind] },
            }).then(assertPagefindResponse);
        }

        await Promise.all(albums.map(async file => {
            const records = [];
            const data = album.parse(YAML.load(await readFile(new URL(file, dir), "utf8")));
            const upc = basename(file, ".yaml");
            const release = [`upc${upc}`, data.name, ...data.artists, data.release.slice(0, 4)];
            for (const { isrc, name, artists, lyrics } of data.tracks) {
                records.push(add(isrc.raw, "info", [...release, isrc.raw, name, ...artists].join(" ")));
                if (lyrics.trim()) records.push(add(isrc.raw, "lyrics", lyrics));
            }
            await Promise.all(records);
        }));

        // Pagefind 1.5.2 can return from writeFiles before close() is safe.
        const { files } = assertPagefindResponse(await index.getFiles());
        const pagefindTime = performance.now() - now;
        const pfTimeStr = pagefindTime < 750 ? `${Math.round(pagefindTime)}ms` : `${(pagefindTime / 1000).toFixed(2)}s`;
        logger.info(`Finished building search index in ${pfTimeStr}.`);
        return files;
    } catch (cause) {
        throw new Error("Failed to run Pagefind.", { cause });
    } finally {
        await pagefind.close();
    }
}

export default {
    name: "lyrics-pagefind",
    hooks: {
        async "astro:build:done"({ dir, logger }) {
            const files = await buildIndex(logger);
            const output = new URL("./lyrics/search/", dir);
            await Promise.all(files.map(async ({ path, content }) => {
                const file = new URL(path, output);
                await mkdir(new URL(".", file), { recursive: true });
                await writeFile(file, content);
            }));
        },
        async "astro:server:setup"({ server, logger }) {
            // Restart the dev server to reindex edited albums.
            const files = await buildIndex(logger);
            server.middlewares.use("/lyrics/search", (req, res, next) => {
                const path = req.url?.split("?")[0].slice(1);
                const file = files.find(f => f.path === path);
                if (!file) return next();
                res.setHeader("Cache-Control", "no-store");
                if (file.path.endsWith(".js")) res.setHeader("Content-Type", "text/javascript");
                if (file.path.endsWith(".json")) res.setHeader("Content-Type", "application/json");
                res.end(file.content);
            });
        },
    },
} satisfies AstroIntegration;
