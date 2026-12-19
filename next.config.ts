import type { NextConfig } from "next";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";

export default async function createNextConfig(phase: string): Promise<NextConfig> {
  if (
    (phase === PHASE_PRODUCTION_BUILD || phase === PHASE_DEVELOPMENT_SERVER) &&
    process.env.__MEDIA_PIPELINE_DONE__ !== "1"
  ) {
    process.env.__MEDIA_PIPELINE_DONE__ = "1";
    const { buildMedia } = await import("./scripts/build-media.mjs");
    await buildMedia();
  }

  return {
    output: "export",
    images: {
      unoptimized: true,
    },
    turbopack: {
      root: __dirname,
    },
  };
}
