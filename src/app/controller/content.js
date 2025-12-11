const mongoose = require("mongoose");

const Content = mongoose.model("Content");
const Wapp = mongoose.model("Wapp");
const User = mongoose.model("User");
const Terms = mongoose.model("Terms");

module.exports = {
  create: async (req, res) => {
    try {
      let payload = req?.body;
      console.log(payload);
      if (payload._id) {
        const updatedData = await Content.findByIdAndUpdate(
          payload._id,
          payload,
          { new: true, upsert: true }
        );

        return res.status(200).json({
          success: true,
          data: updatedData,
          message: "Content updated",
        });
      } else {
        let tic = new Content(payload);
        let t = await tic.save();
        res
          .status(200)
          .json({ success: true, data: t, message: "Content added" });
      }
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  createterms: async (req, res) => {
    try {
      let payload = req?.body;
      console.log(payload);
      if (payload._id) {
        const updatedData = await Terms.findByIdAndUpdate(
          payload._id,
          payload,
          {
            new: true,
            upsert: true,
          }
        );
        const user = await User.find();
        user.map(async (u) => {
          await User.findByIdAndUpdate(u._id, { termsAndPrivacy: false });
        });
        return res.status(200).json({
          success: true,
          data: updatedData,
          message: "Content updated",
        });
      } else {
        let tic = new Terms(payload);
        let t = await tic.save();
        res
          .status(200)
          .json({ success: true, data: t, message: "Content added" });
      }
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  getContent: async (req, res) => {
    try {
      let tic = await Content.find();
      let ti = await Terms.find();
      res.status(200).json({
        success: true,
        data: {
          how: tic,
          terms: ti,
        },
      });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  getWapp: async (req, res) => {
    try {
      let tic = await Wapp.find();
      res.status(200).json({ success: true, data: tic });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  createWhatsapp: async (req, res) => {
    try {
      let payload = req.body;
      payload.user = req.user._id;

      //   console.log(payload);
      if (payload.id) {
        const updatedData = await Wapp.findByIdAndUpdate(payload.id, payload, {
          new: true,
          upsert: true,
        });
        return res.status(200).json({
          success: true,
          data: updatedData,
          message: "Whatsapp number updated",
        });
      } else {
        let tic = new Wapp(payload);
        let t = await tic.save();
        res
          .status(200)
          .json({ success: true, data: t, message: "Whatsapp number added" });
      }
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },
};
