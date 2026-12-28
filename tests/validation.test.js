const { CATEGORIES, validateItemReport, validateClaim } = require('../lib/validation');
const {
  ANSWER_MATCH_THRESHOLD,
  calculateAnswerMatch,
  parseChallenges,
  calculateMultiAnswerMatch,
  isHashedChallengeAnswer,
  serializeChallenges,
  hashChallengeAnswer,
  hashChallengeAnswers,
  calculateStoredMultiAnswerMatch
} = require('../services/answerMatch');

const validReport = (overrides = {}) => validateItemReport({
  report_type: 'lost',
  item_name: 'Blue umbrella',
  category: 'Other',
  location_found_lost: 'Library',
  description: 'Left near the entrance',
  ...overrides
});

describe('TC-028/029/030 validateItemReport (requirements-based unit tests)', () => {
  it('TC-028/029 accepts complete valid report input', () => {
    const result = validReport();

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.value).toEqual({
      report_type: 'lost',
      item_name: 'Blue umbrella',
      category: 'Other',
      location_found_lost: 'Library',
      description: 'Left near the entrance',
      secret_challenge: null,
      secret_answer: null
    });
  });

  it('rejects an invalid report_type with the exact enum error', () => {
    const result = validReport({ report_type: 'missing' });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Choose whether you lost or found the item, then try again.');
  });

  it('TC-030 rejects an empty item_name with the exact required-fields message', () => {
    const result = validReport({ item_name: '' });

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(['Please fill in all required fields.']);
  });

  it('TC-030 rejects whitespace-only required fields (item_name, location, description)', () => {
    for (const field of ['item_name', 'location_found_lost', 'description']) {
      const result = validReport({ [field]: '   \t\n  ' });
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Please fill in all required fields.');
    }
  });

  it('TC-028/029 trims leading and trailing spaces before validation and persistence', () => {
    const result = validReport({
      item_name: '  Blue umbrella  ',
      location_found_lost: '  Main Library 2F  ',
      description: '  Left near the entrance  '
    });

    expect(result.valid).toBe(true);
    expect(result.value.item_name).toBe('Blue umbrella');
    expect(result.value.location_found_lost).toBe('Main Library 2F');
    expect(result.value.description).toBe('Left near the entrance');
  });

  it('TC-028/029 preserves Unicode ñ, apostrophes (O\'Brien), and trims outer spaces', () => {
    const result = validReport({
      item_name: "  Peñafrancia O'Brien umbrella  ",
      location_found_lost: "  O'Brien Hall, Biñan wing  ",
      description: "  Owner's tag reads: Ma. Peña  "
    });

    expect(result.valid).toBe(true);
    expect(result.value.item_name).toBe("Peñafrancia O'Brien umbrella");
    expect(result.value.location_found_lost).toBe("O'Brien Hall, Biñan wing");
    expect(result.value.description).toBe("Owner's tag reads: Ma. Peña");
  });

  it('handles missing, undefined, null, primitive, and array inputs without throwing', () => {
    for (const badInput of [undefined, null, 'lost item', 123, true, []]) {
      expect(() => validateItemReport(badInput)).not.toThrow();
      const result = validateItemReport(badInput);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Choose whether you lost or found the item, then try again.');
      expect(result.errors).toContain('Please fill in all required fields.');
    }
  });

  it('rejects non-string invalid types for required report fields instead of coercing them', () => {
    const result = validReport({
      item_name: 12345,
      location_found_lost: { room: 'ITLAB1' },
      description: ['blue', 'case'],
      report_type: ['lost']
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Choose whether you lost or found the item, then try again.');
    expect(result.errors).toContain('Please fill in all required fields.');
  });

  it('defaults unknown or non-string categories safely to Other and exports allowed categories', () => {
    expect(CATEGORIES).toContain('Electronics');
    expect(CATEGORIES).toContain('Other');
    expect(validReport({ category: 'Unknown Category' }).value.category).toBe('Other');
    expect(validReport({ category: 42 }).value.category).toBe('Other');
  });

  it('TC-032 enforces paired ownership challenge fields, max 5 pairs, and 500-char limit', () => {
    const mismatched = validReport({ secret_challenge: 'What color?', secret_answer: '' });
    expect(mismatched.valid).toBe(false);
    expect(mismatched.errors).toContain('Enter both the ownership question and its private correct answer, or leave both blank.');

    const nonStringAnswer = validReport({ secret_challenge: 'What color?', secret_answer: 999 });
    expect(nonStringAnswer.valid).toBe(false);
    expect(nonStringAnswer.errors).toContain('Enter both the ownership question and its private correct answer, or leave both blank.');

    const tooManyPairs = validReport({
      verification_pairs: Array.from({ length: 6 }, (_, i) => ({
        question: `Q${i + 1}`,
        answer: `A${i + 1}`
      }))
    });
    expect(tooManyPairs.valid).toBe(false);
    expect(tooManyPairs.errors).toContain('You can add up to 5 verification questions.');

    const boundary500 = 'x'.repeat(500);
    expect(validReport({ secret_challenge: boundary500, secret_answer: boundary500 }).valid).toBe(true);

    const overMax501 = 'x'.repeat(501);
    const overResult = validReport({ secret_challenge: overMax501, secret_answer: overMax501 });
    expect(overResult.valid).toBe(false);
    expect(overResult.errors).toContain('The ownership question and answer must each be 500 characters or fewer.');
  });
});

describe('TC-035/036 validateClaim proof boundaries (M1 shared validator)', () => {
  it.each([
    { length: 0, valid: false, label: '0 chars (min-1) is rejected' },
    { length: 1, valid: true, label: '1 char (exact min) is accepted' },
    { length: 500, valid: true, label: '500 chars (exact max) is accepted' },
    { length: 501, valid: false, label: '501 chars (max+1) is rejected' }
  ])('TC-035/036 proof length $label', ({ length, valid }) => {
    const result = validateClaim({ proof_details: 'x'.repeat(length), is_lost_report: false });

    expect(result.valid).toBe(valid);
    if (valid) {
      expect(result.errors).toEqual([]);
    } else if (length === 0) {
      expect(result.errors).toEqual(['Proof of ownership details are required.']);
    } else {
      expect(result.errors).toEqual(['Your answer must be 500 characters or fewer.']);
    }
  });

  it('TC-036 returns the exact lost-report error when lost-item proof is empty or spaces', () => {
    for (const empty of ['', '   ']) {
      const result = validateClaim({ proof_details: empty, is_lost_report: true });
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(['Please provide details about where and how you found the item.']);
    }
  });

  it('handles missing, null, undefined, and non-string claim proof inputs safely', () => {
    for (const badInput of [undefined, null, 'proof', 42, false, []]) {
      expect(() => validateClaim(badInput)).not.toThrow();
      const result = validateClaim(badInput);
      expect(result.valid).toBe(false);
      expect(result.errors).toEqual(['Proof of ownership details are required.']);
    }

    expect(validateClaim({ proof_details: 12345 }).valid).toBe(false);
    expect(validateClaim({ proof_details: { text: 'blue' } }).valid).toBe(false);
    expect(validateClaim({ proof_answers: [123], questions: ['What color?'] }).valid).toBe(false);
  });

  it('trims outer spaces and preserves Unicode ñ and apostrophes in claim proof', () => {
    const result = validateClaim({ proof_details: "  Peña O'Brien sticker inside lid  " });

    expect(result.valid).toBe(true);
    expect(result.value.proof_details).toBe("Peña O'Brien sticker inside lid");
  });

  it('counts trimmed length so 500 chars with outer spaces pass while 501 trimmed chars fail', () => {
    expect(validateClaim({ proof_details: `  ${'a'.repeat(500)}  ` }).valid).toBe(true);
    expect(validateClaim({ proof_details: `  ${'a'.repeat(501)}  ` }).valid).toBe(false);
  });

  it('TC-032 requires every verification question to be answered and <= 500 chars', () => {
    const missing = validateClaim({
      proof_answers: ['Blue'],
      questions: ['What color?', 'What sticker?']
    });
    expect(missing.valid).toBe(false);
    expect(missing.errors).toEqual(['Please answer all verification challenge questions.']);

    const tooLong = validateClaim({
      proof_answers: ['x'.repeat(501)],
      questions: ['Describe it']
    });
    expect(tooLong.valid).toBe(false);
    expect(tooLong.errors).toEqual(['Your answer must be 500 characters or fewer.']);
  });
});

describe('H-11 services/answerMatch.js round-trip and matching semantics', () => {
  it.each([
    { count: 1, answers: ['Peña blue strap'] },
    { count: 4, answers: ['Blue strap', "O'Brien tag", 'CS Lab', 'Sticker 4'] },
    { count: 5, answers: ['Alpha one', 'Beta two', 'Peña three', "O'Brien four", 'Gamma five'] }
  ])('H-11 hashes and round-trips $count ownership answer(s) without truncation or plaintext leakage', async ({ count, answers }) => {
    const serialized = serializeChallenges(answers);
    const hashed = await hashChallengeAnswers(serialized);

    expect(typeof hashed).toBe('string');
    const parsedHashes = parseChallenges(hashed);
    expect(parsedHashes).toHaveLength(count);
    for (let i = 0; i < count; i += 1) {
      expect(isHashedChallengeAnswer(parsedHashes[i])).toBe(true);
      expect(hashed).not.toContain(answers[i]);
    }

    // Re-hashing stored hashes must be idempotent (preserves exact hash strings).
    const rehashed = await hashChallengeAnswers(hashed);
    expect(rehashed).toBe(hashed);

    // Exact serialized lengths match hanap-scrypt-v1$ format (1=113, 4=465, 5=581 bytes).
    const expectedLengths = { 1: 113, 4: 465, 5: 581 };
    expect(Buffer.byteLength(hashed, 'utf8')).toBe(expectedLengths[count]);
    if (count === 5) {
      expect(hashed.length).toBeGreaterThan(500);
    }

    // Exact match passes.
    const exactMatch = await calculateStoredMultiAnswerMatch(answers, hashed);
    expect(exactMatch.hasChallenge).toBe(true);
    expect(exactMatch.score).toBe(100);
    expect(exactMatch.meetsThreshold).toBe(true);
    expect(exactMatch.threshold).toBe(ANSWER_MATCH_THRESHOLD);

    // Incorrect answers fail.
    const wrongAnswers = answers.map((_, idx) => `incorrect-value-${idx}`);
    const wrongMatch = await calculateStoredMultiAnswerMatch(wrongAnswers, hashed);
    expect(wrongMatch.hasChallenge).toBe(true);
    expect(wrongMatch.score).toBe(0);
    expect(wrongMatch.meetsThreshold).toBe(false);
  });

  it('H-11 enforces 75% multi-question threshold boundaries against hashed answers', async () => {
    const fourAnswers = ['One', 'Two', 'Three', 'Four'];
    const fourHashed = await hashChallengeAnswers(serializeChallenges(fourAnswers));
    const threeOfFour = await calculateStoredMultiAnswerMatch(['One', 'Two', 'Three', 'wrong'], fourHashed);
    expect(threeOfFour.score).toBe(75);
    expect(threeOfFour.meetsThreshold).toBe(true);

    const twoOfFour = await calculateStoredMultiAnswerMatch(['One', 'Two', 'wrong', 'wrong'], fourHashed);
    expect(twoOfFour.score).toBe(50);
    expect(twoOfFour.meetsThreshold).toBe(false);

    const fiveAnswers = ['One', 'Two', 'Three', 'Four', 'Five'];
    const fiveHashed = await hashChallengeAnswers(serializeChallenges(fiveAnswers));
    const fourOfFive = await calculateStoredMultiAnswerMatch(['One', 'Two', 'Three', 'Four', 'wrong'], fiveHashed);
    expect(fourOfFive.score).toBe(80);
    expect(fourOfFive.meetsThreshold).toBe(true);

    const threeOfFive = await calculateStoredMultiAnswerMatch(['One', 'Two', 'Three', 'wrong', 'wrong'], fiveHashed);
    expect(threeOfFive.score).toBe(60);
    expect(threeOfFive.meetsThreshold).toBe(false);
  });

  it('H-11 normalizes case, punctuation, whitespace, NFC/NFD ñ, and apostrophes without folding diacritics', async () => {
    const hashed = await hashChallengeAnswer("  Peñafrancia   O'Brien!  ");
    expect(isHashedChallengeAnswer(hashed)).toBe(true);

    const normalizedMatch = await calculateStoredMultiAnswerMatch(["peñafrancia o brien"], hashed);
    expect(normalizedMatch.score).toBe(100);
    expect(normalizedMatch.meetsThreshold).toBe(true);

    const nfdCurlyMatch = await calculateStoredMultiAnswerMatch(["  PEn\u0303afrancia   O\u2019BRIEN  "], hashed);
    expect(nfdCurlyMatch.score).toBe(100);
    expect(nfdCurlyMatch.meetsThreshold).toBe(true);

    // Diacritics are NOT folded: "Pena" must not match hashed "Peña".
    const unaccented = await calculateStoredMultiAnswerMatch(["Penafrancia O'Brien"], hashed);
    expect(unaccented.score).toBe(0);
    expect(unaccented.meetsThreshold).toBe(false);

    // Hashed answers use timingSafeEqual (binary 100/0): extra words fail instead of fuzzy matching.
    const extraWords = await calculateStoredMultiAnswerMatch(["It is Peñafrancia O'Brien"], hashed);
    expect(extraWords.score).toBe(0);
    expect(extraWords.meetsThreshold).toBe(false);
  });

  it('H-11 handles empty, null, whitespace-only, and punctuation-only answers without logging secrets', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await hashChallengeAnswer('   ')).toBe('');
      expect(await hashChallengeAnswer('!!!')).toBe('');
      expect(await hashChallengeAnswers('')).toBeNull();
      expect(await hashChallengeAnswers(null)).toBeNull();

      const noChallenge = await calculateStoredMultiAnswerMatch('', null);
      expect(noChallenge.hasChallenge).toBe(false);
      expect(noChallenge.meetsThreshold).toBe(true);

      const hashed = await hashChallengeAnswer('Secret blue lid');
      const blankAttempt = await calculateStoredMultiAnswerMatch('   ', hashed);
      expect(blankAttempt.hasChallenge).toBe(true);
      expect(blankAttempt.score).toBe(0);
      expect(blankAttempt.meetsThreshold).toBe(false);

      expect(logSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      logSpy.mockRestore();
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('H-11 preserves legacy plaintext fallback matching until records are migrated', async () => {
    expect(isHashedChallengeAnswer('Blue Hydroflask')).toBe(false);
    expect(calculateAnswerMatch('blue hydroflask', 'Blue Hydroflask')).toBe(100);

    const legacyMatch = await calculateStoredMultiAnswerMatch(
      ['navy blue hydroflask'],
      'Blue Hydroflask'
    );
    expect(legacyMatch.hasChallenge).toBe(true);
    expect(legacyMatch.score).toBe(100);
    expect(legacyMatch.meetsThreshold).toBe(true);

    const legacyWrong = await calculateStoredMultiAnswerMatch(
      ['completely different item'],
      'Blue Hydroflask'
    );
    expect(legacyWrong.meetsThreshold).toBe(false);
  });

  it('H-11 preserves existing hash verbatim when hashing a mixed answer array on edit', async () => {
    const existingHash = 'hanap-scrypt-v1$' + 'a'.repeat(32) + '$' + 'b'.repeat(64);
    expect(isHashedChallengeAnswer(existingHash)).toBe(true);
    expect(serializeChallenges([existingHash])).toBe(existingHash);
    const mixedHashed = await hashChallengeAnswers(JSON.stringify([existingHash, 'Second brand new answer']));
    const parsedMixed = parseChallenges(mixedHashed);
    expect(parsedMixed).toHaveLength(2);
    expect(parsedMixed[0]).toBe(existingHash);
    expect(isHashedChallengeAnswer(parsedMixed[1])).toBe(true);
    expect(calculateMultiAnswerMatch([], []).hasChallenge).toBe(false);
  });
});
