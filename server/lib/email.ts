/**
 * Email Service
 * Per Architecture ADR-008 (Nodemailer + SendGrid for Email Delivery)
 * [HIGH] Pattern 23: Background Task Error Handling
 */

import nodemailer from 'nodemailer';
import { config } from './config.js';

// Types for email options
interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

// Create transporter based on configuration
function createTransporter(): nodemailer.Transporter | null {
  if (!config.emailEnabled) {
    return null;
  }

  if (!config.emailApiKey) {
    console.warn('Email enabled but EMAIL_API_KEY not set');
    return null;
  }

  // Configure based on service
  if (config.emailService === 'sendgrid') {
    return nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: config.emailApiKey,
      },
    });
  }

  // Add more email services as needed
  console.warn(`Unknown email service: ${config.emailService}`);
  return null;
}

let transporter: nodemailer.Transporter | null = null;

/**
 * Send an email.
 * In development or when email is disabled, logs to console instead.
 */
export async function sendEmail(options: EmailOptions): Promise<void> {
  // Initialize transporter lazily
  if (transporter === undefined) {
    transporter = createTransporter();
  }

  // If no transporter, log to console (dev mode)
  if (!transporter) {
    console.log('=== EMAIL (not sent - email disabled) ===');
    console.log(`To: ${options.to}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Body: ${options.text}`);
    console.log('==========================================');
    return;
  }

  try {
    await transporter.sendMail({
      from: config.emailFrom,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
  } catch (error) {
    // [HIGH] Pattern 23: Log errors with full context
    console.error('Failed to send email:', {
      to: options.to,
      subject: options.subject,
      error: error instanceof Error ? error.message : error,
    });
    // Don't throw - email failure shouldn't crash the request
  }
}

/**
 * Send email verification email
 */
export async function sendVerificationEmail(
  email: string,
  token: string
): Promise<void> {
  const verificationUrl = `${config.frontendUrl}/verify-email?token=${token}`;

  await sendEmail({
    to: email,
    subject: 'Verify your Foundry account',
    text: `Welcome to Foundry!\n\nPlease verify your email by clicking the link below:\n\n${verificationUrl}\n\nThis link will expire in 24 hours.\n\nIf you didn't create an account, you can ignore this email.`,
    html: `
      <h1>Welcome to Foundry!</h1>
      <p>Please verify your email by clicking the link below:</p>
      <p><a href="${verificationUrl}">Verify Email</a></p>
      <p>Or copy and paste this URL into your browser:</p>
      <p>${verificationUrl}</p>
      <p>This link will expire in 24 hours.</p>
      <p>If you didn't create an account, you can ignore this email.</p>
    `,
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(
  email: string,
  token: string
): Promise<void> {
  const resetUrl = `${config.frontendUrl}/reset-password?token=${token}`;

  await sendEmail({
    to: email,
    subject: 'Reset your Foundry password',
    text: `You requested a password reset for your Foundry account.\n\nClick the link below to reset your password:\n\n${resetUrl}\n\nThis link will expire in 1 hour.\n\nIf you didn't request this, you can ignore this email.`,
    html: `
      <h1>Reset your password</h1>
      <p>You requested a password reset for your Foundry account.</p>
      <p>Click the link below to reset your password:</p>
      <p><a href="${resetUrl}">Reset Password</a></p>
      <p>Or copy and paste this URL into your browser:</p>
      <p>${resetUrl}</p>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this, you can ignore this email.</p>
    `,
  });
}

/**
 * Send team invitation email
 */
export async function sendInvitationEmail(
  email: string,
  token: string,
  organizationName: string,
  inviterName?: string
): Promise<void> {
  const inviteUrl = `${config.frontendUrl}/invite/${token}`;

  const inviterText = inviterName ? `${inviterName} has invited you` : 'You have been invited';

  await sendEmail({
    to: email,
    subject: `Join ${organizationName} on Foundry`,
    text: `${inviterText} to join ${organizationName} on Foundry.\n\nClick the link below to accept the invitation:\n\n${inviteUrl}\n\nThis link will expire in 7 days.\n\nIf you weren't expecting this invitation, you can ignore this email.`,
    html: `
      <h1>You're invited!</h1>
      <p>${inviterText} to join <strong>${organizationName}</strong> on Foundry.</p>
      <p>Click the link below to accept the invitation:</p>
      <p><a href="${inviteUrl}">Accept Invitation</a></p>
      <p>Or copy and paste this URL into your browser:</p>
      <p>${inviteUrl}</p>
      <p>This link will expire in 7 days.</p>
      <p>If you weren't expecting this invitation, you can ignore this email.</p>
    `,
  });
}
