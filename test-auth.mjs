import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://orhxzihmmkmxqcxawgje.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9yaHh6aWhtbWtteHFjeGF3Z2plIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzMDMyNzUsImV4cCI6MjA5NDg3OTI3NX0.Bpwke3F9S9FjhfI4inLLIHTuIRS1n1sHZhfWyyVUl9s'
);

async function testAuth() {
  console.log('Testing SignUp...');
  const res1 = await supabase.auth.signUp({
    email: 'test_user_123@example.com',
    password: 'password123',
    options: {
      data: { username: 'testuser' }
    }
  });
  console.log('SignUp Res:', res1.error ? res1.error.message : 'Success!');

  console.log('Testing SignIn...');
  const res2 = await supabase.auth.signInWithPassword({
    email: 'test_user_123@example.com',
    password: 'password123'
  });
  console.log('SignIn Res:', res2.error ? res2.error.message : 'Success!');
}

testAuth();
