const { CATEGORIES, validateItemReport, validateClaim } = require('../lib/validation');

const validReport = (overrides = {}) => validateItemReport({
  report_type: 'lost',
  item_name: 'Blue umbrella',
  category: 'Other',
  location_found_lost: 'Library',
  description: 'Left near the entrance',
  ...overrides
});

describe('TC-028/029 validateItemReport', () => {
  it('TC-028/029 accepts valid input', () => {
    const result = validReport();

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    console.log('TC-028/029 valid report: accepted (valid=true, errors=0)');
  });

  it('TC-023 rejects an invalid report type with the exact enum error', () => {
    const result = validReport({ report_type: 'missing' });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Choose whether you lost or found the item, then try again.');
    console.log(`TC-023 invalid report type "missing": rejected (status=${result.valid ? 'valid' : 'invalid'})`);
  });

  it('TC-030 rejects an empty item name', () => {
    const result = validReport({ item_name: '' });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Please fill in all required fields.');
    console.log('TC-030 empty item name: rejected');
  });

  it('TC-030 rejects a whitespace-only item name', () => {
    const result = validReport({ item_name: '   ' });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Please fill in all required fields.');
    console.log('TC-030 whitespace-only item name: rejected');
  });

  it('TC-028/029 trims surrounding whitespace before measuring and returning values', () => {
    const result = validReport({
      item_name: '  Blue umbrella  ',
      location_found_lost: '  Library  ',
      description: '  Left near the entrance  '
    });

    expect(result.valid).toBe(true);
    expect(result.value.item_name).toBe('Blue umbrella');
    expect(result.value.location_found_lost).toBe('Library');
    expect(result.value.description).toBe('Left near the entrance');
    console.log(`TC-028/029 trimmed item_name="${result.value.item_name}"`);
  });

  it('TC-028/029 preserves ñ and apostrophes and trims outer spaces', () => {
    const result = validReport({ item_name: "  Peñafrancia O'Brien grant  " });

    expect(result.valid).toBe(true);
    expect(result.value.item_name).toBe("Peñafrancia O'Brien grant");
    console.log(`TC-028/029 special characters: "${result.value.item_name}"`);
  });

  it('TC-030 handles a missing body without throwing', () => {
    expect(() => validateItemReport()).not.toThrow();

    const result = validateItemReport();
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Choose whether you lost or found the item, then try again.');
    console.log('TC-030 missing body: no throw, invalid result');
  });

  it('TC-024 exports the allowed categories', () => {
    expect(CATEGORIES).toContain('Electronics');
    expect(CATEGORIES).toContain('Other');
    console.log(`TC-024 allowed categories: ${CATEGORIES.length} exported`);
  });

  it('TC-032 rejects mismatched ownership challenge fields', () => {
    const result = validReport({ secret_challenge: 'What color is the item?', secret_answer: '' });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Enter both the ownership question and its private correct answer, or leave both blank.');
    console.log('TC-032 mismatched ownership challenge: rejected');
  });

  it('TC-032 rejects ownership text longer than 500 characters', () => {
    const text = 'x'.repeat(501);
    const result = validReport({ secret_challenge: text, secret_answer: text });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('The ownership question and answer must each be 500 characters or fewer.');
    console.log('TC-032 ownership text 501 characters: rejected');
  });
});

describe('TC-035/036 validateClaim proof boundaries', () => {
  it.each([
    { length: 0, valid: false, description: 'proof length 0 is 1 character below the minimum' },
    { length: 1, valid: true, description: 'proof length 1 is the exact minimum' },
    { length: 500, valid: true, description: 'proof length 500 is the exact maximum' },
    { length: 501, valid: false, description: 'proof length 501 is 1 character above the maximum' }
  ])('TC-035/036 $description', ({ length, valid }) => {
    const result = validateClaim({ proof_details: 'x'.repeat(length), is_lost_report: false });

    expect(result.valid).toBe(valid);
    if (valid) {
      expect(result.errors).toHaveLength(0);
    } else if (length === 0) {
      expect(result.errors).toContain('Proof of ownership details are required.');
    } else {
      expect(result.errors).toContain('Your answer must be 500 characters or fewer.');
    }
    console.log(`TC-035/036 claim proof length ${length}: ${valid ? 'valid' : 'invalid'}`);
  });

  it('TC-036 uses the lost-report proof error for empty lost-report proof', () => {
    const result = validateClaim({ proof_details: '', is_lost_report: true });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Please provide details about where and how you found the item.');
    console.log('TC-036 empty lost-report proof: lost-report error returned');
  });

  it('TC-035/036 uses the ownership proof error for empty general proof', () => {
    const result = validateClaim({ proof_details: '', is_lost_report: false });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Proof of ownership details are required.');
    console.log('TC-035/036 empty ownership proof: required-proof error returned');
  });

  it('TC-035/036 trims surrounding whitespace before measuring and returning proof', () => {
    const result = validateClaim({ proof_details: '  My distinctive blue strap  ' });

    expect(result.valid).toBe(true);
    expect(result.value.proof_details).toBe('My distinctive blue strap');
    console.log(`TC-035/036 trimmed proof="${result.value.proof_details}"`);
  });

  it('TC-032 requires answers for every verification question', () => {
    const result = validateClaim({
      proof_answers: ['Blue'],
      questions: ['What color?', 'Where was it?']
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Please answer all verification challenge questions.');
    console.log('TC-032 missing verification answer: rejected');
  });

  it('TC-032 rejects verification answers longer than 500 characters', () => {
    const result = validateClaim({
      proof_answers: ['x'.repeat(501)],
      questions: ['Describe it']
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Your answer must be 500 characters or fewer.');
    console.log('TC-032 verification answer 501 characters: rejected');
  });
});
