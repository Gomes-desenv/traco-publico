import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, stat } from 'node:fs/promises';
import { extname } from 'node:path';

// Downloads land in .cache first: a retried transfer can never be spliced into a parser, and reruns skip it.
// Some government servers (INEP) reject non-browser user agents and stall on IPv6/HTTP2, hence the flags.
export async function baixar(url, { maxTime = 900 } = {}) {
  const destino = `.cache/arquivos/${createHash('sha1').update(url).digest('hex')}${extname(new URL(url).pathname) || '.json'}`;
  if (await stat(destino).then((info) => info.size > 0, () => false)) return destino;
  await mkdir('.cache/arquivos', { recursive: true });
  await new Promise((resolve, reject) => {
    const request = spawn('curl', [
      '-4', '--http1.1', '-gfsSL', '--compressed', '-A', 'Mozilla/5.0', '--retry', '4', '--retry-all-errors',
      '--connect-timeout', '20', '--max-time', String(maxTime), '-o', `${destino}.parcial`, url,
    ], { stdio: ['ignore', 'ignore', 'inherit'] });
    request.once('error', reject);
    request.once('close', (code) => code === 0 ? resolve() : reject(new Error(`curl (${code}): ${url}`)));
  });
  await rename(`${destino}.parcial`, destino);
  return destino;
}

export async function jsonEmCache(url) {
  return JSON.parse(await readFile(await baixar(url), 'utf8'));
}
