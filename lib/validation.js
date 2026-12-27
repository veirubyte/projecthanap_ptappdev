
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

function validateItemReport({
  report_type,
  item_name,
  category,
  location_found_lost,
  description,
  secret_challenge,
  secret_answer,
  verification_pairs
} = {}) {
  const errors = [];
  const type = ['lost', 'found'].includes(report_type) ? report_type : '';
  const name = String(item_name || '').trim();
  const cat = String(category || 'Other').trim();
  const location = String(location_found_lost || '').trim();
  const desc = String(description || '').trim();
  const challenge = String(secret_challenge || '').trim() || null;
  const answer = String(secret_answer || '').trim() || null;

  if (!type) {
    errors.push('Choose whether you lost or found the item, then try again.');
  }
  if (!name || !location || !desc) {
    errors.push('Please fill in all required fields.');
  }

  if (Array.isArray(verification_pairs)) {
    if (verification_pairs.length > 5) {
      errors.push('You can add up to 5 verification questions.');
    }
    if (verification_pairs.some((pair) => Boolean(pair.question) !== Boolean(pair.answer))) {
      errors.push('Enter both the ownership question and its private correct answer, or leave both blank.');
    }
    if (verification_pairs.some((pair) =>
      (pair.question && pair.question.length > 500) || (pair.answer && pair.answer.length > 500))) {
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

function validateClaim({ proof_details, proof_answers, questions, is_lost_report } = {}) {
  const errors = [];
  const answers = Array.isArray(proof_answers)
    ? proof_answers.map((answer) => String(answer || '').trim())
    : (proof_details !== undefined
      ? [String(proof_details || '').trim()]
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