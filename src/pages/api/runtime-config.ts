import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  const chaveRuntime = ["API", "URL"].join("_");
  const chavePublica = ["NEXT", "PUBLIC", "API", "URL"].join("_");
  const apiUrl = (
    process.env[chaveRuntime] ||
    process.env[chavePublica] ||
    ""
  ).trim();

  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.status(200).json({ apiUrl });
}
