import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { db, encrypt, decrypt } from '../server/store.js';
import { rangeStatus, organFor } from '../src/medical.js';

test('guest authentication seeds profile and sample findings with proper mappings', () => {
  const id = randomUUID();
  const email = `guest-${id.slice(0, 8)}@vedashield.local`;
  const name = 'Guest Test';
  
  // Insert guest user
  db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(id, email, 'dummy-hash', encrypt(name));
  
  // Insert guest profile
  const profileId = randomUUID();
  db.prepare('INSERT INTO profiles VALUES(?,?,?)').run(
    profileId,
    id,
    encrypt({ name, relationship: 'Self', dob: '1992-05-15', bloodGroup: 'O+', notes: 'Guest preview session' })
  );

  // Insert sample report
  const sampleRows = [
    { name: 'Fasting glucose', value: '108', unit: 'mg/dL', range: '70-99', status: 'high', organ: 'pancreas' },
    { name: 'Total cholesterol', value: '212', unit: 'mg/dL', range: '<200', status: 'high', organ: 'heart' },
    { name: 'Creatinine', value: '0.9', unit: 'mg/dL', range: '0.7-1.3', status: 'within', organ: 'kidneys' },
    { name: 'ALT', value: '28', unit: 'U/L', range: '7-56', status: 'within', organ: 'liver' },
    { name: 'Hemoglobin', value: '14.2', unit: 'g/dL', range: '13-17', status: 'within', organ: null }
  ];
  const reportId = randomUUID();
  const sampleReport = {
    title: 'Sample Comprehensive Health Panel',
    date: new Date().toISOString().slice(0, 10),
    lab: 'Metropolis Diagnostics (Demo)',
    type: 'lab',
    rows: sampleRows,
    text: 'Fasting glucose 108 mg/dL 70-99\nTotal cholesterol 212 mg/dL <200\nCreatinine 0.9 mg/dL 0.7-1.3\nALT 28 U/L 7-56\nHemoglobin 14.2 g/dL 13-17',
    medicines: 'Metformin 500mg, Atorvastatin 10mg',
    fileId: null,
    verified: true,
    createdAt: new Date().toISOString()
  };
  db.prepare('INSERT INTO reports VALUES(?,?,?)').run(reportId, profileId, encrypt(sampleReport));

  // Verify user retrieval and isGuest check
  const u = db.prepare('SELECT id, name, email FROM users WHERE id=?').get(id);
  assert.ok(u);
  assert.equal(u.email, email);
  assert.equal(decrypt(u.name), name);
  assert.equal(Boolean(u.email?.endsWith('@vedashield.local')), true);

  // Verify profile retrieval
  const profiles = db.prepare('SELECT * FROM profiles WHERE user_id=?').all(id);
  assert.equal(profiles.length, 1);
  const pData = decrypt(profiles[0].payload);
  assert.equal(pData.name, name);
  assert.equal(pData.relationship, 'Self');

  // Verify reports retrieval
  const reports = db.prepare('SELECT * FROM reports WHERE profile_id=?').all(profileId);
  assert.equal(reports.length, 1);
  const rData = decrypt(reports[0].payload);
  assert.equal(rData.title, 'Sample Comprehensive Health Panel');
  assert.equal(rData.rows.length, 5);

  // Verify row medical statuses and organs match medical engine logic
  for (const row of rData.rows) {
    assert.equal(rangeStatus(row), row.status);
    assert.equal(organFor(row.name), row.organ);
  }

  // Cleanup: foreign keys cascade on user deletion
  db.prepare('DELETE FROM users WHERE id=?').run(id);
  assert.equal(db.prepare('SELECT count(*) as count FROM profiles WHERE user_id=?').get(id).count, 0);
  assert.equal(db.prepare('SELECT count(*) as count FROM reports WHERE profile_id=?').get(profileId).count, 0);
});
