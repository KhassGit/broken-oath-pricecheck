// Reproducible game inputs and a verified drop model are separate decisions.
export function assessWikiReview(inputDigest, acceptance, reviews) {
  const valid = typeof inputDigest === 'string' && /^[a-f0-9]{64}$/.test(inputDigest);
  const inputsAccepted = Boolean(
    valid && acceptance?.schema === 1 && acceptance.inputDigest === inputDigest,
  );
  const verified = Boolean(
    inputsAccepted &&
    reviews?.schema === 1 &&
    Array.isArray(reviews.dropFormulaInputDigests) &&
    reviews.dropFormulaInputDigests.includes(inputDigest),
  );
  return { inputsAccepted, verified };
}
