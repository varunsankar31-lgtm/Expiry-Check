#!/usr/bin/env node
/**
 * ============================================================================
 *  EXPIRY CHECK — SIMPLE COMMAND CENTER (commands.mjs)
 * ============================================================================
 *  Usage:
 *    node commands.mjs start    -> Install packages if needed & start the app
 *    node commands.mjs restart  -> Stop existing local server & start fresh
 *    node commands.mjs reset    -> Clear build caches & reinstall clean state
 *    node commands.mjs build    -> Build production bundle into /dist
 *    node commands.mjs check    -> Run TypeScript code check
 *    node commands.mjs help     -> Show all available commands
 * ============================================================================
 */

import { execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const NPM_BIN = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function printHelp() {
  console.log(`
Expiry Check — Portable Command Center
--------------------------------------
  start     Install dependencies (if missing) and launch on http://localhost:${PORT}
  restart   Clear Vite cache, stop any old server on port ${PORT}, and start fresh
  reset     Clean build folders & caches and perform a fresh dependency install
  build     Compile an optimized production build
  check     Verify TypeScript types without emitting files
  help      Show this command list

Examples:
  node commands.mjs start
  node commands.mjs restart
  node commands.mjs reset
  node commands.mjs check
`);
}

function runSync(cmd, args) {
  const printable = `${cmd} ${args.join(' ')}`;
  console.log(`\n> ${printable}`);
  execSync(printable, { cwd: ROOT, stdio: 'inherit' });
}

function ensureDependencies() {
  const nodeModulesDir = path.join(ROOT, 'node_modules');
  if (!fs.existsSync(nodeModulesDir)) {
    console.log('First-time setup: installing project packages...');
    runSync(NPM_BIN, ['install']);
  }
}

function ensureEnvHint() {
  const envFile = path.join(ROOT, '.env');
  const exampleFile = path.join(ROOT, '.env.example');
  if (!fs.existsSync(envFile) && fs.existsSync(exampleFile)) {
    console.log(
      '\nTip: Offline Mode works immediately! For AI camera scanning, copy .env.example to .env and add your GEMINI_API_KEY.'
    );
  }
}

function clearCaches() {
  const targets = [
    path.join(ROOT, 'dist'),
    path.join(ROOT, 'node_modules', '.vite'),
    path.join(ROOT, '.vite'),
  ];
  for (const target of targets) {
    if (fs.existsSync(target)) {
      fs.rmSync(target, { recursive: true, force: true });
      console.log(`Cleared: ${path.relative(ROOT, target)}`);
    }
  }
}

function stopExistingPortServer() {
  try {
    if (process.platform === 'win32') {
      execSync(
        `for /f "tokens=5" %a in ('netstat -aon ^| find ":${PORT}" ^| find "LISTENING"') do taskkill /F /PID %a`,
        { stdio: 'ignore', shell: 'cmd.exe' }
      );
    } else {
      execSync(`lsof -ti tcp:${PORT} | xargs -r kill -9`, {
        stdio: 'ignore',
        shell: '/bin/bash',
      });
    }
    console.log(`Stopped previous process on port ${PORT}.`);
  } catch {
    // No existing server running on PORT — safe to continue
  }
}

function startDevApp() {
  ensureDependencies();
  ensureEnvHint();
  console.log(`\nLaunching Expiry Check at http://localhost:${PORT} ...`);
  console.log('Press Ctrl+C anytime to stop.\n');
  const child = spawn(NPM_BIN, ['run', 'dev'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  child.on('exit', (code) => {
    process.exit(code ?? 0);
  });
}

const command = (process.argv[2] || 'help').toLowerCase();

switch (command) {
  case 'start':
    startDevApp();
    break;

  case 'restart':
    console.log('Restarting Expiry Check cleanly...');
    stopExistingPortServer();
    clearCaches();
    startDevApp();
    break;

  case 'reset':
    console.log('Resetting Expiry Check caches and reinstalling packages...');
    stopExistingPortServer();
    clearCaches();
    runSync(NPM_BIN, ['install']);
    console.log('\nReset complete! Run "node commands.mjs start" to launch the app.');
    break;

  case 'build':
    ensureDependencies();
    runSync(NPM_BIN, ['run', 'build']);
    console.log('\nProduction build ready in ./dist');
    break;

  case 'check':
    ensureDependencies();
    runSync(NPM_BIN, ['run', 'lint']);
    console.log('\nTypeScript check passed with zero errors.');
    break;

  case 'help':
  case '-h':
  case '--help':
  default:
    printHelp();
    break;
}
