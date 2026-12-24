import Fastify from "fastify";
import type pg from "pg";
import { log } from "./log.ts";
import { acceptTransfer, findTransfer, type TransferRequest } from "./transfers.ts";

const accountId = { type: "string", minLength: 1, maxLength: 64 };

declare module "fastify" {
  interface FastifyRequest {
    receivedAt: Date;
  }
}

export function createServer(pool: pg.Pool) {
  // Do not coerce types: an amount of "100" is a client mistake.
  const app = Fastify({ loggerInstance: log, ajv: { customOptions: { coerceTypes: false } } });

  // The 30 seconds start when the request arrives, before anything else happens.
  app.decorateRequest("receivedAt");
  app.addHook("onRequest", async (request) => {
    request.receivedAt = new Date();
  });

  app.get("/health", async () => ({ ok: true }));

  app.post<{ Body: TransferRequest; Headers: { "idempotency-key": string } }>(
    "/transfers",
    {
      schema: {
        headers: {
          type: "object",
          required: ["idempotency-key"],
          properties: { "idempotency-key": { type: "string", minLength: 1, maxLength: 200 } },
        },
        body: {
          type: "object",
          required: ["senderAccountId", "receiverAccountId", "amount"],
          properties: {
            senderAccountId: accountId,
            receiverAccountId: accountId,
            amount: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER },
          },
        },
      },
    },
    async (request, reply) => {
      if (request.body.senderAccountId === request.body.receiverAccountId) {
        return reply.code(400).send({ error: "sender and receiver must be different accounts" });
      }
      const result = await acceptTransfer(
        pool,
        request.headers["idempotency-key"],
        request.body,
        request.receivedAt,
      );
      if (result.outcome === "key_reused") {
        return reply.code(422).send({ error: "this idempotency key was used for a different transfer" });
      }
      if (result.outcome === "accepted") {
        request.log.info({ transferId: result.transfer.id, amount: result.transfer.amount }, "transfer accepted");
      }
      return reply.code(202).send(result.transfer);
    },
  );

  app.get<{ Params: { id: string } }>(
    "/transfers/:id",
    { schema: { params: { type: "object", properties: { id: { type: "string", format: "uuid" } } } } },
    async (request, reply) => {
      const transfer = await findTransfer(pool, request.params.id);
      return transfer ?? reply.code(404).send({ error: "no such transfer" });
    },
  );

  return app;
}
