const admin = require("firebase-admin");
var serviceAccount = require("../../../paul-barber-firebaseConfig.json");
const mongoose = require("mongoose");
const Device = mongoose.model("Device");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const sendNotification = async (content, donation, player_ids) => {
  console.log(content, donation, player_ids);
  const messaging = admin.messaging();
  donation.title;
  let message = {
    notification: {
      title: content,
      body: donation.title,
    },
    android: {
      notification: {
        sound: "default",
        click_action: "android_notification_action",
      },
    },

    apns: {
      payload: {
        aps: {
          sound: "default",
        },
      },
    },
    tokens: player_ids,
    //   tokens: [
    //     "dCfzDfd1Sm6yvglg2l2kGI:APA91bEvnommFEZtbkrcyxG3XtIy2Y7b1rYGLxcPJgjQMKiiJIb-7x7bPVpFyFIi1AQwF5n_5VRqwDdNa7i6xckPYZZHi9uxvK74o5JbtFrt7FB_ph2CIaQAEYP57Dcse28WOVIH3ddb",
    //   ],
    data: {
      data: JSON.stringify(donation),
    },
    webpush: {
      headers: {
        Urgency: "high",
      },
    },
  };

  await messaging.sendEachForMulticast(message).then((result) => {
    console.log(result);
  });
};

module.exports = {
  push: async (content, donation = null) => {
    const devices = await Device.find();
    let player_ids = await devices.map((d) => d.player_id);
    // const notObj = { for: user, message: content };
    // if (donation) notObj.donation = donation._id;
    // await Notification.create(notObj);
    player_ids = player_ids.filter((f) => f !== null);
    if (player_ids.length > 0) {
      await sendNotification(content, donation, player_ids);
    }
  },

  sendPerticularUser: async (content, donation, user) => {
    let player_ids = [];
    await user.forEach(async (id, index) => {
      const u = await Device.findOne({ user: id });
      console.log(u);
      if (u) {
        player_ids.push(u.player_id);
      }
      if (user.length === index + 1) {
        console.log(player_ids);
        player_ids = player_ids.filter((f) => f !== null);
        if (player_ids.length > 0) {
          await sendNotification(content, donation, player_ids);
        }
      }
    });
  },
};
