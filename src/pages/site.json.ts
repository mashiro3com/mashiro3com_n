import { publicData } from "../data/public";

export const GET = () =>
  new Response(JSON.stringify(publicData(), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
