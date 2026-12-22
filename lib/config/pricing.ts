export const PRICING = {
  currency: "INR",
  trialDays: 7,

  plans: {
    free: {
      name: "Free",
      price: 0,
      interval: "month",
    },

    plus: {
      name: "Plus",
      price: 99,
      interval: "month",
    },

    pro: {
      name: "Pro",
      price: 199,
      interval: "month",
    },
  },
} as const;