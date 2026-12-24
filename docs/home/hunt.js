// A booking form with nine bugs put in on purpose. check() behaves the way the broken form does and names the bugs that showed.
export const PRICE = 250;
export const BUGS = [
  { id: 'edge', title: 'Age 18 is refused', why: 'The rule says 18 to 60. The code says “more than 18”, so the first allowed age fails.', how: 'Boundary values', tool: ['/boundary-value-generator/', 'Get boundary values'], hint: 'The rule for age has two edges. Try both of them exactly.' },
  { id: 'decimal', title: 'An age of 25.5 is accepted', why: 'The rule asks for a whole number. The code only checks the range.', how: 'Wrong type of value', tool: ['/boundary-value-generator/', 'Get boundary values'], hint: 'Is every number between 18 and 60 a whole number?' },
  { id: 'quote', title: 'A name with an apostrophe is refused', why: 'O’Brien and D’Souza are real names. The code allows letters, spaces, dots and hyphens only.', how: 'Realistic test data', tool: ['/test-data-generator/', 'Make test data'], hint: 'Think of real surnames that contain more than letters.' },
  { id: 'blank', title: 'A name made of spaces is accepted', why: 'The code counts the characters before it removes the spaces, so a blank name passes.', how: 'Empty and blank input', hint: 'Can a field look empty without being empty?' },
  { id: 'cut', title: 'A long name is cut without a message', why: 'The limit is 40 characters. The form should say so, but it drops the rest and confirms the booking.', how: 'Length limits', tool: ['/text-length-tester/', 'Make text of any length'], hint: 'Go past the longest name allowed, then read the confirmation closely.' },
  { id: 'plus', title: 'An email with a plus sign is refused', why: 'asha+work@example.com is a valid address, and many people use the plus sign to sort their mail.', how: 'Valid but unusual input', hint: 'Which symbols can a valid email address have before the @?' },
  { id: 'email', title: 'A broken email address is accepted', why: 'The code only looks for an @ sign, so “asha@” passes and the ticket never arrives.', how: 'Invalid input', hint: 'What is the least you can type that still has an @ in it?' },
  { id: 'negative', title: 'Zero or fewer tickets can be booked', why: 'The code checks the upper limit and forgets the lower one. A negative number even gives a negative total.', how: 'Boundary values', tool: ['/boundary-value-generator/', 'Get boundary values'], hint: 'The rule for tickets has a lower edge too.' },
  { id: 'coupon', title: 'The coupon works more than once', why: 'Each press takes another 10% off, so a patient visitor gets in almost free.', how: 'Repeating an action', hint: 'What happens if you do the same thing twice?' },
];
export const total = (tickets, coupons) => Math.round(tickets * PRICE * 0.9 ** coupons * 100) / 100;
const NUMBER = /^-?\d+(\.\d+)?$/;
export function check({ name, age, email, tickets, coupons = 0 }) {
  const errors = [], found = [], add = id => found.includes(id) || found.push(id); age = age.trim(); tickets = tickets.trim(); email = email.trim();
  const letters = [...name], real = /^[\p{L}\p{M} .'’-]+$/u.test(name);
  if (letters.length < 2) errors.push('Name must have at least 2 characters.');
  else if (!/^[\p{L}\p{M} .-]+$/u.test(name)) { errors.push('Name has characters that are not allowed.'); if (real && name.trim().length > 1 && letters.length <= 40) add('quote'); }
  if (!NUMBER.test(age)) errors.push('Age must be a number.');
  else if (+age <= 18) { errors.push('You must be 18 or older.'); if (+age === 18) add('edge'); }
  else if (+age > 60) errors.push('Age must be 60 or less.');
  if (!email.includes('@')) errors.push('Email must have an @ sign.');
  else if (email.includes('+')) { errors.push('Email is not valid.'); if (/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) add('plus'); }
  if (!/^-?\d+$/.test(tickets)) errors.push('Tickets must be a whole number.');
  else if (+tickets > 10) errors.push('You can book up to 10 tickets.');
  if (errors.length) return { errors, found };
  // The rest only shows once a booking goes through.
  if (!name.trim()) add('blank'); if (letters.length > 40) add('cut'); if (!Number.isInteger(+age)) add('decimal'); if (+tickets < 1) add('negative');
  if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email)) add('email');
  return { errors, found, booking: { name: letters.slice(0, 40).join(''), age, email, tickets: +tickets, total: total(+tickets, coupons) } };
}
