const { Vonage } = require("@vonage/server-sdk");
const mongoose = require("mongoose");
const Verification = mongoose.model("Verification");
const twilio = require("twilio");
const { getDatewithAddedMinutes } = require("../helper/user");

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

const vonage = new Vonage({
  apiKey: process.env.SMS_API_KEY,
  apiSecret: process.env.SMS_SECRET_KEY,
});

const from = "Vonage APIs";

async function sendSMS(to, text) {
  console.log(to, text);
  await vonage.sms
    .send({ to, from, text })
    .then((resp) => {
      console.log("Message sent successfully");
      console.log(resp);
    })
    .catch((err) => {
      console.log("There was an error sending the messages.");
      console.error(err);
    });
}

async function sendTwilioSms(to, text) {
  console.log("tooooooooooo=>", to);
  const client = new twilio(accountSid, authToken);
  await client.messages
    .create({
      body: text,
      to,
      from: "Paul Barber",
    })
    .then((message) => console.log(message.sid));
}

module.exports = {
  sendOtp: async (dial_code, phone) => {
    let ver = await Verification.findOne({ phone });
    let ran_otp = Math.floor(1000 + Math.random() * 9000);
    if (!ver) {
      ver = new Verification({
        phone: phone,
        otp: ran_otp,
        expiration_at: getDatewithAddedMinutes(5),
      });
      await ver.save();
      const t = `Your verification code is: ${ran_otp}`;
      await sendTwilioSms(`${dial_code}${phone}`, t);
    } else {
      if (new Date().getTime() > new Date(ver.expiration_at).getTime()) {
        await Verification.findOneAndUpdate(
          { phone },
          {
            otp: ran_otp,
            verified: false,
            expiration_at: getDatewithAddedMinutes(5),
          }
        );
        const t = `Your verification code is: ${ran_otp}`;
        await sendTwilioSms(`${dial_code}${phone}`, t);
      } else {
        const vv = await Verification.findOneAndUpdate(
          { phone },
          {
            otp: ran_otp,
            verified: false,
            expiration_at: getDatewithAddedMinutes(5),
          }
        );
        const t = `Your verification code is: ${ran_otp}`;
        await sendTwilioSms(`${dial_code}${phone}`, t);
      }
    }

    // await sendTwilioSms(`91${phone}`, t);
  },
};
