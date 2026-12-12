import nodemailer from "nodemailer";
import { envVars } from "../config/env";
import { DB_NAME } from "../../constants";
const { EMAIL_HOST, EMAIL_PASS, EMAIL_PORT, EMAIL_SECURITY, EMAIL_USER } =
  envVars;

const createMailTransport = () =>
  nodemailer.createTransport({
    service: "gmail",
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT),
    secure: EMAIL_SECURITY === "true",
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
    tls: { rejectUnauthorized: false },
  });

export const sendHtmlEmail = async ({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) => {
  const transport = createMailTransport();
  return transport.sendMail({
    from: `${DB_NAME}  ${EMAIL_USER}`,
    to,
    subject,
    html,
  });
};

export const EmailSend = async (
  EmailTo: string,
  EmailText: string,
  EmailSubject: string
) => {
  return sendHtmlEmail({
    to: EmailTo,
    subject: EmailSubject,
    html: `<!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Email Template</title>
              <style>
                body {
                  font-family: Arial, sans-serif;
                  background-color: #f4f4f4;
                  margin: 0;
                  padding: 0;
                }
                .container {
                  width: 100%;
                  max-width: 600px;
                  margin: 20px auto;
                  background-color: #ffffff;
                  border-radius: 8px;
                  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }
                .header {
                  background-color: #4CAF50;
                  padding: 20px;
                  text-align: center;
                  color: #ffffff;
                  border-top-left-radius: 8px;
                  border-top-right-radius: 8px;
                }
                .header h1 {
                  margin: 0;
                }
                .content {
                  padding: 20px;
                  text-align: left;
                  color: #333333;
                }
                .content h2 {
                  color: #4CAF50;
                }
                .content p {
                  line-height: 1.6;
                }
                .button {
                  display: block;
                  width: 100%;
                  text-align: center;
                  margin: 20px 0;
                }
                .button a {
                  background-color: #4CAF50;
                  color: #ffffff;
                  padding: 10px 20px;
                  text-decoration: none;
                  border-radius: 5px;
                }
                .strong_text{
                  font-size: 44px;
                  text-align: center;
                }
                .footer {
                  background-color: #f4f4f4;
                  padding: 10px;
                  text-align: center;
                  font-size: 12px;
                  color: #777777;
                  border-bottom-left-radius: 8px;
                  border-bottom-right-radius: 8px;
                }
              </style>
            </head>
            <body>

              <div class="container">
                <div class="header">
                  <h1>Welcome to ${DB_NAME}</h1>
                </div>

                <div class="content">
                  <h2> Password Reset Request </h2>
                  <p> We received a request to reset the password for your ${DB_NAME} account. </p>
                  <p> Your OTP code is: </p>
                  <p class="strong_text"> <strong>${EmailText}</strong> </p>
                  <p> Never share your OTP or any confidential details with anyone. We will never ask for this information. </p>
                  <p> If you didn't request this password reset, you can safely ignore this email. </p>
                </div>

                <div class="footer">
                  <p>Thanks</p>
                  <p>&copy; ${new Date().getFullYear()} ${DB_NAME}. All rights reserved.</p>
                </div>
              </div>

            </body>
            </html>
      `,
  });
};
