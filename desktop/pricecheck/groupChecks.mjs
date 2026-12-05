export function isModifierChecked(group, rule) {
  return !group.disabled && !rule.disabled;
}

export function groupCheckState(group) {
  const count = group.rules.filter((rule) => isModifierChecked(group, rule)).length;
  return count === 0 ? 'off' : count === group.rules.length ? 'on' : 'mixed';
}

export function setGroupChecked(group, checked) {
  group.disabled = !checked;
  for (const rule of group.rules) rule.disabled = !checked;
}

export function setModifierChecked(group, rule, checked) {
  // An older saved group could be off while its stored child flags were on.
  // Materialize the effective off state so one click only enables one child.
  if (group.disabled) setGroupChecked(group, false);
  rule.disabled = !checked;
  group.disabled = !group.rules.some((member) => !member.disabled);
}
