// Test setup file
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: '.env.local' });

// Extend Jest timeout for API calls
jest.setTimeout(30000);

// Global test configuration
declare global {
  var testConfig: {
    baseUrl: string;
    supabaseUrl: string | undefined;
    supabaseKey: string | undefined;
    groqKey: string | undefined;
    geminiKey: string | undefined;
  };
}

global.testConfig = {
  baseUrl: process.env.TEST_BASE_URL || 'http://localhost:3000',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  groqKey: process.env.GROQ_API_KEY,
  geminiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
};

// Console output formatting
console.log('\n🧪 MiroCortex Test Suite');
console.log('========================');
console.log(`📍 Base URL: ${global.testConfig.baseUrl}`);
console.log(`🗄️  Supabase: ${global.testConfig.supabaseUrl ? '✅ Configured' : '❌ Missing'}`);
console.log(`🤖 Groq AI: ${global.testConfig.groqKey ? '✅ Configured' : '❌ Missing'}`);
console.log(`💎 Gemini: ${global.testConfig.geminiKey ? '✅ Configured' : '❌ Missing'}`);
console.log('');
