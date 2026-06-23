import { Response } from 'express';

export function ok(res: Response, content: any) {
    return res.status(200).json(content);
}

export function created(res: Response, content: any) {
    return res.status(201).json(content);
}

export function noContent(res: Response) {
    return res.status(204).send();
}

export function badRequest(res: Response, message: string) {
    return res.status(400).json({ error: message });
}

export function unauthorized(res: Response, message: string) {
    return res.status(401).json({ error: message });
}

export function forbidden(res: Response, message: string) {
    return res.status(403).json({ error: message });
}

export function notFound(res: Response, message: string) {
    return res.status(404).json({ error: message });
}

export function conflict(res: Response, message: string) {
    return res.status(409).json({ error: message });
}

export function internalServerError(res: Response, error: any) {
    console.error('Internal Server Error:', error);
    return res.status(500).json({ error: 'Internal server error' });
}
