import { supabase, SUPABASE_URL } from '../lib/supabase';
import { Animal, AnimalSpecies, HealthStatus } from '../types/livestock';

export interface CsvParsedAnimalRow {
  name: string;
  tagNumber: string;
  species: AnimalSpecies;
  breed: string;
  ageMonths: number;
  weightKg: number;
  gender: 'male' | 'female';
  healthStatus: HealthStatus;
  healthScore: number;
  penLocation: string;
  assignedVet: string;
  raw: Record<string, string>;
}

export interface CsvTransferProgress {
  total: number;
  current: number;
  success: number;
  updated: number;
  failed: number;
  logs: Array<{
    type: 'success' | 'warning' | 'error' | 'info';
    message: string;
    tag?: string;
  }>;
  isComplete: boolean;
  error?: string;
}

/**
 * Standard RFC-4180 CSV parser handling quoted cells, line breaks, commas, and BOM characters
 */
export function parseCSVText(csvText: string): { headers: string[]; rows: Record<string, string>[] } {
  if (!csvText || !csvText.trim()) {
    return { headers: [], rows: [] };
  }

  // Remove UTF-8 BOM if present
  let cleanText = csvText.charCodeAt(0) === 0xfeff ? csvText.slice(1) : csvText;

  // Split lines while preserving newlines inside quotes
  const lines: string[] = [];
  let currentLine = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentLine += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      if (currentLine.trim()) {
        lines.push(currentLine);
      }
      currentLine = '';
    } else {
      currentLine += char;
    }
  }
  if (currentLine.trim()) {
    lines.push(currentLine);
  }

  if (lines.length === 0) return { headers: [], rows: [] };

  // Parse header row
  const headers = parseCSVLine(lines[0]);
  const parsedRows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    // Skip empty lines or comment lines
    if (!lines[i].trim() || lines[i].startsWith('---') || lines[i].startsWith('===')) continue;

    const values = parseCSVLine(lines[i]);
    const rowObj: Record<string, string> = {};

    headers.forEach((header, idx) => {
      const normalizedHeader = header.trim();
      rowObj[normalizedHeader] = (values[idx] || '').trim();
    });

    if (Object.values(rowObj).some((val) => val.length > 0)) {
      parsedRows.push(rowObj);
    }
  }

  return { headers, rows: parsedRows };
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Normalizes species strings from CSV into supported AnimalSpecies
 */
export function normalizeSpecies(raw: string): AnimalSpecies {
  const lower = (raw || '').toLowerCase().trim();
  if (lower.includes('dairy') || lower.includes('holstein') || lower.includes('jersey') || lower.includes('milk')) return 'dairy';
  if (lower.includes('cattle') || lower.includes('angus') || lower.includes('bovine') || lower.includes('beef') || lower.includes('cow') || lower.includes('bull') || lower.includes('heifer') || lower.includes('steer') || lower.includes('calf')) return 'cattle';
  if (lower.includes('sheep') || lower.includes('suffolk') || lower.includes('dorper') || lower.includes('ram') || lower.includes('ewe') || lower.includes('lamb')) return 'sheep';
  if (lower.includes('goat') || lower.includes('boer') || lower.includes('nubian') || lower.includes('caprine') || lower.includes('buck') || lower.includes('doe')) return 'goat';
  if (lower.includes('swine') || lower.includes('pig') || lower.includes('hog') || lower.includes('yorkshire') || lower.includes('duroc') || lower.includes('boar') || lower.includes('sow')) return 'swine';
  if (lower.includes('equine') || lower.includes('horse') || lower.includes('mare') || lower.includes('stallion') || lower.includes('gelding') || lower.includes('quarter')) return 'equine';
  return 'cattle';
}

/**
 * Normalizes health status strings from CSV into supported HealthStatus
 */
export function normalizeHealthStatus(raw: string): HealthStatus {
  const lower = (raw || '').toLowerCase().trim();
  if (lower.includes('crit') || lower.includes('danger') || lower.includes('severe') || lower.includes('emergency')) return 'critical';
  if (lower.includes('quaran') || lower.includes('iso') || lower.includes('isolate') || lower.includes('withhold')) return 'quarantine';
  if (lower.includes('obs') || lower.includes('warn') || lower.includes('monitor') || lower.includes('alert')) return 'observation';
  return 'healthy';
}

/**
 * Maps arbitrary CSV key-value row to normalized Animal structure
 */
export function mapCsvRowToAnimal(row: Record<string, string>, index: number): CsvParsedAnimalRow {
  // Find fields by loose matching key names
  const findValue = (possibleKeys: string[], defaultValue: string = ''): string => {
    const keys = Object.keys(row);
    for (const pKey of possibleKeys) {
      const match = keys.find((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '') === pKey.toLowerCase().replace(/[^a-z0-9]/g, ''));
      if (match && row[match]) return row[match];
    }
    return defaultValue;
  };

  const name = findValue(['Animal Name', 'Name', 'animal_name', 'Animal', 'Identifier'], `Animal-${index + 1}`);
  const tagNumber = findValue(['Ear Tag Number', 'Tag Number', 'tag_number', 'tagNumber', 'Tag #', 'Tag', 'RFID', 'Ear Tag', 'Animal ID', 'id'], `TAG-${Math.floor(1000 + Math.random() * 9000)}`);
  const speciesRaw = findValue(['Species', 'species', 'Type', 'animal_species', 'Breed Type'], 'cattle');
  const breed = findValue(['Breed', 'breed', 'Sub-breed', 'Variety'], 'Standard');
  
  const ageRaw = findValue(['Age (Months)', 'Age (Mo)', 'Age', 'age', 'age_months', 'ageMonths', 'Months'], '24');
  const ageMonths = Math.max(1, parseInt(ageRaw.replace(/[^0-9]/g, ''), 10) || 24);

  const weightRaw = findValue(['Current Weight (kg)', 'Weight (kg)', 'Weight', 'weight', 'weight_kg', 'weightKg', 'WeightKg'], '450');
  const weightKg = Math.max(10, parseFloat(weightRaw.replace(/[^0-9.]/g, '') || '450'));

  const genderRaw = findValue(['Gender', 'gender', 'Sex', 'sex'], 'female').toLowerCase();
  const gender: 'male' | 'female' = genderRaw.startsWith('m') ? 'male' : 'female';

  const statusRaw = findValue(['Health Status', 'Status', 'status', 'health_status', 'Health Condition'], 'healthy');
  const healthStatus = normalizeHealthStatus(statusRaw);

  const healthScoreRaw = findValue(['Health Score (0-100)', 'Health Score', 'health_score', 'Score'], '90');
  const healthScore = Math.min(100, Math.max(1, parseInt(healthScoreRaw.replace(/[^0-9]/g, ''), 10) || 90));

  const penLocation = findValue(['Pen / Pasture Location', 'Pen Location', 'pen_location', 'Location', 'Barn', 'Pasture', 'Stall'], 'Barn Stall 1');
  const assignedVet = findValue(['Assigned Veterinarian', 'Veterinarian', 'assigned_vet', 'Vet', 'Doctor'], 'Dr. Sarah Jenkins, DVM');

  return {
    name,
    tagNumber,
    species: normalizeSpecies(speciesRaw),
    breed,
    ageMonths,
    weightKg,
    gender,
    healthStatus,
    healthScore,
    penLocation,
    assignedVet,
    raw: row,
  };
}

/**
 * Transfers parsed CSV rows directly to Supabase database table `animals`
 */
export async function transferCsvDataToSupabase(
  rows: CsvParsedAnimalRow[],
  onProgress?: (progress: CsvTransferProgress) => void
): Promise<CsvTransferProgress> {
  const progress: CsvTransferProgress = {
    total: rows.length,
    current: 0,
    success: 0,
    updated: 0,
    failed: 0,
    logs: [],
    isComplete: false,
  };

  const notify = () => {
    if (onProgress) onProgress({ ...progress, logs: [...progress.logs] });
  };

  progress.logs.push({
    type: 'info',
    message: `Initiating transfer of ${rows.length} CSV animal records to Supabase database (${SUPABASE_URL})...`,
  });
  notify();

  try {
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const ownerId = authData.user?.id;

    if (authError || !ownerId) {
      progress.failed = rows.length;
      progress.isComplete = true;
      progress.logs.push({
        type: 'error',
        message: 'Sign in before transferring CSV data to Supabase.',
      });
      notify();
      return progress;
    }

    // 1. Fetch existing animals from Supabase to check for duplicates / update existing
    const { data: existingRows, error: fetchErr } = await supabase.from('animals').select('tag_number, id, name');
    
    if (fetchErr) {
      progress.logs.push({
        type: 'warning',
        message: `Database notice: ${fetchErr.message}. Attempting direct upsert.`,
      });
    }

    const existingTags = new Set(
      (existingRows || []).map((r: any) => String(r.tag_number || '').toLowerCase().trim())
    );

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      progress.current = i + 1;

      const cleanTag = row.tagNumber.toLowerCase().trim();
      const payload = {
        name: row.name,
        tag_number: row.tagNumber,
        species: row.species,
        breed: row.breed,
        gender: row.gender,
        age: row.ageMonths,
        weight: row.weightKg,
        health_status: row.healthStatus,
        health_score: row.healthScore,
        pen_location: row.penLocation,
        assigned_vet: row.assignedVet,
        owner_id: ownerId,
      };

      try {
        if (existingTags.has(cleanTag)) {
          // Record already exists -> update
          const { error: updateError } = await supabase
            .from('animals')
            .update(payload)
            .eq('owner_id', ownerId)
            .eq('tag_number', row.tagNumber);

          if (!updateError) {
            progress.updated++;
            progress.logs.push({
              type: 'info',
              tag: row.tagNumber,
              message: `Updated existing animal: ${row.name} [${row.tagNumber}] (${row.species}, ${row.weightKg}kg)`,
            });
          } else {
            progress.failed++;
            progress.logs.push({
              type: 'error',
              tag: row.tagNumber,
              message: `Update failed for ${row.name} [${row.tagNumber}]: ${updateError.message}`,
            });
          }
        } else {
          // Insert new record into Supabase
          const { error: insertError } = await supabase
            .from('animals')
            .insert([payload]);

          if (!insertError) {
            progress.success++;
            existingTags.add(cleanTag);
            progress.logs.push({
              type: 'success',
              tag: row.tagNumber,
              message: `Successfully transferred & inserted: ${row.name} [${row.tagNumber}] (${row.species}, ${row.breed})`,
            });
          } else {
            // Match the database's owner-scoped unique constraint.
            const { error: upsertErr } = await supabase
              .from('animals')
              .upsert(payload, { onConflict: 'owner_id,tag_number' });

            if (!upsertErr) {
              progress.success++;
              existingTags.add(cleanTag);
              progress.logs.push({
                type: 'success',
                tag: row.tagNumber,
                message: `Upserted: ${row.name} [${row.tagNumber}] into Supabase database`,
              });
            } else {
              progress.failed++;
              progress.logs.push({
                type: 'error',
                tag: row.tagNumber,
                message: `Failed transferring ${row.name} [${row.tagNumber}]: ${insertError.message}`,
              });
            }
          }
        }
      } catch (rowErr: any) {
        progress.failed++;
        progress.logs.push({
          type: 'error',
          tag: row.tagNumber,
          message: `Error on ${row.name}: ${rowErr.message || 'Transmission failed'}`,
        });
      }

      notify();
    }

    progress.isComplete = true;
    progress.logs.push({
      type: 'success',
      message: `CSV Database Transfer Complete! Transferred: ${progress.success} new, ${progress.updated} updated, ${progress.failed} failed.`,
    });
    notify();

    return progress;
  } catch (err: any) {
    progress.isComplete = true;
    progress.error = err.message || 'Failed executing batch transfer to Supabase';
    progress.logs.push({
      type: 'error',
      message: `Critical batch transfer error: ${progress.error}`,
    });
    notify();
    return progress;
  }
}

/**
 * Generate standard CSV audit string from live Herd animals
 */
export function generateHerdAuditCsvString(animals: Animal[]): string {
  const headers = [
    'Animal ID',
    'Ear Tag Number',
    'Sensor ID',
    'Animal Name',
    'Species',
    'Breed',
    'Gender',
    'Age (Months)',
    'Current Weight (kg)',
    'Target Ideal Weight (kg)',
    'Body Condition Score (BCS 1-9)',
    'Health Score (0-100)',
    'Health Status',
    'Pen / Pasture Location',
    'Assigned Veterinarian',
    'Heart Rate (BPM)',
    'Body Temperature (°C)',
    'Rumination (min/day)',
  ];

  const escapeCSV = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = animals.map((a) => [
    escapeCSV(a.id),
    escapeCSV(a.tagNumber),
    escapeCSV(a.name),
    escapeCSV(a.species),
    escapeCSV(a.breed),
    escapeCSV(a.gender),
    escapeCSV(a.ageMonths),
    escapeCSV(a.weightKg),
    escapeCSV(a.idealWeightKg || a.weightKg),
    escapeCSV(a.bcsScore || 5.0),
    escapeCSV(a.healthScore),
    escapeCSV(a.status),
    escapeCSV(a.penLocation),
    escapeCSV(a.assignedVet),
    escapeCSV(a.vitals?.heartRateBpm ?? 'N/A'),
    escapeCSV(a.vitals?.bodyTempC ?? 'N/A'),
    escapeCSV(a.vitals?.ruminationMinutesPerDay ?? 'N/A'),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}
