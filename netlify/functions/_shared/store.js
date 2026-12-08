import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { connectLambda, getStore } from "@netlify/blobs";

const STORE_NAME = "short-links";

function localStore(name) {
  const root = join(process.cwd(), ".netlify", "blobs-local", name);

  return {
    async get(key, options = {}) {
      try {
        const raw = await readFile(join(root, `${key}.json`), "utf8");
        return options.type === "json" ? JSON.parse(raw) : raw;
      } catch (error) {
        if (error.code === "ENOENT") return null;
        throw error;
      }
    },
    async setJSON(key, value) {
      await mkdir(root, { recursive: true });
      await writeFile(join(root, `${key}.json`), JSON.stringify(value, null, 2), "utf8");
    },
    async list() {
      try {
        const files = await readdir(root);
        return {
          blobs: files
            .filter((file) => file.endsWith(".json"))
            .map((file) => ({ key: file.slice(0, -5), etag: "" })),
          directories: []
        };
      } catch (error) {
        if (error.code === "ENOENT") return { blobs: [], directories: [] };
        throw error;
      }
    },
    async delete(key) {
      await rm(join(root, `${key}.json`), { force: true });
    }
  };
}

export function getShortLinksStore(event) {
  const isLocalDev = process.env.NETLIFY_DEV === "true" || process.env.NETLIFY_LOCAL === "true";

  try {
    if (event?.blobs) {
      connectLambda(event);
    }
    return getStore(STORE_NAME);
  } catch (error) {
    if (!isLocalDev) {
      throw error;
    }
    return localStore(STORE_NAME);
  }
}
