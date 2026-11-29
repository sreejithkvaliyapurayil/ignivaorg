const adminEmails = new Set([
  'ignivatechisland@gmail.com',
  'sreejithkvaliyapurayil@gmail.com',
]);

export function isIrexAdmin(signInProvider: unknown, verified: unknown, email: unknown) {
  return signInProvider === 'google.com' && verified === true
    && typeof email === 'string' && adminEmails.has(email);
}
