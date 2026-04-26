import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();
    const lastMessage = messages[messages.length - 1].content;

    console.log('Sending to Mastra:', lastMessage);

    const response = await fetch('http://localhost:4111/api/agents/running-coach/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: lastMessage }],
      }),
    });

    console.log('Mastra response status:', response.status);
    const text = await response.text();
    console.log('Mastra raw response:', text.slice(0, 200));

    const data = JSON.parse(text);
    return Response.json({ content: data.text });

  } catch (error) {
    console.error('API route error:', error);
    return Response.json({ content: 'Error connecting to agent.' }, { status: 500 });
  }
}