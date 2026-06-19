const express = require('express');
const cors = require('cors');
const { runCouncilDebate } = require('./services/llmOrchestrator');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/debate', async (req, res) => {
  const { prompt } = req.body;
  
  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // We use Server-Sent Events (SSE) to stream the debate progress to the client
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // flush the headers to establish SSE with client

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    await runCouncilDebate(prompt, (update) => {
      sendEvent('update', update);
    });
    sendEvent('complete', { message: 'Debate finished' });
  } catch (error) {
    console.error('Error in debate:', error);
    sendEvent('error', { message: 'An error occurred during the debate' });
  } finally {
    res.end();
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
