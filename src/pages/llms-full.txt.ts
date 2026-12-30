// The whole shop as plain text, for AI assistants that read one file.
import { summary } from './llms.txt';
export const GET = () => new Response(summary(true), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
