import type { FastifyPluginAsync } from 'fastify';
import { ensureAdmin } from './helpers.js';
import { getAppContext } from '../services/app-context.js';

export const eventRoutes: FastifyPluginAsync = async (app) => {
  app.get('/v1/events', { logLevel: 'warn' }, async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const limitRaw = typeof request.query === 'object' && request.query
      ? Number((request.query as Record<string, unknown>).limit || 50)
      : 50;

    const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(limitRaw, 200)) : 50;

    const { service } = getAppContext(app);
    return reply.send({
      ok: true,
      items: service.listEvents(limit)
    });
  });

  app.get('/v1/events/:eventId', { logLevel: 'warn' }, async (request, reply) => {
    if (!ensureAdmin(request, reply)) return;

    const eventId = String((request.params as { eventId?: string }).eventId || '');
    const { service } = getAppContext(app);
    const data = service.getEventWithDeliveries(eventId);
    if (!data) {
      return reply.code(404).send({
        ok: false,
        message: 'EVENT_NOT_FOUND'
      });
    }

    return reply.send({ ok: true, ...data });
  });
};
