import { createHmac, timingSafeEqual } from 'crypto';

// Entry QR codes look like "TSHOW1.<bookingId>.<signature>".
// The signature stops anyone from making a valid code for a booking they don't own.
const PREFIX = 'TSHOW1';
const SIGNATURE_LENGTH = 24;

const getSecret = () => {
  const secret = process.env.TICKET_QR_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error('TICKET_QR_SECRET or JWT_SECRET must be set');
  return secret;
};

const sign = (bookingId: string) =>
  createHmac('sha256', getSecret())
    .update(`${PREFIX}:${bookingId}`)
    .digest('base64url')
    .slice(0, SIGNATURE_LENGTH);

export const createEntryCode = (bookingId: string) =>
  `${PREFIX}.${bookingId}.${sign(bookingId)}`;

// Returns the booking id when the code is genuine, otherwise null.
export const readEntryCode = (code: string): string | null => {
  const [prefix, bookingId, signature] = (code || '').trim().split('.');
  if (prefix !== PREFIX || !bookingId || !signature) return null;

  const expected = Buffer.from(sign(bookingId));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return bookingId;
};
