"use client";

import dynamic from "next/dynamic";

const ErfassenClient = dynamic(() => import("./ErfassenClient"), {
  ssr: false,
});

export default function ErfassenLoader() {
  return <ErfassenClient />;
}
