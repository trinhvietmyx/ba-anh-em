import { preview } from 'vite';

const server = await preview({
  preview: { port: Number(process.env.BAE_PREVIEW_PORT ?? 4173) },
});
server.printUrls();
