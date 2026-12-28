const CATEGORIES = [
  'Electronics',
  'Keys & Lanyards',
  'IDs & Cards',
  'Bags & Wallets',
  'Tumblers & Bottles',
  'Books & Documents',
  'Clothing & Accessories',
  'Other'
];

function toTrimmedString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateItemReport(input) {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const {
    report_type,
    item_name,
    category,
    location_found_lost,
    description,
    secret_challenge,
    secret_answer,
    verification_pairs
  } = body;

  const errors = [];
  const type = typeof report_type === 'string' && ['lost', 'found'].includes(report_type) ? report_type : '';
  const name = toTrimmedString(item_name);
  const rawCategory = toTrimmedString(category);
  const cat = rawCategory || 'Other';
  const location = toTrimmedString(location_found_lost);
  const desc = toTrimmedString(description);
  const challenge = toTrimmedString(secret_challenge) || null;
  const answer = toTrimmedString(secret_answer) || null;

  if (!type) {
    errors.push('Choose whether you lost or found the item, then try again.');
  }
  if (!name || !location || !desc) {
    errors.push('Please fill in all required fields.');
  }

  if (Array.isArray(verification_pairs)) {
    const normalizedPairs = verification_pairs.map((pair) => {
      const entry = pair && typeof pair === 'object' && !Array.isArray(pair) ? pair : {};
      return {
        question: toTrimmedString(entry.question),
        answer: toTrimmedString(entry.answer)
      };
    });
    if (normalizedPairs.length > 5) {
      errors.push('You can add up to 5 verification questions.');
    }
    if (normalizedPairs.some((pair) => Boolean(pair.question) !== Boolean(pair.answer))) {
      errors.push('Enter both the ownership question and its private correct answer, or leave both blank.');
    }
    if (normalizedPairs.some((pair) => pair.question.length > 500 || pair.answer.length > 500)) {
      errors.push('The ownership question and answer must each be 500 characters or fewer.');
    }
  } else {
    if (Boolean(challenge) !== Boolean(answer)) {
      errors.push('Enter both the ownership question and its private correct answer, or leave both blank.');
    }
    if ((challenge && challenge.length > 500) || (answer && answer.length > 500)) {
      errors.push('The ownership question and answer must each be 500 characters or fewer.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    value: {
      report_type: type,
      item_name: name,
      category: CATEGORIES.includes(cat) ? cat : 'Other',
      location_found_lost: location,
      description: desc,
      secret_challenge: challenge,
      secret_answer: answer
    }
  };
}

function validateClaim(input) {
  const body = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const { proof_details, proof_answers, questions, is_lost_report } = body;

  const errors = [];
  const answers = Array.isArray(proof_answers)
    ? proof_answers.map((answer) => toTrimmedString(answer))
    : (proof_details !== undefined
      ? [toTrimmedString(proof_details)]
      : []);
  const proof = answers.join('\n').trim();
  const challengeQuestions = Array.isArray(questions) ? questions : [];

  if (challengeQuestions.length > 0) {
    if (challengeQuestions.some((_, index) => !answers[index])) {
      errors.push('Please answer all verification challenge questions.');
    }
  } else if (!proof) {
    errors.push(is_lost_report
      ? 'Please provide details about where and how you found the item.'
      : 'Proof of ownership details are required.');
  }

  if (answers.some((answer) => answer.length > 500)) {
    errors.push('Your answer must be 500 characters or fewer.');
  }

  return {
    valid: errors.length === 0,
    errors,
    value: { proof_details: proof }
  };
}

module.exports = { CATEGORIES, validateItemReport, validateClaim };
