import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');
const postgresBin = path.join(rootDir, 'node_modules/@embedded-postgres/windows-x64/native/bin/postgres.exe');
const pgData = path.join(__dirname, '../.pgdata');

const action = process.argv[2] || 'start';

if (action === 'start') {
  console.log(`Starting PostgreSQL with data directory ${pgData}...`);
  const child = spawn(postgresBin, ['-D', pgData], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  console.log('PostgreSQL started in background.');
}
