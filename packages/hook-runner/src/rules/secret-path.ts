import { basename } from 'node:path';

/** Examples are exempt only at the terminal suffix; .env.example.local is live. */
export function isSecretEnvironment(path: string): boolean {
  const base = basename(path.replaceAll('\\', '/').toLowerCase());
  return /^\.env(?:\..+)?$/.test(base) && !/\.(?:example|sample|template|dist)$/.test(base);
}

/**
 * Why writing this path would touch a secret, or undefined. Shared by the 8.x
 * protected-file rule and the 9.0 secret guard, so both refuse the same files.
 * `shellWrite` marks a shell target, whose content is unavailable to inspect.
 */
export function secretPathReason(path: string, shellWrite: boolean): string | undefined {
  const base = basename(path.replaceAll('\\', '/').toLowerCase());
  if (isSecretEnvironment(path)) return 'environment file with secrets';
  if (/\.(?:pem|key|p12|pfx|keystore|jks|asc)$/.test(base) || /^id_(?:rsa|ed25519|ecdsa|dsa)$/.test(base)) {
    return 'private key / certificate';
  }
  if (/(?:\.npmrc|\.netrc|\.pgpass)$/.test(base)) return 'credential file';
  const sourceModule = /\.(?:[cm]?[jt]s|[jt]sx)$/.test(base);
  if (!base.endsWith('.md') && (!sourceModule || shellWrite) && /(?:secret|credential)/.test(base)) {
    return sourceModule && shellWrite
      ? 'credential-named source module with unavailable shell content; use Write/Edit or apply_patch'
      : 'credential file';
  }
  return undefined;
}
