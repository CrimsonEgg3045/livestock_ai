import { Animal, HealthRecord, VetCase } from '../types/livestock';

/**
 * Escapes values for standard RFC 4180 CSV compliance
 */
function escapeCSV(val: any): string {
  if (val === null || val === undefined) return '""';
  const str = String(val);
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Trigger browser file download with BOM for Microsoft Excel / UTF-8 compatibility
 */
function triggerCsvDownload(csvString: string, filename: string) {
  const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export all data of animals into a comprehensive master CSV audit log.
 * Includes biosecurity identifiers, physical attributes, telemetry vitals,
 * location, health condition, and diagnostic scan histories.
 */
export function exportAllAnimalsToCSV(animals: Animal[]): void {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const headers = [
    'Animal ID',
    'Ear Tag Number',
    'Sensor ID',
    'Animal Name',
    'Species',
    'Breed',
    'Gender',
    'Date of Birth',
    'Age (Months)',
    'Current Weight (kg)',
    'Target Ideal Weight (kg)',
    'Weight Deviation (%)',
    'Body Condition Score (BCS 1-9)',
    'Health Score (0-100)',
    'Health Status',
    'Pen / Pasture Location',
    'Assigned Veterinarian',
    'Last Clinical Checkup',
    'Heart Rate (BPM)',
    'Body Temperature (°C)',
    'Respiration Rate (BPM)',
    'Rumination (min/day)',
    'SpO2 (%)',
    'Activity Index (0-100)',
    'Feed Intake (kg/day)',
    'Water Intake (L/day)',
    'Vitals Last Updated',
    'Active Alerts Count',
    'Active Alerts Details',
    'Weight History Log Points',
    'AI Vision Scans Count',
    'QR Traceability Payload',
    'Audit Timestamp',
  ];

  const rows = animals.map((a) => {
    const weightDeviation = a.idealWeightKg
      ? (((a.weightKg - a.idealWeightKg) / a.idealWeightKg) * 100).toFixed(1)
      : '0.0';

    const alertsSummary = (a.recentAlerts || [])
      .map((al) => `[${al.severity.toUpperCase()}] ${al.message} (${al.timestamp})`)
      .join('; ');

    return [
      escapeCSV(a.id),
      escapeCSV(a.tagNumber),
      escapeCSV(a.name),
      escapeCSV(a.species),
      escapeCSV(a.breed),
      escapeCSV(a.gender),
      escapeCSV(a.dob),
      escapeCSV(a.ageMonths),
      escapeCSV(a.weightKg),
      escapeCSV(a.idealWeightKg || a.weightKg),
      escapeCSV(weightDeviation),
      escapeCSV(a.bcsScore || 5.0),
      escapeCSV(a.healthScore),
      escapeCSV(a.status),
      escapeCSV(a.penLocation),
      escapeCSV(a.assignedVet),
      escapeCSV(a.lastCheckup),
      escapeCSV(a.vitals?.heartRateBpm ?? 'N/A'),
      escapeCSV(a.vitals?.bodyTempC ?? 'N/A'),
      escapeCSV(a.vitals?.respirationRateBpm ?? 'N/A'),
      escapeCSV(a.vitals?.ruminationMinutesPerDay ?? 'N/A'),
      escapeCSV(a.vitals?.spo2Percent ?? 'N/A'),
      escapeCSV(a.vitals?.activityIndex ?? 'N/A'),
      escapeCSV(a.vitals?.dailyFeedIntakeKg ?? 'N/A'),
      escapeCSV(a.vitals?.waterIntakeLiters ?? 'N/A'),
      escapeCSV(a.vitals?.lastUpdated ?? 'N/A'),
      escapeCSV(a.recentAlerts?.length || 0),
      escapeCSV(alertsSummary || 'None'),
      escapeCSV(a.weightHistory?.length || 0),
      escapeCSV(a.recentScans?.length || 0),
      escapeCSV(a.qrData || `LIVESTOCK-ID-${a.id}`),
      escapeCSV(new Date().toISOString()),
    ];
  });

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerCsvDownload(csvContent, `LivestockAI_Animal_Master_Audit_Log_${timestamp}.csv`);
}

/**
 * Export unified Biosecurity Audit Trail combining all animals, their clinical history,
 * vet cases, prescriptions, and health records.
 */
export function exportComprehensiveBiosecurityAuditCSV(
  animals: Animal[],
  records: HealthRecord[],
  vetCases: VetCase[]
): void {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  let output = '=== LIVESTOCKAI BIOSECURITY & TRACEABILITY AUDIT REPORT ===\r\n';
  output += `Generated At,${new Date().toISOString()}\r\n`;
  output += `Total Herd Count,${animals.length}\r\n`;
  output += `Total Health Logs,${records.length}\r\n`;
  output += `Total Clinical Cases,${vetCases.length}\r\n\r\n`;

  // SECTION 1: Master Herd Animals
  output += '--- SECTION 1: MASTER HERD INVENTORY & BIOMETRIC PROFILES ---\r\n';
  const animalHeaders = [
    'Animal ID',
    'Ear Tag #',
    'Sensor ID',
    'Name',
    'Species',
    'Breed',
    'Gender',
    'Age (Mo)',
    'Weight (kg)',
    'BCS',
    'Health Status',
    'Health Score',
    'Pen Location',
    'Attending Vet',
    'Heart Rate (BPM)',
    'Body Temp (C)',
    'Rumination (min/d)',
    'Active Alerts',
  ];
  output += animalHeaders.join(',') + '\r\n';

  animals.forEach((a) => {
    output +=
      [
        escapeCSV(a.id),
        escapeCSV(a.tagNumber),
        escapeCSV(a.name),
        escapeCSV(a.species),
        escapeCSV(a.breed),
        escapeCSV(a.gender),
        escapeCSV(a.ageMonths),
        escapeCSV(a.weightKg),
        escapeCSV(a.bcsScore || 5.0),
        escapeCSV(a.status),
        escapeCSV(a.healthScore),
        escapeCSV(a.penLocation),
        escapeCSV(a.assignedVet),
        escapeCSV(a.vitals?.heartRateBpm ?? 'N/A'),
        escapeCSV(a.vitals?.bodyTempC ?? 'N/A'),
        escapeCSV(a.vitals?.ruminationMinutesPerDay ?? 'N/A'),
        escapeCSV(a.recentAlerts?.length || 0),
      ].join(',') + '\r\n';
  });

  // SECTION 2: Health Records & Interventions
  output += '\r\n--- SECTION 2: HEALTH RECORDS, VACCINES & AI DIAGNOSTICS ---\r\n';
  const recordHeaders = [
    'Record ID',
    'Date',
    'Animal ID',
    'Animal Name',
    'Tag #',
    'Category',
    'Title / Diagnosis',
    'Description',
    'Attending Vet / System',
    'Status',
  ];
  output += recordHeaders.join(',') + '\r\n';

  records.forEach((r) => {
    output +=
      [
        escapeCSV(r.id),
        escapeCSV(r.date),
        escapeCSV(r.animalId),
        escapeCSV(r.animalName),
        escapeCSV(r.tagNumber),
        escapeCSV(r.category),
        escapeCSV(r.title),
        escapeCSV(r.description),
        escapeCSV(r.veterinarian),
        escapeCSV(r.status),
      ].join(',') + '\r\n';
  });

  // SECTION 3: Clinical Vet Cases & Prescriptions
  output += '\r\n--- SECTION 3: VETERINARY CLINICAL CASES & PRESCRIPTIONS ---\r\n';
  const caseHeaders = [
    'Case ID',
    'Opened Date',
    'Animal ID',
    'Animal Name',
    'Tag #',
    'Species',
    'Priority',
    'Case Status',
    'Chief Complaint',
    'Diagnosis',
    'Assigned Vet',
    'Prescriptions Count',
    'Prescription Details',
  ];
  output += caseHeaders.join(',') + '\r\n';

  vetCases.forEach((vc) => {
    const rxDetails = (vc.prescriptions || [])
      .map(
        (p) =>
          `${p.medication} (${p.dosage}, ${p.frequency}, ${p.durationDays}d, Quarantine: ${p.quarantineRequired ? 'YES' : 'NO'})`
      )
      .join('; ');

    output +=
      [
        escapeCSV(vc.id),
        escapeCSV(vc.openedDate),
        escapeCSV(vc.animalId),
        escapeCSV(vc.animalName),
        escapeCSV(vc.tagNumber),
        escapeCSV(vc.species),
        escapeCSV(vc.priority),
        escapeCSV(vc.status),
        escapeCSV(vc.chiefComplaint),
        escapeCSV(vc.diagnosis),
        escapeCSV(vc.assignedVet),
        escapeCSV(vc.prescriptions?.length || 0),
        escapeCSV(rxDetails || 'None'),
      ].join(',') + '\r\n';
  });

  triggerCsvDownload(output, `LivestockAI_Full_Biosecurity_Audit_Trail_${timestamp}.csv`);
}
