const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const models = [
  { id: 'gpt-4', name: 'GPT-4 (OpenAI)', role: 'The Logical Structurer' },
  { id: 'claude-3', name: 'Claude 3.5 (Anthropic)', role: 'The Nuanced Writer' },
  { id: 'gemini-1.5', name: 'Gemini 1.5 (Google)', role: 'The Creative Synthesizer' }
];

async function runCouncilDebate(originalPrompt, onUpdate) {
  onUpdate({ step: 'init', message: 'Council is assembling to review the prompt...' });
  await sleep(1500);

  // 1. Critique Phase
  onUpdate({ step: 'phase1_start', message: 'Phase 1: Independent Critiques' });
  
  const critiques = [];
  for (const model of models) {
    onUpdate({ step: 'critique_start', model: model.id, message: `${model.name} is analyzing the prompt...` });
    await sleep(2000); // Simulate API latency
    
    let critiqueText = '';
    if (model.id === 'gpt-4') {
      critiqueText = `The prompt lacks structural constraints. You need to specify the format (e.g., JSON, markdown) and the exact steps the model should take. I suggest adding a "Step-by-step thinking" requirement.`;
    } else if (model.id === 'claude-3') {
      critiqueText = `The tone and persona are undefined. The prompt would be much more effective if we assign a specific expert role to the AI. Also, we should add some context about the target audience.`;
    } else {
      critiqueText = `This prompt is too rigid. We should allow some room for creative problem-solving while providing a few diverse examples (few-shot prompting) to guide the expected output style.`;
    }

    critiques.push({ model: model.name, text: critiqueText });
    onUpdate({ step: 'critique_done', model: model.id, critique: critiqueText });
  }

  // 2. Debate Phase
  onUpdate({ step: 'phase2_start', message: 'Phase 2: Council Debate' });
  await sleep(1500);
  
  onUpdate({ step: 'debate_msg', model: 'gpt-4', message: `Claude makes a good point about persona, but Gemini's idea of "room for creativity" contradicts my structural constraints. We need a balance: Strict format, but creative content.` });
  await sleep(3500);

  onUpdate({ step: 'debate_msg', model: 'claude-3', message: `I agree with GPT-4. Let's use few-shot examples (as Gemini suggested) to demonstrate the strict format, which frees up the instructions to focus on the persona and creative tone.` });
  await sleep(3500);

  // 3. Synthesis Phase
  onUpdate({ step: 'phase3_start', message: 'Phase 3: Final Synthesis' });
  await sleep(1500);
  
  onUpdate({ step: 'synthesis_start', model: 'gemini-1.5', message: `Synthesizing the final prompt based on the council's consensus...` });
  await sleep(4000);

  const synthesizedPrompt = `You are a world-class expert in this domain. 
Your task is to: "${originalPrompt}"

Please follow these constraints strictly:
1. Think step-by-step before answering.
2. Maintain a highly creative and engaging tone appropriate for the target audience.
3. Output your final response in Markdown format.

Here is an example of the expected style:
[Example Input] -> [Example Output]`;

  onUpdate({ step: 'synthesis_done', finalPrompt: synthesizedPrompt });
}

module.exports = {
  runCouncilDebate
};
