import { NextRequest } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const response = await fetch('http://localhost:4111/api/workflows/weekly-report/start-async', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputData: {} }),
    });

    const text = await response.text();
    console.log('Workflow response:', text.slice(0, 500));
    const data = JSON.parse(text);

    const report = data.result?.report || data.report || 'No report generated.';
    return Response.json({ report });

  } catch (error) {
    console.error('Workflow error:', error);
    return Response.json({ report: 'Error generating report.' }, { status: 500 });
  }
}