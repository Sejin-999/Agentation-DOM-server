import { z } from 'zod';

export const exportFormatSchema = z.enum(['ai', 'json', 'plain']);

const canonicalExportsSchema = z.object({
  ai: z.string(),
  json: z.string(),
  plain: z.string()
});

const namedExportsSchema = z.object({
  AI: z.string(),
  Developer: z.string(),
  Share: z.string()
});

const exportPayloadSchema = z.object({
  event: z.literal('agentation.export'),
  triggeredFormat: exportFormatSchema,
  exports: z.union([canonicalExportsSchema, namedExportsSchema]).transform((exports) => {
    if ('ai' in exports) {
      return exports;
    }
    return {
      ai: exports.AI,
      json: exports.Developer,
      plain: exports.Share
    };
  }),
  webhookTarget: z.object({
    id: z.string().optional(),
    name: z.string().optional()
  }).optional(),
  meta: z.object({
    url: z.string().optional(),
    selectionCount: z.number().optional(),
    locale: z.string().optional(),
    sentAt: z.string().optional()
  }).optional()
});

const testPayloadSchema = z.object({
  event: z.literal('agentation.webhook_test'),
  webhookTarget: z.string().optional(),
  message: z.string().optional(),
  meta: z.object({
    url: z.string().optional(),
    locale: z.string().optional(),
    sentAt: z.string().optional()
  }).optional()
});

export const inboundPayloadSchema = z.union([exportPayloadSchema, testPayloadSchema]);

export const createEndpointSchema = z.object({
  name: z.string().min(1).max(80),
  key: z.string().min(3).max(120).regex(/^[a-zA-Z0-9_-]+$/),
  secret: z.string().min(1).max(200).optional(),
  enabled: z.boolean().optional(),
  allowedModes: z.array(exportFormatSchema).min(1).max(3).optional()
});

export const updateEndpointSchema = createEndpointSchema.partial();

export const createWebhookForwarderSchema = z.object({
  endpointId: z.string().min(1),
  type: z.literal('webhook'),
  name: z.string().min(1).max(80),
  enabled: z.boolean().optional(),
  targetUrl: z.string().url(),
  customHeaders: z.record(z.string()).optional()
});

export const createTerminalForwarderSchema = z.object({
  endpointId: z.string().min(1),
  type: z.literal('terminal'),
  name: z.string().min(1).max(80),
  enabled: z.boolean().optional(),
  bridgeKey: z.string().min(3).max(160),
  formats: z.array(exportFormatSchema).min(1).max(3).optional()
});

export const createForwarderSchema = z.union([
  createWebhookForwarderSchema,
  createTerminalForwarderSchema
]);

export const updateWebhookForwarderSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  enabled: z.boolean().optional(),
  targetUrl: z.string().url().optional(),
  customHeaders: z.record(z.string()).optional()
});

export const updateTerminalForwarderSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  enabled: z.boolean().optional(),
  bridgeKey: z.string().min(3).max(160).optional(),
  formats: z.array(exportFormatSchema).min(1).max(3).optional()
});

export const pullJobsQuerySchema = z.object({
  bridgeKey: z.string().min(3),
  limit: z.coerce.number().int().min(1).max(30).optional().default(10)
});
