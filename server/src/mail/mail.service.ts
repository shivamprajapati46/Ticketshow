import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

export interface BookingConfirmationEmail {
  to: string;
  userName: string;
  movieTitle: string;
  showDateTime: Date | string;
  seats: string[];
  amount: number;
  bookingId: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private configService: ConfigService) {}

  private createTransporter() {
    const user = this.configService.get<string>('SMTP_USER');
    const pass = this.configService.get<string>('SMTP_PASS');

    if (!user || !pass) {
      return null;
    }

    const host = this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const port = Number(this.configService.get<string>('SMTP_PORT') || 587);

    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  async sendBookingConfirmation(data: BookingConfirmationEmail) {
    const transporter = this.createTransporter();
    if (!transporter) {
      this.logger.warn(
        `Booking confirmation email skipped for ${data.to}: SMTP_USER / SMTP_PASS not set in .env`,
      );
      return;
    }

    const from =
      this.configService.get<string>('SMTP_FROM') ||
      this.configService.get<string>('SMTP_USER');

    const formattedDate = new Date(data.showDateTime).toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
    });

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #111216; color: #ffffff; padding: 24px; border-radius: 12px;">
        <h2 style="color: #7C3AED; margin-top: 0;">Booking Confirmed!</h2>
        <p>Hi <strong>${data.userName}</strong>,</p>
        <p>Your payment was successful and your tickets are confirmed.</p>
        <div style="background: #1b1d24; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 6px 0;"><strong>Movie:</strong> ${data.movieTitle}</p>
          <p style="margin: 6px 0;"><strong>Showtime:</strong> ${formattedDate}</p>
          <p style="margin: 6px 0;"><strong>Seats:</strong> ${data.seats.join(', ')} (${data.seats.length} ticket${data.seats.length > 1 ? 's' : ''})</p>
          <p style="margin: 6px 0;"><strong>Total Paid:</strong> ₹${Number(data.amount).toLocaleString('en-IN')}</p>
          <p style="margin: 6px 0; color: #9ca3af; font-size: 12px;"><strong>Booking ID:</strong> ${data.bookingId}</p>
        </div>
        <p style="color: #9ca3af; font-size: 13px;">Enjoy the show!<br/>TicketShow Team</p>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: `"TicketShow" <${from}>`,
        to: data.to,
        subject: `Ticket Confirmed: ${data.movieTitle}`,
        html,
      });
      this.logger.log(`Confirmation email sent to ${data.to} for booking ${data.bookingId}`);
    } catch (err) {
      this.logger.error(`Failed to send confirmation email to ${data.to}`, err);
    }
  }
}
