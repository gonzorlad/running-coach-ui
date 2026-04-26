import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  const { messages } = await req.json();
  const lastMessage = messages[messages.length - 1].content.toLowerCase();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(data: object) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      }

      try {
        // Step 1 — classify intent and send initial status
        send({ type: 'step', text: 'Reading your question...' });
        await new Promise(r => setTimeout(r, 300));

        const isRunQuestion = lastMessage.includes('run') || lastMessage.includes('pace') || lastMessage.includes('heart') || lastMessage.includes('km') || lastMessage.includes('session');
        const isLoadQuestion = lastMessage.includes('overtrain') || lastMessage.includes('load') || lastMessage.includes('fatigue') || lastMessage.includes('volume') || lastMessage.includes('week');

        if (isRunQuestion) {
          send({ type: 'step', text: 'Connecting to Strava...' });
          await new Promise(r => setTimeout(r, 400));
          send({ type: 'step', text: 'Fetching your recent runs...' });
        } else if (isLoadQuestion) {
          send({ type: 'step', text: 'Connecting to Strava...' });
          await new Promise(r => setTimeout(r, 400));
          send({ type: 'step', text: 'Calculating training load and weekly volume...' });
        } else {
          send({ type: 'step', text: 'Analysing your question...' });
        }

        // Step 2 — call Mastra
        const response = await fetch('http://localhost:4111/api/agents/running-coach/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages }),
        });

        const data = await response.json();

        // Step 3 — parse actual tool calls and show what happened
        const steps = data.steps || [];
        const toolCalls: { toolName: string, args: object }[] = [];

        for (const step of steps) {
          const calls = step.toolCalls || [];
          for (const tc of calls) {
            const toolName = tc.payload?.toolName || tc.toolName;
            const args = tc.payload?.args || {};
            toolCalls.push({ toolName, args });
          }
        }

        if (toolCalls.length > 0) {
          for (const tc of toolCalls) {
            if (tc.toolName === 'getStravaRunsTool') {
              const limit = (tc.args as any).limit || 10;
              const runType = (tc.args as any).run_type;
              send({ type: 'step', text: `Retrieved ${limit} runs${runType ? ` (${runType} only)` : ''}` });
            } else if (tc.toolName === 'getTrainingLoadTool') {
              send({ type: 'step', text: 'Computed weekly volume, intensity and recovery signals' });
            }
          }
          await new Promise(r => setTimeout(r, 300));
          send({ type: 'step', text: `Analysing with Claude...` });
          await new Promise(r => setTimeout(r, 300));
          send({ type: 'step', text: 'Response ready' });
        }

        send({ type: 'done', text: data.text });

      } catch (error) {
        console.error(error);
        send({ type: 'error', text: 'Error connecting to agent.' });
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}