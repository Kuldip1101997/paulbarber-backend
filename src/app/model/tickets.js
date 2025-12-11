"use strict";

const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    image: {
      type: String,
    },
    title: {
      type: String,
      unique: true,
    },
    start_date: {
      type: Date,
    },
    end_date: {
      type: Date,
    },
    winning_price: {
      type: Number,
    },
    ticket_price: {
      type: Number,
    },
    tooltip: {
      type: String,
    },
    currency: {
      type: String,
    },
    capacity: {
      type: Number,
    },
    currency_symbol: {
      type: String,
    },
    answer: {
      type: Date,
    },
    fav: [{ type: mongoose.Types.ObjectId, ref: "User" }],
  },
  {
    timestamps: true,
  }
);
ticketSchema.set("toJSON", {
  getters: true,
  virtuals: false,
  transform: (doc, ret, options) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("Ticket", ticketSchema);
