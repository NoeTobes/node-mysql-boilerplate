"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendEmail = sendEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const config_json_1 = __importDefault(require("../config.json"));
const env = process.env.NODE_ENV || 'development';
const emailConfig = config_json_1.default[env].email;
const transporter = nodemailer_1.default.createTransport({
    host: emailConfig.host,
    port: emailConfig.port,
    secure: emailConfig.secure,
    auth: emailConfig.auth,
});
async function sendEmail(to, subject, html) {
    const mailOptions = {
        from: emailConfig.from,
        to,
        subject,
        html,
    };
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
}
exports.default = { sendEmail };
