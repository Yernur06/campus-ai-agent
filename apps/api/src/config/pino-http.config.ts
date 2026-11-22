import type { Options } from 'pino-http';

export const pinoHttpOptions: Options = {
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'req.body.password',
      'req.body.refreshToken',
      'req.body.accessToken',
    ],
    censor: '[REDACTED]',
  },
  serializers: {
    req: (request) => ({
      method: request.method,
      url: request.url,
    }),
    res: (response) => ({
      statusCode: response.statusCode,
    }),
  },
};
