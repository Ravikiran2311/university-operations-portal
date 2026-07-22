import { createApp } from "../server/src/app.js";

// Vercel's Node runtime can invoke an Express app directly — it implements
// the same (req, res) request-listener signature Vercel expects. One
// function handles every /api/* route; Express's own router does the rest.
export default createApp();
