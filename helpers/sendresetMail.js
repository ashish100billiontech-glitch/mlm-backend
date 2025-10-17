const nodemailer = require("nodemailer");
require("dotenv").config();

const sendMail = async (email, full_name, otp) => {
    try {
        const transporter = nodemailer.createTransport({
            host: process.env.HOST,
            service: process.env.SERVICE,
            port: Number(process.env.EMAIL_PORT),
            secure: Boolean(process.env.SECURE),
            auth: {
                user: process.env.USER,
                pass: process.env.PASS,
            }
        });

        const mailOptions = {
            from: `100billion Tech <noreply${process.env.USER}>`,
            to: email,
            subject: 'Your OTP Code for Reset Password',
            html: `
                <div style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #F6F6F6;">
    <table align="center" width="600" cellpadding="0" cellspacing="0" border="0"
        style="background-color: #FFFFFF; border-radius: 5px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <tr>
            <td style="padding: 20px;">
                <img src="https://100billiontech.com/static/media/100BILLION_TECH_name.aad194ea6504959b3f99.png"
                    alt="Fat Squirrel Logo" style="display: block; max-width: 150px;">
            </td>
        </tr>
        <tr>
            <td style="background-color: #007aff; padding: 40px 20px; color: white;">
                <h1 style="margin: 0; font-size: 24px;">Hey ${full_name},</h1>
                <p style="font-size: 16px; margin: 10px 0;">
                    As per your request, the One Time Password (OTP) for your 100billion Tech account is
                </p>
                <div style="text-align: center; margin: 20px 20px 20px 20px;">
                    <span
                        style="display: inline-block; font-size: 24px; font-weight: bold; padding: 10px 20px; border-radius: 5px; background-color: #f0f0f0; color: #333;">${otp}</span>
                </div>
                
            </td>
        </tr>
        <tr>
            
            <td align="center" style="padding: 20px; font-size: 12px; color: #777777;">
                <p style="margin-bottom: 20px;font-size: 14px;">For security reasons, do not share this OTP with anyone. If you did not
                    request this OTP, please ignore this message.</p>
                <p>If you have any questions or complaints, please contact us.</p>
                <p>
                    <a href="https://100billiontech.com/terms-conditions" style="color: #003DFF; text-decoration: none;">Terms of Use</a> |
                    <a href="https://100billiontech.com/privacy-policy" style="color: #003DFF; text-decoration: none;">Privacy Policy</a> |
                    <a href="https://100billiontech.com/contact-us" style="color: #003DFF; text-decoration: none;">Contact Us</a>
                </p>
                <p>E-10 4th floor, Nemi Krishna Building, Jethwa Nagar Opposite Bajaj School, Kandivali West, 400067</p>
            </td>
        </tr>
    </table>
</div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log("Mail sent successfully");
    } catch (error) {
        console.log("Email not sent!");
        console.log(error);
        throw error;
    }
};


module.exports = sendMail;