const nodemailer = require("nodemailer")


const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, 
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const verifyMailConnection = async () => {
    try {
        await transporter.verify();
        console.log("Nodemailer Connected Successfully");
    } 
    
    catch (error) {
        console.error("Nodemailer not Connected", error);
    }
};

const sendMail = async (pdfBuffer, htmlContent) => {
    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: "s.kishore@eternalrobotics.com",
        subject: "Daily Inspection Report",
        text: "Attached is your daily report.",
        html: htmlContent,
        attachments: [
        {
            filename: "report.pdf",
            content: pdfBuffer,
        },
        ],
    });
};

module.exports = {
    sendMail,
    verifyMailConnection,
    transporter
}