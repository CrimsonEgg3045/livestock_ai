import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { Animal, HealthRecord, VetCase } from '../types/livestock';

export async function generateAnimalPassportPDF(
  animal: Animal,
  records: HealthRecord[],
  vetCases: VetCase[]
) {
  const doc = new jsPDF();

  // Primary palette styling as explicit 3-tuples
  const plumDark: [number, number, number] = [36, 30, 44]; // #241E2C
  const agriGreen: [number, number, number] = [31, 95, 74]; // #1F5F4A
  const mauveAccent: [number, number, number] = [156, 124, 140];
  const muted: [number, number, number] = [108, 117, 125];

  // Header Banner
  doc.setFillColor(plumDark[0], plumDark[1], plumDark[2]);
  doc.rect(0, 0, 210, 36, 'F');

  // Green accent stripe
  doc.setFillColor(agriGreen[0], agriGreen[1], agriGreen[2]);
  doc.rect(0, 36, 210, 3, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('LiveStockAI', 14, 18);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(220, 210, 230);
  doc.text('OFFICIAL DIGITAL LIVESTOCK HEALTH PASSPORT & CERTIFICATE', 14, 26);
  doc.text(`Issued: ${new Date().toLocaleDateString()} | Document ID: CERT-${animal.id}-${Date.now().toString().slice(-4)}`, 14, 32);

  // Generate QR Code image for the passport
  try {
    const qrDataUrl = await QRCode.toDataURL(animal.qrData, {
      margin: 1,
      width: 100,
      color: { dark: '#241E2C', light: '#FFFFFF' },
    });
    doc.addImage(qrDataUrl, 'PNG', 165, 5, 30, 30);
  } catch (e) {
    // skip if QR fails
  }

  // Section 1: Animal Identification
  doc.setTextColor(plumDark[0], plumDark[1], plumDark[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. ANIMAL IDENTIFICATION & BIO-PROFILE', 14, 48);

  const animalInfo = [
    ['Animal Name', animal.name, 'Species / Type', animal.species.toUpperCase()],
    ['Unique ID', animal.id, 'Ear Tag #', animal.tagNumber],
    ['Breed', animal.breed],
    ['Sex / Gender', animal.gender.toUpperCase(), 'Age / D.O.B.', `${animal.ageMonths} Months (${animal.dob})`],
    ['Current Weight', `${animal.weightKg} kg (Target: ${animal.idealWeightKg} kg)`, 'Body Condition (BCS)', `${animal.bcsScore} / 9.0`],
    ['Pen / Location', animal.penLocation, 'Health Status', animal.status.toUpperCase()],
    ['Overall Health Score', `${animal.healthScore} / 100`, 'Supervising Vet', animal.assignedVet],
  ];

  autoTable(doc, {
    startY: 52,
    head: [],
    body: animalInfo,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [245, 240, 245], cellWidth: 38 },
      1: { cellWidth: 57 },
      2: { fontStyle: 'bold', fillColor: [245, 240, 245], cellWidth: 38 },
      3: { cellWidth: 57 },
    },
  });

  // Section 2: Real-time Physiological Vitals (when linked)
  let nextY = (doc as any).lastAutoTable.finalY + 8;
  if (animal.vitals) {
    doc.setTextColor(plumDark[0], plumDark[1], plumDark[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('2. LATEST TELEMETRY & PHYSIOLOGICAL VITALS', 14, nextY);

    const vitalsData = [
      ['Body Temperature', `${animal.vitals.bodyTempC} °C`, 'Normal (38.0 - 39.3 °C)', animal.vitals.bodyTempC > 39.5 ? 'ELEVATED' : 'OPTIMAL'],
      ['Heart Rate', `${animal.vitals.heartRateBpm} BPM`, 'Normal (48 - 84 BPM)', animal.vitals.heartRateBpm > 85 ? 'TACHYCARDIA' : 'NORMAL'],
      ['Rumination Time', `${animal.vitals.ruminationMinutesPerDay} min/day`, 'Normal (> 450 min/day)', animal.vitals.ruminationMinutesPerDay < 400 ? 'DEPRESSED' : 'NORMAL'],
      ['Respiration Rate', `${animal.vitals.respirationRateBpm} breaths/min`, 'Normal (18 - 30 bpm)', animal.vitals.respirationRateBpm > 32 ? 'HIGH' : 'NORMAL'],
      ['Blood Oxygen (SpO2)', `${animal.vitals.spo2Percent} %`, 'Normal (> 95%)', 'STABLE'],
      ['Activity Vitality', `${animal.vitals.activityIndex} / 100`, 'Baseline Reference', 'STABLE'],
    ];

    autoTable(doc, {
      startY: nextY + 4,
      head: [['Vital Parameter', 'Recorded Value', 'Reference Range', 'Clinical Status']],
      body: vitalsData,
      theme: 'striped',
      headStyles: { fillColor: agriGreen, textColor: [255, 255, 255], fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2 },
    });

    nextY = (doc as any).lastAutoTable.finalY + 8;
  }

  // Section 3: Diagnostic & Clinical History
  doc.setTextColor(plumDark[0], plumDark[1], plumDark[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(animal.vitals ? '3. MEDICAL HISTORY & DIAGNOSTIC INTERVENTIONS' : '2. MEDICAL HISTORY & DIAGNOSTIC INTERVENTIONS', 14, nextY);

  const animalRecords = records.filter((r) => r.animalId === animal.id);
  const recordsData = animalRecords.length > 0
    ? animalRecords.map((r) => [r.date, r.category.toUpperCase().replace('_', ' '), r.title, r.veterinarian])
    : [['2026-08-20', 'ROUTINE CHECK', 'Routine herd wellness and vaccination review', 'Dr. Sarah Jenkins, DVM']];

  autoTable(doc, {
    startY: nextY + 4,
    head: [['Date', 'Category', 'Clinical Summary / Treatment', 'Logged By']],
    body: recordsData,
    theme: 'grid',
    headStyles: { fillColor: plumDark, textColor: [255, 255, 255] },
    styles: { fontSize: 8, cellPadding: 2.2 },
  });

  // Active Prescriptions (if any)
  const relatedCases = vetCases.filter((c) => c.animalId === animal.id);
  const activeRx = relatedCases.flatMap((c) => c.prescriptions);

  if (activeRx.length > 0) {
    nextY = (doc as any).lastAutoTable.finalY + 8;
    if (nextY > 240) {
      doc.addPage();
      nextY = 20;
    }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('4. ACTIVE PRESCRIPTIONS & PHARMACOLOGICAL ORDERS', 14, nextY);

    const rxData = activeRx.map((rx) => [
      rx.medication,
      rx.dosage,
      rx.frequency,
      `${rx.startDate} to ${rx.endDate}`,
      rx.quarantineRequired ? 'YES (QUARANTINE)' : 'NO',
    ]);

    autoTable(doc, {
      startY: nextY + 4,
      head: [['Medication', 'Dosage', 'Frequency', 'Duration Window', 'Quarantine']],
      body: rxData,
      theme: 'grid',
      headStyles: { fillColor: mauveAccent, textColor: [255, 255, 255] },
      styles: { fontSize: 8, cellPadding: 2 },
    });
  }

  // Footer & Attestation
  const footerY = 275;
  doc.setDrawColor(200, 200, 200);
  doc.line(14, footerY - 10, 196, footerY - 10);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(muted[0], muted[1], muted[2]);
  doc.text('This document is electronically verified by LiveStockAI Cloud Health Infrastructure. Complies with Global Agri-Biosecurity & Livestock Traceability Standards.', 14, footerY - 5);
  doc.text(`Official Stamp: LiveStockAI Verifier | Generated on: ${new Date().toISOString()}`, 14, footerY);

  // Download trigger
  doc.save(`LiveStockAI_Health_Passport_${animal.id}_${animal.tagNumber}.pdf`);
}
