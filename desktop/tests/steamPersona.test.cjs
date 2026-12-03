const { test } = require('node:test');
const assert = require('node:assert/strict');
const { personaForFolder } = require('../personal/steamPersona.cjs');

test('resolve a Steam persona from the save owner even if another nickname matches that ID', () => {
  const first = '76561198000000001';
  const second = '76561198000000002';
  const logins = `"users" { "${first}" { "PersonaName" "${second}" } "${second}" { "PersonaName" "Second player" } }`;
  assert.equal(personaForFolder(logins, first), second);
  assert.equal(personaForFolder(logins, second + '_pt'), 'Second player');
  assert.equal(personaForFolder(logins, '76561198000000003'), undefined);
});
