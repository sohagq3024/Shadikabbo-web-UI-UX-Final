import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('./registrationOptions.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const { callingCodeOptions, countryFlag, findCallingCountry } =
  await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('Bangladesh is first and its id matches the default +880 value', () => {
  const options = callingCodeOptions([
    { value: '+1', label: 'Shared prefix', metadata: { countries: ['US', 'CA'] } },
    { value: '+880', label: '+880 (Bangladesh)', metadata: { countries: ['BD'] } },
  ]);
  assert.deepEqual(options[0], { id: '+880', code: 'bd', dialCode: '+880', name: 'Bangladesh' });
  assert.equal(options.filter((option) => option.code === 'bd').length, 1);
  assert.equal(findCallingCountry(options, '+880_BD').id, '+880');
});

test('countries sharing a code retain separate names, flags and choices', () => {
  const options = callingCodeOptions([{ value: '+1', label: 'Shared prefix', metadata: { countries: ['US', 'CA'] } }]);
  assert.equal(findCallingCountry(options, '+1_US').name, 'United States');
  assert.equal(findCallingCountry(options, '+1_CA').name, 'Canada');
  assert.equal(findCallingCountry(options, '+1_CA').dialCode, '+1');
  assert.notEqual(countryFlag('us'), countryFlag('ca'));
});

test('flag conversion supports lower-case ISO codes and rejects invalid codes', () => {
  assert.equal(countryFlag('bd'), '\u{1F1E7}\u{1F1E9}');
  assert.equal(countryFlag('BD'), countryFlag('bd'));
  assert.equal(countryFlag('invalid'), '');
  assert.equal(findCallingCountry(callingCodeOptions([]), 'invalid'), undefined);
});
