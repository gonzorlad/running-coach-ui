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
  const [statusText, setStatusText] = useState('');
  const [traces, setTraces] = useState<{toolName: string, args: object}[]>([]);
  const [steps, setSteps] = useState<string[]>([]);
  const [messageSteps, setMessageSteps] = useState<Record<number, string[]>>({});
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
    setStatusText('');
    setTraces([]);
    setSteps([]);

    let currentSteps: string[] = [];

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      });

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));

            if (event.type === 'step') {
              currentSteps = [...currentSteps, event.text];
              setSteps(currentSteps);
            } else if (event.type === 'status') {
              setStatusText(event.text);
            } else if (event.type === 'trace') {
              setTraces(prev => [...prev, { toolName: event.toolName, args: event.args }]);
            } else if (event.type === 'done') {
              setMessages(prev => {
                const newIndex = prev.length;
                setMessageSteps(ms => ({ ...ms, [newIndex]: currentSteps }));
                return [...prev, { role: 'assistant', content: event.text }];
              });
              setStatusText('');
            } else if (event.type === 'error') {
              setMessages(prev => [...prev, { role: 'assistant', content: event.text }]);
              setStatusText('');
            }
          } catch {}
        }
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
      setTraces([]);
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
    <>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #F2F2F7;
          color: #1C1C1E;
          font-family: -apple-system, 'SF Pro Text', system-ui, sans-serif;
          font-weight: 400;
          -webkit-font-smoothing: antialiased;
        }

        .container {
          max-width: 680px;
          margin: 0 auto;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          padding: 0 20px;
        }

        .header {
          padding: 52px 0 28px;
          margin-bottom: 20px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
        }

        .eyebrow {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.10em;
          text-transform: uppercase;
          color: #8E8E93;
          margin-bottom: 6px;
        }

        .title {
          font-family: -apple-system, 'SF Pro Display', system-ui, sans-serif;
          font-size: 34px;
          line-height: 1.1;
          color: #1C1C1E;
          letter-spacing: -0.6px;
        }

        .title-light { font-weight: 300; }
        .title-medium { font-weight: 500; }

        .report-btn {
          font-family: -apple-system, system-ui, sans-serif;
          font-size: 14px;
          font-weight: 500;
          background: #1C1C1E;
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 980px;
          cursor: pointer;
          transition: opacity 0.2s;
          white-space: nowrap;
          -webkit-font-smoothing: antialiased;
        }

        .report-btn:hover { opacity: 0.75; }
        .report-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        .report-panel {
          background: #fff;
          border-radius: 20px;
          padding: 28px;
          margin-bottom: 16px;
          animation: fadeIn 0.3s ease;
          box-shadow: 0 2px 12px rgba(0,0,0,0.06);
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .report-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 16px;
          border-bottom: 1px solid #F2F2F7;
        }

        .report-label {
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.10em;
          text-transform: uppercase;
          color: #8E8E93;
        }

        .close-btn {
          font-family: -apple-system, system-ui, sans-serif;
          background: #F2F2F7;
          border: none;
          font-size: 13px;
          font-weight: 500;
          color: #8E8E93;
          cursor: pointer;
          padding: 4px 12px;
          border-radius: 980px;
          transition: color 0.2s;
        }

        .close-btn:hover { color: #1C1C1E; }

        .report-content {
          font-size: 15px;
          line-height: 1.75;
          color: #2C2C2E;
        }

        .report-content h1,
        .report-content h2,
        .report-content h3 {
          font-family: -apple-system, 'SF Pro Display', system-ui, sans-serif;
          font-weight: 600;
          color: #1C1C1E;
          margin: 18px 0 6px;
          letter-spacing: -0.2px;
        }

        .report-content h1 { font-size: 20px; }
        .report-content h2 { font-size: 17px; }
        .report-content strong { font-weight: 600; }
        .report-content ul { padding-left: 20px; margin: 8px 0; }
        .report-content li { margin: 4px 0; }
        .report-content p { margin: 6px 0; }

        .generating {
          font-size: 14px;
          color: #8E8E93;
          font-weight: 400;
        }

        .messages {
          flex: 1;
          overflow-y: auto;
          padding-bottom: 24px;
        }

        .empty-state {
          text-align: center;
          padding: 80px 0;
        }

        .empty-state p {
          font-family: -apple-system, 'SF Pro Display', system-ui, sans-serif;
          font-size: 20px;
          font-weight: 300;
          color: #C7C7CC;
          line-height: 1.55;
          letter-spacing: -0.2px;
        }

        .message {
          margin-bottom: 16px;
          animation: fadeIn 0.2s ease;
        }

        .message-user {
          display: flex;
          justify-content: flex-end;
        }

        .message-user .bubble {
          background: #1C1C1E;
          color: #fff;
          padding: 12px 16px;
          border-radius: 18px 18px 4px 18px;
          font-size: 15px;
          line-height: 1.5;
          max-width: 80%;
        }

        .message-assistant .bubble {
          background: #fff;
          border-radius: 18px 18px 18px 4px;
          padding: 16px 20px;
          font-size: 15px;
          line-height: 1.75;
          color: #2C2C2E;
          max-width: 100%;
          box-shadow: 0 1px 6px rgba(0,0,0,0.06);
        }

        .message-assistant .bubble h1,
        .message-assistant .bubble h2,
        .message-assistant .bubble h3 {
          font-family: -apple-system, 'SF Pro Display', system-ui, sans-serif;
          font-weight: 600;
          color: #1C1C1E;
          margin: 14px 0 4px;
          letter-spacing: -0.2px;
        }

        .message-assistant .bubble h1 { font-size: 18px; }
        .message-assistant .bubble h2 { font-size: 16px; }
        .message-assistant .bubble strong { font-weight: 600; }
        .message-assistant .bubble ul { padding-left: 20px; margin: 8px 0; }
        .message-assistant .bubble li { margin: 4px 0; }
        .message-assistant .bubble p { margin: 4px 0; }

        .thinking {
          background: #fff;
          border-radius: 18px 18px 18px 4px;
          padding: 14px 18px;
          font-size: 13px;
          color: #8E8E93;
          font-weight: 400;
          box-shadow: 0 1px 6px rgba(0,0,0,0.06);
          display: inline-block;
          min-width: 200px;
        }

        .trace-steps {
          margin-top: 8px;
          padding-left: 2px;
        }

        .trace-step {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 4px;
          font-size: 11px;
          color: #C7C7CC;
        }

        .input-area {
          padding: 16px 0 40px;
        }

        .input-row {
          display: flex;
          gap: 8px;
          align-items: center;
          background: #fff;
          border-radius: 16px;
          padding: 8px 8px 8px 16px;
          box-shadow: 0 1px 6px rgba(0,0,0,0.08);
        }

        .input-field {
          flex: 1;
          font-family: -apple-system, system-ui, sans-serif;
          font-size: 15px;
          font-weight: 400;
          border: none;
          background: none;
          color: #1C1C1E;
          outline: none;
          padding: 6px 0;
        }

        .input-field::placeholder { color: #C7C7CC; }

        .send-btn {
          font-family: -apple-system, system-ui, sans-serif;
          font-size: 14px;
          font-weight: 500;
          background: #1C1C1E;
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 980px;
          cursor: pointer;
          transition: opacity 0.2s;
          white-space: nowrap;
          -webkit-font-smoothing: antialiased;
        }

        .send-btn:hover { opacity: 0.75; }
        .send-btn:disabled { opacity: 0.3; cursor: not-allowed; }

        .suggestions {
          display: flex;
          gap: 8px;
          margin-top: 12px;
          flex-wrap: wrap;
        }

        .suggestion {
          font-family: -apple-system, system-ui, sans-serif;
          font-size: 13px;
          font-weight: 400;
          color: #8E8E93;
          background: #fff;
          border: none;
          padding: 7px 14px;
          border-radius: 980px;
          cursor: pointer;
          transition: all 0.2s;
          box-shadow: 0 1px 4px rgba(0,0,0,0.06);
        }

        .suggestion:hover {
          background: #1C1C1E;
          color: #fff;
        }
      `}</style>

      <div className="container">
        <header className="header">
          <div className="header-left">
            <p className="eyebrow">Personal Training Intelligence</p>
            <h1 className="title">
              <span className="title-light">Running </span>
              <span className="title-medium">Coach</span>
            </h1>
          </div>
          <button
            className="report-btn"
            onClick={generateReport}
            disabled={reportLoading}
          >
            {reportLoading ? 'Generating...' : 'Weekly Report'}
          </button>
        </header>

        {showReport && (
          <div className="report-panel">
            <div className="report-header">
              <span className="report-label">Weekly Analysis</span>
              <button className="close-btn" onClick={() => setShowReport(false)}>
                Dismiss
              </button>
            </div>
            {reportLoading ? (
              <p className="generating">Analysing your training week...</p>
            ) : (
              <div className="report-content">
                <ReactMarkdown>{report}</ReactMarkdown>
              </div>
            )}
          </div>
        )}

        <div className="messages">
          {messages.length === 0 && (
            <div className="empty-state">
              <p>Ask me anything<br />about your training.</p>
            </div>
          )}
          {messages.map((message, i) => (
            <div
              key={i}
              className={`message ${message.role === 'user' ? 'message-user' : 'message-assistant'}`}
            >
              <div className="bubble">
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
              {message.role === 'assistant' && messageSteps[i] && messageSteps[i].length > 0 && (
                <div className="trace-steps">
                  {messageSteps[i].map((s, j) => (
                    <div key={j} className="trace-step">
                      <span>✓</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="message message-assistant">
              <div className="thinking">
                {steps.length > 0 ? (
                  <div>
                    {steps.map((s, i) => (
                      <div key={i} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        marginBottom: 6,
                        opacity: i === steps.length - 1 ? 1 : 0.4,
                        fontSize: i === steps.length - 1 ? 13 : 12,
                        transition: 'opacity 0.3s',
                      }}>
                        <span style={{ color: i === steps.length - 1 ? '#1C1C1E' : '#C7C7CC' }}>
                          {i === steps.length - 1 ? '→' : '✓'}
                        </span>
                        <span style={{ fontStyle: 'normal', color: i === steps.length - 1 ? '#8E8E93' : '#C7C7CC' }}>
                          {s}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  statusText || 'Thinking...'
                )}
              </div>
            </div>
          )}
        </div>

        <div className="input-area">
          <div className="input-row">
            <input
              className="input-field"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask about your training..."
              disabled={loading}
            />
            <button
              className="send-btn"
              onClick={sendMessage}
              disabled={loading}
            >
              Send
            </button>
          </div>
          <div className="suggestions">
            {['How have my last few runs been?', 'Am I overtraining?', 'What should I focus on next week?'].map((s) => (
              <button
                key={s}
                className="suggestion"
                onClick={() => { setInput(s); }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}