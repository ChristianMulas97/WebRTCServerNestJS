import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private static readonly MAX_BODY_LOG_BYTES = 64 * 1024; // 64 KB

  use(req: Request, res: Response, next: NextFunction) {
    this.logRequest(req);
    this.attachResponseLogger(req, res);
    next();
  }

  private logRequest(req: Request) {
    const reqJson = {
      method: req.method,
      endpoint: req.originalUrl,
      headers: this.sanitizeHeaders(req.headers),
      body: this.sanitizeRequestBody(req.body),
    };

    console.log('=========== BEGIN REQUEST ===========');
    console.log(JSON.stringify(reqJson, null, 2));
    console.log('============ END REQUEST ============');
  }

  private attachResponseLogger(req: Request, res: Response) {
    const rawWrite = res.write.bind(res);
    const rawEnd = res.end.bind(res);

    const chunks: Buffer[] = [];
    let collectedBytes = 0;
    let truncated = false;

    res.write = ((chunk: any, ...args: any[]) => {
      this.collectChunk(chunk, chunks, (size) => {
        collectedBytes += size;
        if (collectedBytes > LoggerMiddleware.MAX_BODY_LOG_BYTES) {
          truncated = true;
        }
      }, truncated);

      return rawWrite(chunk, ...args);
    }) as typeof res.write;

    res.end = ((chunk: any, ...args: any[]) => {
      this.collectChunk(chunk, chunks, (size) => {
        collectedBytes += size;
        if (collectedBytes > LoggerMiddleware.MAX_BODY_LOG_BYTES) {
          truncated = true;
        }
      }, truncated);

      return rawEnd(chunk, ...args);
    }) as typeof res.end;

    res.on('finish', () => {
      try {
        const contentTypeHeader = res.getHeader('content-type');
        const contentType = String(
          Array.isArray(contentTypeHeader)
            ? contentTypeHeader[0]
            : (contentTypeHeader ?? ''),
        );

        let bodyToLog: unknown = '[empty]';

        if (this.shouldLogBody(contentType)) {
          const bodyBuffer = Buffer.concat(chunks);
          let bodyString = bodyBuffer.toString('utf8');

          if (truncated || bodyBuffer.length > LoggerMiddleware.MAX_BODY_LOG_BYTES) {
            bodyString =
              bodyString.slice(0, LoggerMiddleware.MAX_BODY_LOG_BYTES) +
              ' ...[truncated]';
          }

          bodyToLog = bodyString || '[empty]';
        } else {
          bodyToLog = `[body omitted: binary/non-text content (${contentType || 'unknown'})]`;
        }

        const responseLog = {
          method: req.method,
          endpoint: req.originalUrl,
          statusCode: res.statusCode,
          headers: this.sanitizeHeaders(res.getHeaders()),
          body: bodyToLog,
        };

        console.log('========== BEGIN RESPONSE ==========');
        console.log(JSON.stringify(responseLog, null, 2));
        console.log('=========== END RESPONSE ===========');
      } catch (error) {
        console.error('RESPONSE LOG ERROR:', error);
      }
    });
  }

  private collectChunk(
    chunk: any,
    chunks: Buffer[],
    onCollected: (size: number) => void,
    truncated: boolean,
  ) {
    try {
      if (!chunk || truncated) return;

      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      chunks.push(buffer);
      onCollected(buffer.length);
    } catch (error) {
      console.error('RESPONSE CHUNK LOG ERROR:', error);
    }
  }

  private shouldLogBody(contentType: string): boolean {
    if (!contentType) return true;

    const ct = contentType.toLowerCase();

    if (ct.startsWith('image/')) return false;
    if (ct.startsWith('video/')) return false;
    if (ct.startsWith('audio/')) return false;
    if (ct.includes('application/octet-stream')) return false;
    if (ct.includes('application/pdf')) return false;
    if (ct.includes('multipart/form-data')) return false;

    return true;
  }

  private sanitizeHeaders(
    headers: Record<string, any> | NodeJS.Dict<number | string | string[]>,
  ) {
    const hidden = new Set(['authorization', 'cookie', 'set-cookie']);

    return Object.fromEntries(
      Object.entries(headers).map(([key, value]) => [
        key,
        hidden.has(key.toLowerCase()) ? '[REDACTED]' : value,
      ]),
    );
  }

  private sanitizeRequestBody(body: unknown) {
    if (!body || typeof body !== 'object') return body;

    const hidden = new Set(['password', 'token', 'accessToken', 'refreshToken']);
    const entries = Object.entries(body as Record<string, unknown>).map(([k, v]) => [
      k,
      hidden.has(k) ? '[REDACTED]' : v,
    ]);

    return Object.fromEntries(entries);
  }
}