import type { FastifyPluginAsync } from 'fastify';
import { env } from '../config/env.js';
import { inboundPayloadSchema } from '../domain/schemas.js';
import type { InboundPayload } from '../domain/types.js';
import { getAppContext } from '../services/app-context.js';

function summarizePayload(payload: InboundPayload) {
  if (payload.event === 'agentation.webhook_test') {
    return {
      event: payload.event,
      webhookTarget: payload.webhookTarget,
      message: payload.message,
      meta: payload.meta
    };
  }

  return {
    event: payload.event,
    triggeredFormat: payload.triggeredFormat,
    webhookTarget: payload.webhookTarget,
    meta: payload.meta,
    exports: {
      AI: payload.exports.ai,
      Developer: payload.exports.json,
      Share: payload.exports.plain
    }
  };
}

export const inboundRoutes: FastifyPluginAsync = async (app) => {
  app.post('/v1/inbound/:endpointKey', async (request, reply) => {
    const endpointKey = String((request.params as { endpointKey?: string }).endpointKey || '').trim();
    const parsed = inboundPayloadSchema.safeParse(request.body);
    if (!parsed.success) {
      request.log.warn({
        endpointKey,
        body: request.body,
        issues: parsed.error.issues
      }, 'inbound payload validation failed');
      return reply.code(400).send({
        ok: false,
        message: 'Invalid inbound payload',
        issues: parsed.error.issues
      });
    }

    const secretHeader = request.headers['x-webhook-secret'];
    const providedSecret = typeof secretHeader === 'string' ? secretHeader : undefined;

    const { service } = getAppContext(app);

    try {
      const loggedPayload = env.INBOUND_LOG_DETAIL === 'full'
        ? parsed.data
        : summarizePayload(parsed.data);

      request.log.info({
        endpointKey,
        payload: loggedPayload
      }, 'inbound payload received');

      const result = service.receiveInbound(endpointKey, providedSecret, parsed.data);

      request.log.info({
        endpointKey,
        eventId: result.event.id,
        eventType: result.event.eventType,
        summary: result.summary
      }, 'inbound payload accepted');

      return reply.code(202).send({
        ok: true,
        eventId: result.event.id,
        summary: result.summary
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'INBOUND_REJECTED';
      const statusCode = message === 'ENDPOINT_NOT_FOUND'
        ? 404
        : message === 'ENDPOINT_SECRET_MISMATCH'
          ? 401
          : 400;

      request.log.warn({
        endpointKey,
        payload: parsed.data,
        error: message,
        statusCode
      }, 'inbound payload rejected');

      return reply.code(statusCode).send({
        ok: false,
        message
      });
    }
  });
};
