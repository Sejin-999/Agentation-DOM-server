export type ExportFormat = 'ai' | 'json' | 'plain';
export type InboundEventType = 'agentation.export' | 'agentation.webhook_test';

export interface InboundExportPayload {
  event: 'agentation.export';
  triggeredFormat: ExportFormat;
  exports: {
    ai: string;
    json: string;
    plain: string;
  };
  webhookTarget?: {
    id?: string;
    name?: string;
  };
  meta?: {
    url?: string;
    selectionCount?: number;
    locale?: string;
    sentAt?: string;
  };
}

export interface InboundTestPayload {
  event: 'agentation.webhook_test';
  webhookTarget?: string;
  message?: string;
  meta?: {
    url?: string;
    locale?: string;
    sentAt?: string;
  };
}

export type InboundPayload = InboundExportPayload | InboundTestPayload;

export interface Endpoint {
  id: string;
  name: string;
  key: string;
  secret: string;
  enabled: boolean;
  allowedModes: ExportFormat[];
  createdAt: string;
  updatedAt: string;
}

export interface ForwarderBase {
  id: string;
  endpointId: string;
  name: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookForwarder extends ForwarderBase {
  type: 'webhook';
  targetUrl: string;
  customHeaders: Record<string, string>;
}

export interface TerminalForwarder extends ForwarderBase {
  type: 'terminal';
  bridgeKey: string;
  formats: ExportFormat[];
}

export type Forwarder = WebhookForwarder | TerminalForwarder;

export interface StoredEvent {
  id: string;
  endpointId: string;
  eventType: InboundEventType;
  payload: InboundPayload;
  receivedAt: string;
}

export type DeliveryStatus = 'queued' | 'sent' | 'failed';

export interface Delivery {
  id: string;
  eventId: string;
  endpointId: string;
  forwarderId: string;
  forwarderType: Forwarder['type'];
  status: DeliveryStatus;
  attempt: number;
  responseCode?: number;
  errorMessage?: string;
  createdAt: string;
}

export interface TerminalJob {
  id: string;
  bridgeKey: string;
  endpointId: string;
  eventId: string;
  format: ExportFormat;
  content: string;
  createdAt: string;
}
