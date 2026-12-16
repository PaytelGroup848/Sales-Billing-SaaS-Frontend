import api from "./axios.js";

// Create a Razorpay order for a given plan (also used for extra user seats).
export const createOrder = (planName) =>
  api.post("/payment/create-order", { planName }).then((r) => r.data.data);

// Buy extra user seats (₹1000/user/year) on top of the current plan.
export const createExtraUsersOrder = (quantity) =>
  api
    .post("/payment/create-order", { type: "extra_users", quantity })
    .then((r) => r.data.data);

// Verify the Razorpay payment signature and activate the purchase.
export const verifyPayment = (data) =>
  api.post("/payment/verify", data).then((r) => r.data.data);
