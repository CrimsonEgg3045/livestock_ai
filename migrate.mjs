// Database migration script for LiveStockAI
// Run with: DATABASE_URL="postgresql://..." node migrate.mjs

import pg from 'pg';
const { Client } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required. Keep database credentials in a server-side environment variable, never in this file.');
}

const client = new Client({
  connectionString,
  ssl: { rejectUnauthorized: true },
});

const migration = `
-- ============================================
-- LiveStockAI Database Schema Migration
-- ============================================

-- 1. PROFILES TABLE (user identity & role)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT DEFAULT 'farmer',
  farm_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  license_number TEXT,
  assigned_barns TEXT[],
  last_login_at TIMESTAMPTZ,
  last_login_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can view own profile' AND tablename = 'profiles') THEN
    CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can update own profile' AND tablename = 'profiles') THEN
    CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can insert own profile' AND tablename = 'profiles') THEN
    CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
  END IF;
END $$;


-- 2. ANIMALS TABLE (per-user livestock registry)
CREATE TABLE IF NOT EXISTS animals (
  id SERIAL PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Unnamed Animal',
  tag_number TEXT,
  species TEXT DEFAULT 'cattle',
  breed TEXT DEFAULT 'Standard',
  gender TEXT DEFAULT 'female',
  dob DATE,
  age INTEGER DEFAULT 1,
  weight NUMERIC DEFAULT 0,
  ideal_weight NUMERIC,
  pen_location TEXT,
  health_status TEXT DEFAULT 'healthy',
  health_score INTEGER DEFAULT 92,
  photo_url TEXT,
  bcs_score NUMERIC DEFAULT 3.5,
  collar_id TEXT,
  assigned_vet TEXT,
  last_checkup DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(owner_id, tag_number)
);

CREATE INDEX IF NOT EXISTS idx_animals_owner_id ON animals(owner_id);

ALTER TABLE animals ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users see own animals' AND tablename = 'animals') THEN
    CREATE POLICY "Users see own animals" ON animals FOR SELECT USING (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users insert own animals' AND tablename = 'animals') THEN
    CREATE POLICY "Users insert own animals" ON animals FOR INSERT WITH CHECK (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users update own animals' AND tablename = 'animals') THEN
    CREATE POLICY "Users update own animals" ON animals FOR UPDATE USING (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users delete own animals' AND tablename = 'animals') THEN
    CREATE POLICY "Users delete own animals" ON animals FOR DELETE USING (auth.uid() = owner_id);
  END IF;
END $$;


-- 3. APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  animal_id TEXT,
  animal_name TEXT,
  tag_number TEXT,
  species TEXT,
  farmer_name TEXT,
  farmer_email TEXT,
  farmer_phone TEXT,
  farm_name TEXT,
  veterinarian TEXT,
  appointment_date TEXT,
  appointment_time TEXT,
  reason TEXT,
  priority TEXT DEFAULT 'routine',
  notes TEXT,
  location TEXT,
  status TEXT DEFAULT 'confirmed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_owner_id ON appointments(owner_id);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users see own appointments' AND tablename = 'appointments') THEN
    CREATE POLICY "Users see own appointments" ON appointments FOR SELECT USING (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users insert own appointments' AND tablename = 'appointments') THEN
    CREATE POLICY "Users insert own appointments" ON appointments FOR INSERT WITH CHECK (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users update own appointments' AND tablename = 'appointments') THEN
    CREATE POLICY "Users update own appointments" ON appointments FOR UPDATE USING (auth.uid() = owner_id);
  END IF;
END $$;


-- 4. LOGIN LOGS TABLE (audit trail)
CREATE TABLE IF NOT EXISTS login_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  email TEXT,
  user_name TEXT,
  role TEXT,
  farm_name TEXT,
  phone TEXT,
  login_time TIMESTAMPTZ,
  login_method TEXT,
  status TEXT,
  ip_address TEXT,
  user_agent TEXT,
  device_info TEXT,
  session_id TEXT,
  location_hint TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE login_logs ENABLE ROW LEVEL SECURITY;

-- Replace the original permissive policies even on an already-migrated database.
DROP POLICY IF EXISTS "Users see own login logs" ON login_logs;
DROP POLICY IF EXISTS "Users insert login logs" ON login_logs;
DROP POLICY IF EXISTS "Users insert own login logs" ON login_logs;
DROP POLICY IF EXISTS "Users update own login logs" ON login_logs;

CREATE POLICY "Users see own login logs"
  ON login_logs FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid()::text);

CREATE POLICY "Users insert own login logs"
  ON login_logs FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid()::text);

CREATE POLICY "Users update own login logs"
  ON login_logs FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL AND user_id = auth.uid()::text)
  WITH CHECK (auth.uid() IS NOT NULL AND user_id = auth.uid()::text);


-- 5. HEALTH RECORDS TABLE (per-user)
CREATE TABLE IF NOT EXISTS health_records (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  animal_id TEXT,
  animal_name TEXT,
  tag_number TEXT,
  record_date DATE,
  category TEXT,
  title TEXT,
  description TEXT,
  veterinarian TEXT,
  status TEXT DEFAULT 'completed',
  attachments TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_health_records_owner_id ON health_records(owner_id);

ALTER TABLE health_records ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users see own health records' AND tablename = 'health_records') THEN
    CREATE POLICY "Users see own health records" ON health_records FOR SELECT USING (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users insert own health records' AND tablename = 'health_records') THEN
    CREATE POLICY "Users insert own health records" ON health_records FOR INSERT WITH CHECK (auth.uid() = owner_id);
  END IF;
END $$;


-- 6. VET CASES TABLE (per-user)
CREATE TABLE IF NOT EXISTS vet_cases (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  animal_id TEXT,
  animal_name TEXT,
  tag_number TEXT,
  species TEXT,
  farm_name TEXT,
  opened_date TIMESTAMPTZ DEFAULT NOW(),
  priority TEXT DEFAULT 'routine',
  status TEXT DEFAULT 'open',
  chief_complaint TEXT,
  diagnosis TEXT,
  assigned_vet TEXT,
  prescriptions JSONB DEFAULT '[]',
  clinical_notes JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vet_cases_owner_id ON vet_cases(owner_id);

ALTER TABLE vet_cases ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users see own vet cases' AND tablename = 'vet_cases') THEN
    CREATE POLICY "Users see own vet cases" ON vet_cases FOR SELECT USING (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users insert own vet cases' AND tablename = 'vet_cases') THEN
    CREATE POLICY "Users insert own vet cases" ON vet_cases FOR INSERT WITH CHECK (auth.uid() = owner_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users update own vet cases' AND tablename = 'vet_cases') THEN
    CREATE POLICY "Users update own vet cases" ON vet_cases FOR UPDATE USING (auth.uid() = owner_id);
  END IF;
END $$;
`;

async function main() {
  try {
    console.log('Connecting to Supabase PostgreSQL...');
    await client.connect();
    console.log('Connected. Running migration...');
    await client.query(migration);
    console.log('Migration completed successfully!');
    
    // Verify tables
    const res = await client.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    console.log('\nTables created:');
    res.rows.forEach(r => console.log('  -', r.table_name));
    
  } catch (err) {
    console.error('Migration error:', err.message);
  } finally {
    await client.end();
    console.log('\nDone.');
  }
}

main();
