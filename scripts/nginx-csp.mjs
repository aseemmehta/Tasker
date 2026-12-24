// Prints the nginx line for the CSP header. Used by the Docker build:  node scripts/nginx-csp.mjs > csp.conf
import { buildCsp } from './csp.mjs';

process.stdout.write(`add_header Content-Security-Policy "${buildCsp(process.env.VITE_API_URL, { header: true })}" always;\n`);
