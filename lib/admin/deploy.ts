"use client";

import { useEffect, useState } from "react";
import { basePath } from "./config";

export type DeployPhase = "idle" | "updating" | "live" | "failed" | "not_configured";

/**
 * Whether the public site has caught up with the published version: the build writes the version it was made from
 * to site-version.json, which this asks for until it matches (after ten minutes it reports the update as failed, but keeps checking now and then).
 */
export function useDeployStatus(publishedVersion: number): { phase: DeployPhase; liveVersion: number | null } {
  const [liveVersion, setLiveVersion] = useState<number | null>(null);
  const [deployState, setDeployState] = useState<string>("idle");

  useEffect(() => {
    if (!publishedVersion) return;
    setDeployState("idle");
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const started = Date.now();

    async function check() {
      try {
        const response = await fetch(`${basePath}/site-version.json?t=${Date.now()}`, { cache: "no-store" });
        if (response.ok) {
          const { version } = (await response.json()) as { version: number };
          if (!stopped) setLiveVersion(version);
          if (version >= publishedVersion) return;
        }
      } catch {
        // The file is only there on a connected build; keep asking quietly.
      }
      // Publishing commits to GitHub, which starts the build by itself.
      if (!stopped) setDeployState("started");
      if (stopped) return;
      // Ten minutes without the new version: the build has failed or is stuck. Keep looking now and then, quietly.
      if (Date.now() - started >= 10 * 60_000) setDeployState("failed");
      timer = setTimeout(check, Date.now() - started < 10 * 60_000 ? 8000 : 60_000);
    }
    void check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [publishedVersion]);

  if (liveVersion !== null && liveVersion >= publishedVersion) return { phase: "live", liveVersion };
  if (deployState === "failed") return { phase: "failed", liveVersion };
  if (deployState === "not_configured") return { phase: "not_configured", liveVersion };
  if (deployState === "started") return { phase: "updating", liveVersion };
  return { phase: liveVersion === null ? "idle" : "updating", liveVersion };
}
