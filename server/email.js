import nodemailer from 'nodemailer';

export async function sendRegistrationEmail(to, name, applicationNumber) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`SMTP not configured. Registration email skipped for ${to}.`);
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: 'M.Tech Entrance Registration Successful',
    text: `Dear ${name},\n\nYour registration is successful.\nApplication Number: ${applicationNumber}\nYou can now log in using the email address and password you created during registration.\n\nM.Tech Entrance Portal`
  });
  return true;
}
