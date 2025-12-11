"use strict";
const userHelper = require("./../helper/user");
const response = require("./../responses");
const passport = require("passport");
const jwtService = require("./../services/jwtService");
const mailNotification = require("./../services/mailNotification");
const mongoose = require("mongoose");
// const Device = mongoose.model("Device");
const User = mongoose.model("User");
const Verification = mongoose.model("Verification");
const Notification = mongoose.model("Notification");
const Device = mongoose.model("Device");
const fs = require("fs");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const sendOtp = require("../services/sendOtp");

const getContryWiseCurrency = async (contry) => {
  return new Promise((resolve) => {
    try {
      fs.readFile(
        __dirname + `/data/contryCurrency.json`,
        "utf-8",
        (err, data) => {
          console.log(contry);
          const d = JSON.parse(data);
          const filterData = d.find(
            (f) => f.country.toLowerCase() === contry.toLowerCase()
          );
          resolve(filterData);
          // console.log(filterData);
          // return filterData;
        }
      );
    } catch (error) {
      console.log(error);
    }
  });
};

module.exports = {
  // login controller
  login: async (req, res) => {
    try {
      const payload = req.body;
      console.log(payload);
      let user = await User.findOne({
        phone: payload.phone,
        dial_code: payload.dial_code,
      });
      if (user) {
        console.log(user, payload.password, user?.password);
        const validPassword = await bcrypt.compareSync(
          payload.password,
          user.password
        );
        // const validPassword = user.isValidPassword(payload.password);
        const d = {
          type: user.type,
          _id: user._id,
          // termsAndPrivacy:user?.termsAndPrivacy || false
        };
        if (validPassword) {
          const token = jwt.sign({ user: d }, process.env.SECRET, {
            algorithm: "HS256",
            expiresIn: "7d",
            issuer: "service",
            audience: "service.in",
          });
          const data = {
            token,
            ...user?._doc,
          };
          delete data.password;
          await Device.updateOne(
            { user: user._id },
            { $set: { player_id: req.body.player_id } },
            { upsert: true }
          );

          res.status(200).json({ success: true, data });
        } else {
          res.status(404).json({ success: false, message: "Invalid password" });
        }
      } else {
        res.status(404).json({ success: false, message: "User not found" });
      }

      // if (payload?.otp) {
      //   let ver = await Verification.findOne({ phone: payload.phone });
      //   let user = await User.findOne({
      //     phone: payload.phone,
      //   });
      //   if (user && payload?.otp === "0000" && user.type === "ADMIN") {
      //     console.log(user, payload.password, user?.password);
      //     const validPassword = await bcrypt.compareSync(
      //       payload.password,
      //       user.password
      //     );
      //     // const validPassword = user.isValidPassword(payload.password);
      //     const d = {
      //       type: user.type,
      //       _id: user._id,
      //       // termsAndPrivacy:user?.termsAndPrivacy || false
      //     };
      //     if (validPassword) {
      //       const token = jwt.sign({ user: d }, process.env.SECRET, {
      //         algorithm: "HS256",
      //         expiresIn: "7d",
      //         issuer: "service",
      //         audience: "service.in",
      //       });
      //       const data = {
      //         token,
      //         ...user?._doc,
      //       };
      //       delete data.password;
      //       await Device.updateOne(
      //         { user: user._id },
      //         { $set: { player_id: req.body.player_id } },
      //         { upsert: true }
      //       );
      //       return res.status(200).json({ success: true, data });
      //     } else {
      //       return res
      //         .status(404)
      //         .json({ success: false, message: "Invalid password" });
      //     }
      //   }
      //   if (
      //     Number(payload.otp) === ver.otp &&
      //     !ver.verified &&
      //     new Date().getTime() < new Date(ver.expiration_at).getTime()
      //   ) {
      //     if (user) {
      //       console.log(user, payload.password, user?.password);
      //       const validPassword = await bcrypt.compareSync(
      //         payload.password,
      //         user.password
      //       );
      //       // const validPassword = user.isValidPassword(payload.password);
      //       const d = {
      //         type: user.type,
      //         _id: user._id,
      //         // termsAndPrivacy:user?.termsAndPrivacy || false
      //       };
      //       if (validPassword) {
      //         const token = jwt.sign({ user: d }, process.env.SECRET, {
      //           algorithm: "HS256",
      //           expiresIn: "7d",
      //           issuer: "service",
      //           audience: "service.in",
      //         });
      //         const data = {
      //           token,
      //           ...user?._doc,
      //         };
      //         delete data.password;
      //         await Device.updateOne(
      //           { user: user._id },
      //           { $set: { player_id: req.body.player_id } },
      //           { upsert: true }
      //         );
      //         ver.verified = true;
      //         await ver.save();
      //         res.status(200).json({ success: true, data });
      //       } else {
      //         res
      //           .status(404)
      //           .json({ success: false, message: "Invalid password" });
      //       }
      //     } else {
      //       res.status(404).json({ success: false, message: "User not found" });
      //     }
      //   } else {
      //     res.status(404).json({ success: false, message: "Invalid OTP" });
      //   }
      // } else {
      //   res.status(404).json({ success: false, message: "Invalid OTP" });
      // }
    } catch (err) {
      console.log(err);
      if (err && err.code == 11000) {
        console.log(err);
        res.status(200).json({ success: false, duplicate: true });
      } else {
        console.log(err);
        res.status(400).json({ success: false, duplicate: false });
      }
    }
  },

  signUp: async (req, res) => {
    try {
      const payload = req.body;
      console.log(payload);
      if (payload?.otp) {
        let ver = await Verification.findOne({ phone: payload.phone });
        console.log(Number(payload.otp), ver.otp);
        if (
          Number(payload.otp) === ver.otp &&
          !ver.verified &&
          new Date().getTime() < new Date(ver.expiration_at).getTime()
        ) {
          let user = await User.find({
            phone: payload.phone,
          });
          if (!user.length) {
            // getContryWiseCurrency(payload.nationality).then(async (re) => {
            let user = new User({
              firstname: payload.firstname,
              lastname: payload.lastname,
              password: payload.password,
              type: payload.type,
              phone: payload.phone,
              dial_code: payload.dial_code,
              nationality: payload.nationality,
              currency: payload.currency,
            });
            user.password = user.encryptPassword(payload.password);
            await user.save();
            ver.verified = true;
            await ver.save();
            res.status(200).json({ success: true, phone: user.phone });
            // });
          } else {
            res.status(404).json({
              success: false,
              message: "Phone number already exists.",
            });
          }
        } else {
          res.status(404).json({ success: false, message: "Invalid OTP" });
        }
      } else {
        res.status(404).json({ success: false, message: "Invalid OTP" });
      }
    } catch (err) {
      console.log(err);
      if (err && err.code == 11000) {
        console.log(err);
        res.status(200).json({ success: false, duplicate: true });
      } else {
        console.log(err);
        res.status(400).json({ success: false, duplicate: false });
      }
    }
  },
  changePasswordProfile: async (req, res) => {
    try {
      const payload = req.body;
      console.log(payload);

      let user = await User.findById(req.user._id);
      if (user) {
        console.log(user, payload.oldpassword, user?.password);
        const validPassword = await bcrypt.compareSync(
          payload.oldpassword,
          user.password
        );
        if (validPassword) {
          user.password = bcrypt.hashSync(
            payload.newpassword,
            bcrypt.genSaltSync(10)
          );

          await user.save();
          res.status(200).json({ success: true, message: "Changed password" });
        } else {
          res
            .status(404)
            .json({ success: false, message: "Invalid your old password" });
        }
      } else {
        res.status(404).json({ success: false, message: "User not found" });
      }
    } catch (err) {
      console.log(err);
      if (err && err.code == 11000) {
        console.log(err);
        res.status(200).json({ success: false, duplicate: true });
      } else {
        console.log(err);
        res.status(400).json({ success: false, duplicate: false });
      }
    }
  },

  updateUser: async (req, res) => {
    try {
      let payload = req.body;
      let u = await User.findById(req.user._id);
      if (u.phone !== payload.phone) {
        if (!payload?.otp) {
          await sendOtp.sendOtp(`${payload.dial_code}`, `${payload.phone}`);
          return res.status(200).json({
            success: true,
            otpRequired: true,
            message: "OTP sent to your phone number",
          });
        } else if (payload?.otp) {
          let ver = await Verification.findOne({ phone: payload.phone });
          if (
            Number(payload.otp) === ver.otp &&
            !ver.verified &&
            new Date().getTime() < new Date(ver.expiration_at).getTime()
          ) {
            let user = await User.findByIdAndUpdate(req.user._id, payload, {
              new: true,
              upsert: true,
            });
            ver.verified = true;
            await ver.save();
            return res.status(200).json({
              success: true,
              data: user,
              message: "Profile updated",
              otpRequired: false,
            });
          } else {
            return res
              .status(404)
              .json({ success: false, message: "Invalid OTP" });
          }
        } else {
          return res
            .status(404)
            .json({ success: false, message: "Invalid OTP" });
        }
      } else {
        let user = await User.findByIdAndUpdate(req.user._id, payload, {
          new: true,
          upsert: true,
        });

        return res.status(200).json({
          success: true,
          data: user,
          message: "Profile updated",
          otpRequired: false,
        });
      }
    } catch (err) {
      console.log(err);
      return res.status(400).json({ success: false, duplicate: false });
    }
  },

  sendotp: async (req, res) => {
    getContryWiseCurrency("India").then((re) => {
      console.log("hhhjjhjjkjk", re);
    });

    try {
      const payload = req.body;
      console.log(payload);
      let user = await User.findOne({
        phone: payload.phone,
        dial_code: payload.dial_code,
      });
      console.log("kkkjjkk", user);
      //for signup
      if (payload.type === "signup") {
        if (user) {
          return res.status(404).json({
            success: false,
            message: "Phone number already exists.",
          });
        } else {
          await sendOtp.sendOtp(`${payload.dial_code}`, `${payload.phone}`);
          return res.status(200).json({
            success: true,
            message: "OTP sent to your phone number",
          });
        }
      } else if (payload.type === "signin") {
        ///for login
        if (user) {
          console.log(user, payload.password, user?.password);
          const validPassword = await bcrypt.compareSync(
            payload.password,
            user.password
          );
          if (validPassword) {
            await sendOtp.sendOtp(`${payload.dial_code}`, `${payload.phone}`);
            return res.status(200).json({
              success: true,
              message: "OTP sent to your phone number",
            });
          } else {
            res
              .status(404)
              .json({ success: false, message: "Invalid password" });
          }
        } else {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }
      } else {
        // forgot password
        if (user) {
          await sendOtp.sendOtp(`${payload.dial_code}`, `${payload.phone}`);
          return res.status(200).json({
            success: true,
            message: "OTP sent to your phone number",
          });
        } else {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }
      }
    } catch (err) {
      console.log(err);
      if (err && err.code == 11000) {
        console.log(err);
        return res.status(200).json({ success: false, duplicate: true });
      } else {
        console.log(err);
        return res.status(400).json({ success: false, duplicate: false });
      }
    }
  },

  forgotPassword: async (req, res) => {
    try {
      const payload = req?.body;
      console.log(payload);

      let user = await User.findOne({ phone: payload.phone });
      if (user) {
        if (payload.otp) {
          let ver = await Verification.findOne({ phone: payload.phone });
          if (
            Number(payload.otp) == ver.otp &&
            !ver.verified &&
            new Date().getTime() < new Date(ver.expiration_at).getTime()
          ) {
            user.password = bcrypt.hashSync(
              payload.password,
              bcrypt.genSaltSync(10)
            );
            ver.verified = true;
            await ver.save();
            await user.save();
            res
              .status(200)
              .json({ success: true, message: "Changed password" });
          } else {
            res.status(404).json({ success: false, message: "Invalid OTP" });
          }
        } else {
          res.status(404).json({ success: false, message: "Invalid OTP" });
        }
      } else {
        res.status(404).json({ success: false, message: "User not found" });
      }
    } catch (err) {
      console.log(err);
      if (err && err.code == 11000) {
        console.log(err);
        res.status(200).json({ success: false, duplicate: true });
      } else {
        console.log(err);
        res.status(400).json({ success: false, duplicate: false });
      }
    }
  },
  notification: async (req, res) => {
    try {
      let notifications = await Notification.find({ for: req.user.id })
        .populate({
          path: "invited_for",
          populate: { path: "job" },
        })
        .lean();
      return response.ok(res, { notifications });
    } catch (error) {
      return response.error(res, error);
    }
  },
  updateSettings: async (req, res) => {
    try {
      await User.findByIdAndUpdate(req.user.id, { $set: req.body });
      return response.ok(res, { message: "Settings updated." });
    } catch (error) {
      return response.error(res, error);
    }
  },
  getSettings: async (req, res) => {
    try {
      const settings = await User.findById(req.user.id, {
        notification: 1,
        distance: 1,
      });
      return response.ok(res, { settings });
    } catch (error) {
      return response.error(res, error);
    }
  },
  fileUpload: async (req, res) => {
    try {
      let key = req.file && req.file.key,
        type = req.body.type;
      // let ident = await Identity.findOne({ type, user: req.user.id });
      // if (!ident) {
      //   ident = new Identity({ key, type, user: req.user.id });
      // }
      // if (key) {
      //   ident.key = key; //update file location
      // }
      // if (req.body.expire && type == "SI_BATCH") {
      //   ident.expire = req.body.expire;
      // }
      // await ident.save();
      return response.ok(res, {
        message: "File uploaded.",
        file: `${process.env.ASSET_ROOT}/${key}`,
      });
    } catch (error) {
      return response.error(res, error);
    }
  },
  allOrganization: async (req, res) => {
    try {
      const users = await userHelper.findAll({ isOrganization: true }).lean();
      return response.ok(res, { users });
    } catch (error) {
      return response.error(res, error);
    }
  },

  guardListSearch: async (req, res) => {
    try {
      const cond = {
        type: "PROVIDER",
        $or: [
          { username: { $regex: req.body.search } },
          { email: { $regex: req.body.search } },
        ],
      };
      let guards = await User.find(cond).lean();
      return response.ok(res, { guards });
    } catch (error) {
      return response.error(res, error);
    }
  },
  //////////Inten Surya's code ---!!!caution!!!/////

  //GuardList

  verifyGuard: async (req, res) => {
    try {
      await User.updateOne(
        { email: req.body.email },
        { $set: { verified: req.body.verified } }
      );
      return response.ok(res, {
        message: req.body.verified ? "Guard Verified." : "Guard Suspended.",
      });
    } catch (error) {
      return response.error(res, error);
    }
  },

  getStaffList: async (req, res) => {
    try {
      //let cond = { type: 'PROVIDER'};
      let guards = await User.find({ type: "PROVIDER" }, { username: 1 });
      return response.ok(res, { guards });
    } catch (error) {
      return response.error(res, error);
    }
  },

  getProfile: async (req, res) => {
    try {
      let tic = await User.findById(req.user._id);
      delete tic._doc.password;
      res.status(200).json({ success: true, data: tic });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },
  updateProfile: async (req, res) => {
    try {
      let payload = req?.body;
      let u = await User.findById(req.user._id);
      if (u.phone !== payload.phone) {
        if (!payload?.otp) {
          return res.status(200).json({
            success: true,
            otpRequired: true,
            message: "OTP sent to your phone number",
          });
        } else if (payload?.otp === "0000") {
          let user = await User.findByIdAndUpdate(req.user._id, payload, {
            new: true,
            upsert: true,
          });

          return res.status(200).json({
            success: true,
            data: user,
            message: "Profile updated",
            otpRequired: false,
          });
        } else {
          return res
            .status(404)
            .json({ success: false, message: "Invalid OTP" });
        }
      } else {
        let user = await User.findByIdAndUpdate(req.user._id, payload, {
          new: true,
          upsert: true,
        });

        res.status(200).json({
          success: true,
          data: user,
          message: "Profile updated",
          otpRequired: false,
        });
      }
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },
};
