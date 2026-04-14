import nodemailer from 'nodemailer';
import config from '../config.json';

const env = process.env.NODE_ENV || 'development';
const appConfig = (config as any)[env];

if (!appConfig || !appConfig.email) {
  console.error('Email configuration not found in config.json!');
  process.exit(1);
}

const emailConfig = appConfig.email;

const transporter = nodemailer.createTransport({
  host: emailConfig.host,
  port: emailConfig.port,
  secure: emailConfig.secure || false,
  auth: emailConfig.auth,
});

export async function sendEmail(to: string, subject: string, html: string) {
  try {
    const info = await transporter.sendMail({
      from: emailConfig.from,
      to,
      subject,
      html,
    });
    console.log('Email sent:', info.messageId);
    console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    return info;
  } catch (error) {
    console.error('Failed to send email:', error);
    throw error;
  }
}

export default { sendEmail };