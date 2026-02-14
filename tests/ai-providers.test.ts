/**
 * MiroCortex AI Provider Tests
 * Tests Groq and Gemini API connectivity
 */

describe('AI Providers', () => {
  describe('Groq API', () => {
    const GROQ_API_KEY = process.env.GROQ_API_KEY;

    test('should have Groq API key configured', () => {
      expect(GROQ_API_KEY).toBeDefined();
      expect(GROQ_API_KEY?.length).toBeGreaterThan(10);
      console.log('✅ Groq API key is configured');
    });

    test('should connect to Groq API successfully', async () => {
      if (!GROQ_API_KEY) {
        console.log('⏭️  Skipping - no Groq API key');
        return;
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: 'Say "test successful" in exactly 2 words.' }],
          max_tokens: 10,
        }),
      });

      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(data.choices).toBeDefined();
      expect(data.choices[0].message.content).toBeDefined();
      
      console.log(`🤖 Groq Response: ${data.choices[0].message.content}`);
      console.log(`📊 Model: ${data.model}`);
      console.log(`⚡ Tokens used: ${data.usage?.total_tokens || 'N/A'}`);
    }, 30000);

    test('should list available Groq models', async () => {
      if (!GROQ_API_KEY) {
        console.log('⏭️  Skipping - no Groq API key');
        return;
      }

      const response = await fetch('https://api.groq.com/openai/v1/models', {
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
        },
      });

      expect(response.status).toBe(200);
      
      const data = await response.json();
      const models = data.data?.map((m: any) => m.id) || [];
      
      console.log('📋 Available Groq models:');
      models.slice(0, 5).forEach((m: string) => console.log(`   - ${m}`));
      
      expect(models).toContain('llama-3.3-70b-versatile');
    });
  });

  describe('Gemini API (Embeddings)', () => {
    const GEMINI_API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    test('should have Gemini API key configured', () => {
      expect(GEMINI_API_KEY).toBeDefined();
      expect(GEMINI_API_KEY?.length).toBeGreaterThan(10);
      console.log('✅ Gemini API key is configured');
    });

    test('should generate embeddings successfully', async () => {
      if (!GEMINI_API_KEY) {
        console.log('⏭️  Skipping - no Gemini API key');
        return;
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'models/gemini-embedding-001',
            content: { parts: [{ text: 'Test embedding for MiroCortex' }] },
            outputDimensionality: 768,
          }),
        }
      );

      if (response.status === 429) {
        console.log('⚠️  Gemini rate limited - this is expected with free tier');
        return;
      }

      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(data.embedding?.values).toBeDefined();
      expect(data.embedding.values.length).toBe(768);
      
      console.log(`✅ Generated 768-dim embedding successfully`);
      console.log(`📊 First 5 values: [${data.embedding.values.slice(0, 5).map((v: number) => v.toFixed(4)).join(', ')}...]`);
    }, 30000);
  });
});
