import type { FastifyPluginAsync } from 'fastify';

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get('/healthz', async () => {
    return {
      ok: true,
      service: 'agentation-dom-server',
      now: new Date().toISOString()
    };
  });
};
