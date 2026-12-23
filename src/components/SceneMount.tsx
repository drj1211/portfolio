"use client";

import dynamic from "next/dynamic";

const Scene = dynamic(() => import("@/components/scene/Multiverse"), { ssr: false });

export function SceneMount() {
  return <Scene />;
}
