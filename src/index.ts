#!/usr/bin/env node

import { Command } from 'commander';
import { startServer } from './server.js';

const program = new Command();

program
    .name('claw-tunnel')
    .description('Local proxy that forwards OpenAI-compatible requests to Claude')
    .version('0.1.0');

program
    .command('claude')
    .description('Start the Claude proxy server')
    .option('--port <port>', 'Port to listen on', '10240')
    .action((opts: { port: string }) => {
        const port = parseInt(opts.port, 10);
        if (isNaN(port) || port < 1 || port > 65535) {
            console.error('Invalid port number');
            process.exit(1);
        }
        startServer(port);
    });

program.parseAsync(process.argv).catch(err => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
});
