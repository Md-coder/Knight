// The credit path comes after the debit path. For now this service starts,
// connects to the database and answers /health.
import { createServer } from "node:http";
import { createPool, createTables } from "./db.ts";
import { log } from "./log.ts";

const pool = createPool();
await createTables(pool);

const server = createServer((request, response) => {
  const found = request.url === "/health";
  response.writeHead(found ? 200 : 404, { "content-type": "application/json" });
  response.end(JSON.stringify({ ok: found }));
});
const port = Number(process.env.PORT ?? 3002);
server.listen(port, () => log.info(`listening on port ${port}`));

async function shutDown() {
  server.close();
  await pool.end();
}
process.once("SIGTERM", shutDown);
process.once("SIGINT", shutDown);
