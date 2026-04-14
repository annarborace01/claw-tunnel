import http from 'node:http';
import { spawn } from 'node:child_process';

type Message = { role: string; content: string };

type ChatRequest = {
    model?: string;
    messages: Message[];
    max_tokens?: number;
};

function buildPrompt(messages: Message[]): string {
    const nonSystem = messages.filter(m => m.role !== 'system');
    if (nonSystem.length === 1) {
        return nonSystem[0].content;
    }
    // Multi-turn: format as conversation transcript
    return nonSystem.map(m => {
        const label = m.role === 'assistant' ? 'Assistant' : 'User';
        return `${label}: ${m.content}`;
    }).join('\n\n');
}

async function callClaude(body: ChatRequest): Promise<string> {
    const systemMessages = body.messages.filter(m => m.role === 'system');
    const systemPrompt = systemMessages.map(m => m.content).join('\n');
    const prompt = buildPrompt(body.messages);

    return new Promise((resolve, reject) => {
        const args = ['-p', '--output-format', 'json'];
        if (systemPrompt) {
            args.push('--system-prompt', systemPrompt);
        }
        args.push(prompt);

        const proc = spawn('claude', args);
        let stdout = '';
        let stderr = '';

        proc.stdout.on('data', (chunk: Buffer) => { stdout += chunk; });
        proc.stderr.on('data', (chunk: Buffer) => { stderr += chunk; });

        proc.on('close', code => {
            if (code !== 0) {
                reject(new Error(`claude exited with code ${code}: ${stderr}`));
                return;
            }
            try {
                const parsed = JSON.parse(stdout) as { is_error: boolean; result: string };
                if (parsed.is_error) {
                    reject(new Error(parsed.result || 'Claude returned an error'));
                    return;
                }
                resolve(parsed.result);
            } catch {
                reject(new Error(`Failed to parse claude output: ${stdout}`));
            }
        });
    });
}

async function handleChatCompletions(body: ChatRequest): Promise<object> {
    const content = await callClaude(body);

    return {
        id: `claw-${Date.now()}`,
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: body.model ?? 'claude',
        choices: [
            {
                index: 0,
                message: { role: 'assistant', content },
                finish_reason: 'stop',
            },
        ],
        usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    };
}

export function startServer(port: number): void {
    const server = http.createServer(async (req, res) => {
        if (req.method === 'POST' && req.url === '/chat/completions') {
            let raw = '';
            req.on('data', chunk => { raw += chunk; });
            req.on('end', async () => {
                try {
                    const body = JSON.parse(raw) as ChatRequest;
                    const result = await handleChatCompletions(body);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(result));
                } catch (err) {
                    const message = err instanceof Error ? err.message : String(err);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: { message, type: 'internal_error' } }));
                }
            });
        } else {
            res.writeHead(404, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: { message: 'Not found', type: 'not_found' } }));
        }
    });

    server.listen(port, '127.0.0.1', () => {
        console.log(`claw-tunnel listening on http://localhost:${port}`);
    });
}
