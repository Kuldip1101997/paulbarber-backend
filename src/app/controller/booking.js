const mongoose = require("mongoose");

const Book = mongoose.model("Book");
const Cart = mongoose.model("Cart");
const Ticket = mongoose.model("Ticket");

module.exports = {
  create: async (req, res) => {
    try {
      let payload = req?.body;
      console.log(payload);

      payload.data.map(async (item) => {
        item.user = req.user._id;
        item.generatedDate = new Date();
        let tic = new Book(item);
        await tic.save();
        await Cart.findByIdAndUpdate(item.cartItemId, { active: false });
      });

      return res
        .status(200)
        .json({ success: true, message: "Booking Successfully" });
    } catch (err) {
      console.log(err);
      return res.status(400).json({ success: false, duplicate: false });
    }
  },

  getBook: async (req, res) => {
    try {
      let tics = await Book.find({
        user: req.user._id,
        active: true,
      }).populate({
        path: "ticket",
        match: { start_date: { $gte: new Date().getTime() } },
      });
      const tic = tics.filter((f) => f?.ticket !== null);
      return res.status(200).json({ success: true, data: tic });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  getAllBook: async (req, res) => {
    try {
      let tic = await Book.find({
        active: true,
      }).populate("ticket user", "-password");

      return res.status(200).json({ success: true, data: tic });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  getAllBookByID: async (req, res) => {
    try {
      if (req?.params?.ticket === "All") {
        const ticket = await Ticket.find();
        return res.status(200).json({ success: true, data: ticket });
      }
      const ticket = await Ticket.findById(req?.params?.ticket);
      const newDate = new Date(ticket.answer);
      let cond = {
        $gte: new Date(newDate).getTime(),
      };
      let tic = await Book.find({
        active: true,
        ticket: req.params.ticket,
        generatedDate: cond,
      })
        .sort({ generatedDate: 1 })
        .limit(1);

      let tics = await Book.find({
        active: true,
        ticket: req.params.ticket,
      }).populate("user ticket", "-password");

      let data = [];
      if (tics.length > 0) {
        await Promise.all(
          tics.map((item) => {
            if (item?._id.toString() === tic[0]?._id.toString()) {
              item._doc.winner = true;
            }
            data.push(item);
          })
        );
        data = data.sort((a, b) => a.user.createdAt - b.user.createdAt);
        return res.status(200).json({ success: true, data });
      } else {
        return res.status(200).json({ success: true, data });
      }
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  chooseWinner: async (req, res) => {
    try {
      const payload = req.body;
      const ticket = await Ticket.findById(payload.ticket);
      const newDate = new Date(ticket.answer);
      if (payload.type === "m") {
        newDate.setMinutes(newDate.getMinutes() - Number(payload.value));
      } else if (payload.type === "h") {
        newDate.setHours(newDate.getHours() - Number(payload.value));
      } else if (payload.type === "d") {
        newDate.setDate(newDate.getDate() - Number(payload.value));
      }
      console.log(newDate, ticket.answer);
      let cond = {
        $gte: new Date(newDate).getTime(),
        $lte: new Date(ticket.answer).getTime(),
      };
      let tic = await Book.find({
        active: true,
        ticket: payload.ticket,
        generatedDate: cond,
      })
        .populate("user", "-password")
        .sort({ generatedDate: 1 });

      return res.status(200).json({ success: true, data: tic });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  createCart: async (req, res) => {
    try {
      let payload = req?.body;
      payload.user = req.user._id;
      const c = await Cart.findOne({
        ticket: payload.ticket,
        user: req.user._id,
        active: true,
      });
      console.log(c);
      if (c) {
        return res
          .status(404)
          .json({ success: false, message: "Already added to cart" });
      }

      console.log(payload);
      let tic = new Cart(payload);
      let t = await tic.save();
      return res
        .status(200)
        .json({ success: true, data: t, message: "Added to cart" });
    } catch (err) {
      console.log(err);
      return res.status(400).json({ success: false, duplicate: false });
    }
  },

  getCartByUser: async (req, res) => {
    console.log(req.user._id);
    try {
      let tic = await Cart.find({ user: req.user._id, active: true }).populate(
        "ticket"
      );
      let data = [];
      console.log(tic);
      if (tic.length > 0) {
        await Promise.all(
          tic.map(async (item, i) => {
            if (item.ticket?._id) {
              let book = await Book.find({ ticket: item.ticket?._id });
              let total = book.reduce(
                (accumulator, items) => accumulator + Number(items.qty),
                0
              );
              data.push({
                ...item._doc,
                ticket: { ...item._doc.ticket._doc, soldTickets: total },
              });
            }

            if (tic.length === i + 1) {
              // res.status(200).json({ success: true, data });
            }
          })
        );
        res.status(200).json({ success: true, data });
      } else {
        res.status(200).json({ success: true, data });
      }
      // res.status(200).json({ success: true, data: tic });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },

  deleteCartItem: async (req, res) => {
    try {
      let payload = req.body;
      console.log(payload);
      await Cart.findByIdAndDelete(payload.id);
      res
        .status(200)
        .json({ success: true, message: "Ticket deleted to cart" });
    } catch (err) {
      console.log(err);
      res.status(400).json({ success: false, duplicate: false });
    }
  },
};
