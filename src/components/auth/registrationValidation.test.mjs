import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Use the workspace compiler; Node 20 does not natively load TypeScript.
const source = readFileSync(new URL('./registrationValidation.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const { getRegistrationErrors, REGISTRATION_STEP_FIELDS } =
  await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

const valid = {
  candidateName: 'Sample Candidate',
  contactNumber: '01712345678',
  password: 'a'.repeat(15),
  createdFor: 'Self',
  gender: 'Male',
  dateOfBirth: '1996-03-04',
  email: 'candidate@example.com',
  education: 'Graduation',
  profession: 'Engineer',
  jobType: 'Private',
  maritalStatus: 'Never Married',
  height: '170 cm',
  presentCountry: 'Bangladesh',
  presentCity: 'Dhaka',
  permanentCountry: 'Bangladesh',
  permanentDistrict: 'Dhaka',
  fatherName: 'Sample Father',
  fatherProfession: 'Retired',
  motherName: 'Sample Mother',
  motherProfession: 'Homemaker',
  avatar: 'photo-preview',
};
const today = new Date(2026, 9, 4);
const errors = (overrides = {}, sameAddress = false) =>
  getRegistrationErrors({ ...valid, ...overrides }, sameAddress, today);

test('valid details have no errors', () => assert.deepEqual(errors(), {}));
test('7-character password blocks Account; 8 clears it', () => {
  assert.match(errors({ password: 'a'.repeat(7) }).password, /8 characters/);
  assert.equal(errors({ password: 'abcdefgh' }).password, undefined);
  assert.ok(REGISTRATION_STEP_FIELDS[1].includes('password'));
});
test('blank and whitespace-only required fields are rejected', () => {
  for (const field of Object.values(REGISTRATION_STEP_FIELDS).flat()) {
    const stateField = field === 'photoUpload' ? 'avatar' : field;
    assert.ok(errors({ [stateField]: '   ' })[field], field);
  }
});
test('password counts characters, not surrogate halves', () => {
  assert.ok(errors({ password: '🙂'.repeat(4) }).password);
  assert.equal(errors({ password: '🙂'.repeat(8) }).password, undefined);
});
test('invalid phone characters and length are caught', () => {
  for (const contactNumber of ['abc01712345678', '123456', '1'.repeat(16)]) {
    assert.ok(errors({ contactNumber }).contactNumber);
  }
  assert.equal(errors({ contactNumber: '(555) 123-4567' }).contactNumber, undefined);
});
test('email requires both a valid user and domain', () => {
  for (const email of ['wrong', 'a@', 'a@domain', 'a b@example.com']) {
    assert.ok(errors({ email }).email);
  }
  assert.equal(errors({ email: ' candidate@example.com ' }).email, undefined);
});
test('invalid and future birth dates are caught', () => {
  assert.ok(errors({ dateOfBirth: '2026-02-30' }).dateOfBirth);
  assert.match(errors({ dateOfBirth: '2026-10-05' }).dateOfBirth, /future/);
  assert.equal(errors({ dateOfBirth: '2000-02-29' }).dateOfBirth, undefined);
});
test('permanent address is only required when separate', () => {
  const blankPermanent = { permanentCountry: '', permanentDistrict: '' };
  assert.ok(errors(blankPermanent).permanentCountry);
  assert.ok(errors(blankPermanent).permanentDistrict);
  assert.deepEqual(errors(blankPermanent, true), {});
});
test('each step has explicit gating, without a repeated password', () => {
  assert.equal(Object.keys(REGISTRATION_STEP_FIELDS).length, 5);
  assert.equal(Object.values(REGISTRATION_STEP_FIELDS).flat().includes('confirmPassword'), false);
  assert.ok(errors({ avatar: '' }).photoUpload);
});