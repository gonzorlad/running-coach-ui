'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [showReport, setShowReport] = useState(false);

  async function sendMessage() {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      });

      const data = await response.json();
      setMessages([...newMessages, { role: 'assistant', content: data.content }]);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  }

  async function generateReport() {
    setReportLoading(true);
    setShowReport(true);
    setReport('');

    try {
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();
      setReport(data.report);
    } catch (error) {
      console.error('Error:', error);
      setReport('Error generating report.');
    } finally {
      setReportLoading(false);
    }
  }

  return (
    <main className="flex flex-col h-screen max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Running Coach</h1>
        <button
          onClick={generateReport}
          disabled={reportLoading}
          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
        >
          {reportLoading ? 'Generating...' : 'Weekly Report'}
        </button>
      </div>

      {showReport && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-semibold text-green-800">Weekly Report</h2>
            <button
              onClick={() => setShowReport(false)}
              className="text-green-600 text-sm"
            >
              Close
            </button>
          </div>
          {reportLoading ? (
            <p className="text-green-600 text-sm">Analysing your training...</p>
          ) : (
            <div className="prose prose-sm max-w-none text-gray-800">
              <ReactMarkdown>{report}</ReactMarkdown>
            </div>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {messages.length === 0 && (
          <p className="text-gray-400 text-center mt-20">
            Ask me about your training, recent runs, or recovery.
          </p>
        )}
        {messages.map((message, i) => (
          <div
            key={i}
            className={`p-3 rounded-lg max-w-prose ${
              message.role === 'user'
                ? 'bg-blue-600 text-white ml-auto'
                : 'bg-gray-100 text-gray-900'
            }`}
          >
            <ReactMarkdown>
              {message.content}
            </ReactMarkdown>
          </div>
        ))}
        {loading && (
          <div className="bg-gray-100 text-gray-900 p-3 rounded-lg max-w-prose">
            <p className="text-gray-400">Thinking...</p>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="How have my last few runs been?"
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={loading}
        />
        <button
          onClick={sendMessage}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </main>
  );
}