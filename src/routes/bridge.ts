import type { FastifyPluginAsync } from 'fastify';
import { pullJobsQuerySchema } from '../domain/schemas.js';
import { getAppContext } from '../services/app-context.js';

export const bridgeRoutes: FastifyPluginAsync = async (app) => {
  app.get('/v1/bridge/pull', { logLevel: 'warn' }, async (request, reply) => {
    const parsed = pullJobsQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send({
        ok: false,
        message: 'Invalid bridge pull query',
        issues: parsed.error.issues
      });
    }

    const { bridgeKey, limit } = parsed.data;
    const { service } = getAppContext(app);
    const jobs = service.pullTerminalJobs(bridgeKey, limit);

    return reply.send({
      ok: true,
      count: jobs.length,
      jobs
    });
  });
};
