import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEventEstimate,
  validateBriefForm,
  generateDossierCode,
} from './eventEstimator';

test('event estimator increases budget and staff when adding chef and security', () => {
  const base = calculateEventEstimate({
    format: 'cliff_dinner',
    location: 'cliff_ledge',
    guests: 30,
    modules: {
      michelinChef: false,
      sommelierVault: false,
      closeProtection: false,
      aviationLogistics: false,
      cinemaProduction: false,
      digitalSilenceNda: false,
    },
  });

  const full = calculateEventEstimate({
    format: 'cliff_dinner',
    location: 'cliff_ledge',
    guests: 30,
    modules: {
      michelinChef: true,
      sommelierVault: true,
      closeProtection: true,
      aviationLogistics: true,
      cinemaProduction: false,
      digitalSilenceNda: true,
    },
  });

  assert.ok(full.minEur > base.minEur);
  assert.ok(full.maxEur > full.minEur);
  assert.ok(full.culinaryStaff > base.culinaryStaff);
  assert.ok(full.securityOfficers > base.securityOfficers);
  assert.ok(full.leadDays > base.leadDays);
});

test('brief form validation rejects empty or malformed fields and accepts valid contacts', () => {
  const emptyRes = validateBriefForm({
    clientName: '',
    contact: '',
    preferredChannel: 'telegram',
    eventDate: '',
    notes: '',
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.clientName);
  assert.ok(emptyRes.errors.contact);

  const badContact = validateBriefForm({
    clientName: 'Александр',
    contact: 'abc',
    preferredChannel: 'phone',
    eventDate: '2026-09-12',
    notes: '',
  });
  assert.equal(badContact.valid, false);
  assert.ok(badContact.errors.contact);

  const validPhone = validateBriefForm({
    clientName: 'Елена Морозова',
    contact: '+7 (985) 555-12-34',
    preferredChannel: 'whatsapp',
    eventDate: '2026-09-12',
    notes: 'Скальный ужин на 24 персоны',
  });
  assert.equal(validPhone.valid, true);

  const validEmail = validateBriefForm({
    clientName: 'Дмитрий Волков',
    contact: 'office@volkov-family.ch',
    preferredChannel: 'signal',
    eventDate: '2026-10-05',
    notes: '',
  });
  assert.equal(validEmail.valid, true);
});

test('dossier code has expected Aurelia Privé format', () => {
  const code = generateDossierCode(new Date('2026-07-15T12:00:00Z'));
  assert.match(code, /^AP-2607-\d{4}$/);
});
