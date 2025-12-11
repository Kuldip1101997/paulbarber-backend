const stripe = require("stripe")(process.env.NEXT_PUBLIC_STRIPE_API_SECRET_KEY);
const response = require("./../responses");

module.exports = {
  paymentIntent: async (req, res) => {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: req.body.amount,
        currency: req.body.currency,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return response.ok(res, {
        clientSecret: paymentIntent.client_secret,
        price: req.body.amount,
      });
    } catch (e) {
      console.log(e);
      return response.error(res, e.message);
    }
  },
};
