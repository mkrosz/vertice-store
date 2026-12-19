import { defineConfig, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';

const page = (p: string) => resolve(import.meta.dirname, p);

/** só no dev: a bancada miniaturas.html grava as imagens em public/thumbs */
const saveThumbs = (): Plugin => ({
  name: 'vt-save-thumbs',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__thumb', (req, res) => {
      const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
      if (req.method !== 'POST' || !/^[a-z0-9-]+--[a-z0-9-]+\.webp$/.test(name)) {
        res.statusCode = 400;
        return res.end();
      }
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const dir = page('public/thumbs');
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, name), Buffer.concat(chunks));
        res.end('ok');
      });
    });
    // a bancada mascaras.html grava a linha da sola de cada modelo
    server.middlewares.use('/__mask', (req, res) => {
      const name = new URL(req.url ?? '', 'http://x').searchParams.get('name') ?? '';
      if (req.method !== 'POST' || !/^m\d\d\.json$/.test(name)) {
        res.statusCode = 400;
        return res.end();
      }
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const dir = page('public/models/sketchfab/soles');
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, name), Buffer.concat(chunks));
        res.end('ok');
      });
    });
  },
});

/**
 * Troca de página: até o JS montar a cortina, a página nova aparecia crua por um instante
 * (no dev, sem CSS nenhum). Este trecho no <head> roda antes do primeiro quadro: se viemos
 * de um link do site, cobre a tela com a cor da cortina (brasa) e o main.ts tira a capa
 * assim que a cortina de verdade está no lugar. Fundo asfalto evita o clarão branco.
 */
const transitionCover = (): Plugin => ({
  name: 'vt-transition-cover',
  transformIndexHtml: () => [
    { tag: 'style', injectTo: 'head-prepend', children: 'html{background:#0E0E0F}html.vt-enter::after{content:"";position:fixed;inset:0;z-index:2147483647;background:#FF4A1C}' },
    { tag: 'script', injectTo: 'head-prepend', children: "try{if(sessionStorage.getItem('vt-transition')==='1'){var d=document.documentElement;d.classList.add('vt-enter');setTimeout(function(){d.classList.remove('vt-enter')},4000)}}catch(e){}" },
  ],
});

export default defineConfig({
  plugins: [saveThumbs(), transitionCover()],
  server: { host: '127.0.0.1', port: 5180 },
  build: {
    rollupOptions: {
      input: {
        home: page('index.html'),
        loja: page('loja/index.html'),
        produto: page('produto/index.html'),
        apice: page('apice/index.html'),
        marca: page('marca/index.html'),
        carrinho: page('carrinho/index.html'),
      },
    },
  },
});
