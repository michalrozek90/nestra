const MARKETING_PATTERN =
  /\b(discover new possibilities|new dimension|even better experience|unlock the power)\b/i;

const JARGON_PATTERN = /\b(swipe|undo queue|persistence|CRUD|refactor|backend)\b/i;

const LIST_LIKE_COMMA_COUNT = 4;

export function inspectReleaseNoteCopy(text, scope) {
  const errors = [];
  const warnings = [];

  if (typeof text !== 'string') {
    errors.push(`${scope} must be a string.`);
    return { errors, warnings };
  }

  if (text.includes(';')) {
    errors.push(`${scope} must not contain semicolons.`);
  }

  if (text.includes('\n')) {
    errors.push(`${scope} must be a single line.`);
  }

  if (text.length > 300) {
    errors.push(`${scope} exceeds 300 characters.`);
  }

  if (text.trim().length === 0) {
    errors.push(`${scope} must not be empty.`);
  }

  if (text.length > 150) {
    warnings.push(`${scope} is longer than 150 characters.`);
  }

  if (JARGON_PATTERN.test(text)) {
    warnings.push(`${scope} may contain technical jargon.`);
  }

  if (MARKETING_PATTERN.test(text)) {
    warnings.push(`${scope} may contain hollow marketing language.`);
  }

  const commaCount = (text.match(/,/g) ?? []).length;

  if (commaCount >= LIST_LIKE_COMMA_COUNT) {
    warnings.push(`${scope} reads like a feature list.`);
  }

  return { errors, warnings };
}

export function inspectUnreleasedTranslations(englishTranslations, polishTranslations, changeIds) {
  const errors = [];
  const warnings = [];

  for (const changeId of changeIds) {
    const english = inspectReleaseNoteCopy(englishTranslations[changeId], `English ${changeId}`);
    const polish = inspectReleaseNoteCopy(polishTranslations[changeId], `Polish ${changeId}`);

    errors.push(...english.errors, ...polish.errors);
    warnings.push(...english.warnings, ...polish.warnings);
  }

  return { errors, warnings };
}
