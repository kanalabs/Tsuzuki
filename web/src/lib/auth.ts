import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "./db";

const env = process.env;

// A provider is on only when its keys are set. The login page shows the same list.
const socialProviders = {
  ...(env.LINE_CLIENT_ID && { line: { clientId: env.LINE_CLIENT_ID, clientSecret: env.LINE_CLIENT_SECRET! } }),
  ...(env.APPLE_CLIENT_ID && { apple: { clientId: env.APPLE_CLIENT_ID, clientSecret: env.APPLE_CLIENT_SECRET! } }),
  ...(env.GOOGLE_CLIENT_ID && { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET! } }),
};

export type SocialProvider = keyof typeof socialProviders;
export const enabledSocialProviders = Object.keys(socialProviders) as SocialProvider[];

/** Email and password is for local development only. Real users use LINE, Apple, Google or a passkey. */
export const devLoginEnabled = env.NODE_ENV !== "production";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: devLoginEnabled },
  socialProviders,
  account: { accountLinking: { enabled: true, trustedProviders: ["line", "apple", "google"] } },
  user: {
    additionalFields: { stripeCustomerId: { type: "string", required: false, input: false } },
  },
  plugins: [passkey({ rpName: "Tsuzuki" }), nextCookies()],
});
