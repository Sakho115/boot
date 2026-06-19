import { useState, useRef, useEffect } from 'react';
import './index.css';

const modelsInfo = {
  'gpt-4': { name: 'GPT-4', role: 'The Logical Structurer', colorClass: 'avatar-gpt', initial: 'G' },
  'claude-3': { name: 'Claude 3.5', role: 'The Nuanced Writer', colorClass: 'avatar-claude', initial: 'C' },
  'gemini-1.5': { name: 'Gemini 1.5', role: 'The Creative Synthesizer', colorClass: 'avatar-gemini', initial: 'G' }
};

function App() {
  const [prompt, setPrompt] = useState('');
  const [isDebating, setIsDebating] = useState(false);
  const [transcript, setTranscript] = useState([]);
  const [councilState, setCouncilState] = useState({
    'gpt-4': { status: 'idle', content: null },
    'claude-3': { status: 'idle', content: null },
    'gemini-1.5': { status: 'idle', content: null }
  });
  const [finalPrompt, setFinalPrompt] = useState(null);
  
  const transcriptRef = useRef(null);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript]);

  const startDebate = async () => {
    if (!prompt.trim()) return;
    
    setIsDebating(true);
    setTranscript([]);
    setFinalPrompt(null);
    setCouncilState({
      'gpt-4': { status: 'idle', content: null },
      'claude-3': { status: 'idle', content: null },
      'gemini-1.5': { status: 'idle', content: null }
    });

    try {
      const response = await fetch('/api/debate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });

      // Simple way to handle SSE for the prototype using TextDecoder
      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        let currentEvent = null;
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.substring(7).trim();
          } else if (line.startsWith('data: ')) {
            const dataStr = line.substring(6).trim();
            if (dataStr) {
              try {
                const data = JSON.parse(dataStr);
                handleEvent(currentEvent, data);
              } catch (e) {
                console.error("Error parsing SSE data", e);
              }
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to start debate', err);
      setIsDebating(false);
    }
  };

  const handleEvent = (event, data) => {
    if (event === 'complete' || event === 'error') {
      setIsDebating(false);
      return;
    }

    if (event === 'update') {
      if (data.message && data.step !== 'synthesis_done') {
        setTranscript(prev => [...prev, {
          id: Date.now() + Math.random(),
          type: data.model ? 'model_msg' : 'system_msg',
          model: data.model,
          text: data.message
        }]);
      }

      if (data.step === 'critique_start') {
        setCouncilState(prev => ({
          ...prev,
          [data.model]: { status: 'thinking', content: null }
        }));
      } else if (data.step === 'critique_done') {
        setCouncilState(prev => ({
          ...prev,
          [data.model]: { status: 'done', content: data.critique }
        }));
      } else if (data.step === 'debate_msg') {
        setCouncilState(prev => ({
          ...prev,
          [data.model]: { status: 'talking', content: data.message }
        }));
      } else if (data.step === 'synthesis_done') {
        setFinalPrompt(data.finalPrompt);
      }
    }
  };

  return (
    <div className="app-container">
      <header>
        <h1>Council of LLMs</h1>
        <p className="subtitle">Let the AI titans debate and optimize your prompt</p>
      </header>

      <section className="input-section glass-panel" style={{ padding: '1.5rem' }}>
        <textarea 
          className="prompt-input"
          placeholder="Enter a rough draft of your prompt here..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isDebating}
        />
        <button 
          className="submit-btn" 
          onClick={startDebate} 
          disabled={isDebating || !prompt.trim()}
        >
          {isDebating ? 'Debating...' : 'Optimize'}
        </button>
      </section>

      <main className="main-content">
        <div className="council-grid glass-panel" style={{ padding: '1.5rem' }}>
          <h2 style={{ marginBottom: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem' }}>The Council</h2>
          
          {Object.entries(modelsInfo).map(([id, info]) => {
            const state = councilState[id];
            return (
              <div key={id} className="council-member glass-panel">
                <div className="member-header">
                  <div className={`member-avatar ${info.colorClass}`}>{info.initial}</div>
                  <div className="member-info">
                    <h3>{info.name}</h3>
                    <div className="member-role">{info.role}</div>
                  </div>
                </div>
                
                <div className="member-content">
                  {state.status === 'idle' && <span style={{ color: 'var(--text-muted)' }}>Waiting...</span>}
                  {(state.status === 'thinking' || state.status === 'talking') && (
                    <div className="typing-indicator">
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                    </div>
                  )}
                  {state.status === 'done' && state.content}
                  {state.status === 'talking' && state.content && (
                    <div style={{ marginTop: '0.5rem', fontStyle: 'italic', color: '#cbd5e1' }}>
                      "{state.content}"
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="transcript-area glass-panel">
          <div className="transcript-header">
            <span>Live Debate Transcript</span>
            {isDebating && <span className="status-badge">● Live</span>}
          </div>
          
          <div className="transcript-body" ref={transcriptRef}>
            {transcript.length === 0 && !finalPrompt && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '2rem' }}>
                Submit a prompt to start the council debate.
              </div>
            )}
            
            {transcript.map(msg => (
              <div key={msg.id} className={msg.type === 'system_msg' ? 'msg-system' : 'transcript-msg'}>
                {msg.type === 'model_msg' && (
                  <div className="msg-model" style={{ color: `var(--color-${msg.model.split('-')[0]})` }}>
                    {modelsInfo[msg.model]?.name || msg.model}
                  </div>
                )}
                <div className="msg-content">{msg.text}</div>
              </div>
            ))}

            {finalPrompt && (
              <div className="synthesis-result" style={{ animation: 'fadeIn 0.5s ease' }}>
                <div className="synthesis-title">
                  <span>✨</span> Final Synthesized Prompt
                </div>
                <pre className="synthesis-pre">{finalPrompt}</pre>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
