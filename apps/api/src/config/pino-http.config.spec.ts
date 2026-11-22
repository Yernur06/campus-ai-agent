import { pinoHttpOptions } from './pino-http.config';

describe('pinoHttpOptions', () => {
  it('redacts sensitive request and response fields', () => {
    expect(pinoHttpOptions.redact).toMatchObject({
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        'req.body.password',
        'req.body.refreshToken',
        'req.body.accessToken',
      ],
      censor: '[REDACTED]',
    });
  });
});
