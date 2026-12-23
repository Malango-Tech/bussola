import fs from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins/organization";
import { and, count, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { isCloud, isSelfHosted } from "@/lib/edition";
import { dataDir as configuredDataDir, env } from "@/lib/env";
import { createId } from "@/lib/id";
import { logger } from "@/lib/log";
import { emailConfigured, sendEmail } from "@/lib/notify/email";
import { closeOrganizations } from "./leave";

const log = logger("auth");

/**
 * Identity, in one place, for both editions.
 *
 * Self-hosted accepts exactly one account — the first person to reach /signup
 * claims the instance and every later attempt is refused. Cloud leaves signup
 * open. Everything else (password rules, sessions, organizations) is identical,
 * so there is one auth implementation to reason about rather than two.
 */
let authPromise: Promise<Auth> | undefined;

/**
 * The session signing key.
 *
 * Set BETTER_AUTH_SECRET and it is used as-is; cloud refuses to start without
 * it. A self-hosted install with nothing configured gets a random 32-byte
 * secret generated once and kept in the data directory — not a constant baked
 * into the repository, which every install would share and anyone could use to
 * forge a session cookie for any of them. Persisting it keeps local sessions
 * alive across restarts.
 */
function secret(): string {
  const configured = env().BETTER_AUTH_SECRET;
  if (configured) return configured;

  if (isCloud) {
    throw new Error(
      "BETTER_AUTH_SECRET is required when BUSSOLA_EDITION=cloud.",
    );
  }

  const dataDir = configuredDataDir();
  const secretFile = path.join(dataDir, "auth-secret");

  try {
    const existing = fs.readFileSync(secretFile, "utf8").trim();
    if (existing.length >= 32) return existing;
  } catch (error) {
    // Not created yet — fall through and write one. Anything other than a
    // missing file (a permissions problem, say) is worth knowing about,
    // because the write below is about to fail the same way.
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      log.warn("could not read the session secret", { file: secretFile }, error);
    }
  }

  const generated = randomBytes(32).toString("base64url");
  fs.mkdirSync(dataDir, { recursive: true });
  // Owner-only: this key is equivalent to every session on the instance.
  fs.writeFileSync(secretFile, generated, { mode: 0o600 });
  log.info("generated a session secret", { file: secretFile });

  return generated;
}

/** Where this install is reachable, if it has been told. */
function publicUrl(): string | undefined {
  return (env().BETTER_AUTH_URL ?? env().BUSSOLA_PUBLIC_URL)?.replace(/\/+$/, "");
}

/**
 * Whether a forgotten password can be reset by email.
 *
 * It needs a configured address as well as a mail provider. A link built from
 * the request's Host header could be pointed at a stranger's server by whoever
 * asks for the reset, and would hand them the token.
 */
export function passwordResetAvailable(): boolean {
  return emailConfigured() && publicUrl() !== undefined;
}

/**
 * Failures are logged, not thrown: the caller must not learn from the answer
 * whether an address exists. The address itself stays out of the log.
 */
async function mail(what: string, to: string, subject: string, lines: string[]): Promise<void> {
  const result = await sendEmail({ to, subject, text: lines.join("\n") });
  if (!result.ok) log.warn(`${what} email not sent`, { reason: result.error });
}

/** A URL-safe organization slug derived from the account's email. */
function slugFor(email: string): string {
  const base =
    email
      .split("@")[0]
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24) || "workspace";
  return `${base}-${createId().slice(0, 6)}`;
}

async function build() {
  const db = await getDb();
  const verifyEmail = isCloud && emailConfigured();

  return betterAuth({
    secret: secret(),
    /*
     * Only pinned when configured. Better Auth checks request origins against
     * this, so hardcoding a localhost:3000 default makes every auth request
     * fail with 403 on a self-hosted install running on any other port or
     * domain — with nothing in the response to explain why. Left undefined it
     * infers the origin from the request, which is what self-hosting needs.
     * Cloud sets BETTER_AUTH_URL, so it stays explicit where it matters.
     */
    baseURL: env().BETTER_AUTH_URL,
    database: drizzleAdapter(db, { provider: "pg", schema }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      requireEmailVerification: verifyEmail,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: passwordResetAvailable()
        ? async ({ user, token }: { user: { email: string }; token: string }) => {
            // Not awaited: the wait would tell an existing address from an unknown one.
            void mail("password reset", user.email, "Reset your Bussola password", [
              `Choose a new password: ${publicUrl()}/reset?token=${token}`,
              "",
              "The link is valid for one hour. If you did not ask for it, you can ignore this email.",
            ]);
          }
        : undefined,
    },

    // A self-hosted install is deleted with its data directory. Removing its
    // one account would instead open signup to whoever gets there first.
    user: { deleteUser: { enabled: isCloud, beforeDelete: (user: { id: string }) => closeOrganizations(user.id) } },

    /*
     * Cloud with a mail provider proves an address before it can sign in.
     * Without that, anyone can register someone else's email — squatting the
     * address, and accepting any invitation sent to it. Self-hosted has one
     * account whose owner is at the keyboard, and a cloud deployment with no
     * mail provider cannot send the link, so both keep verification off
     * rather than lock everyone out.
     */
    emailVerification: verifyEmail
      ? {
          sendOnSignUp: true,
          // An expired link would otherwise lock the account for good.
          sendOnSignIn: true,
          autoSignInAfterVerification: true,
          expiresIn: 60 * 60 * 24,
          async sendVerificationEmail({
            user,
            url,
          }: {
            user: { email: string; name: string };
            url: string;
          }) {
            await mail("verification", user.email, "Confirm your email for Bussola", [
              `Hi ${user.name || "there"},`,
              "",
              `Confirm your email address to finish creating your Bussola account: ${url}`,
              "",
              "The link is valid for 24 hours. If you did not sign up, you can ignore this email.",
            ]);
          },
        }
      : undefined,

    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },

    databaseHooks: {
      user: {
        create: {
          async before(data) {
            if (isSelfHosted) {
              const existing = await db
                .select({ id: schema.user.id })
                .from(schema.user)
                .limit(1);
              if (existing.length > 0) {
                throw new APIError("FORBIDDEN", {
                  message:
                    "This Bussola instance already has an account. Self-hosted installs are single-user; run the hosted edition for teams.",
                });
              }
            }
            return { data };
          },

          /**
           * Every account gets an organization immediately, so there is no
           * window in which a signed-in user has no tenant to act in.
           */
          async after(created) {
            const organizationId = createId("org");
            await db.insert(schema.organization).values({
              id: organizationId,
              name: created.name?.trim() || "Personal",
              slug: slugFor(created.email),
            });
            await db.insert(schema.member).values({
              id: createId("mem"),
              organizationId,
              userId: created.id,
              role: "owner",
            });
          },
        },
      },

      session: {
        create: {
          /** Bind each new session to the user's organization. */
          async before(data) {
            const [membership] = await db
              .select({ organizationId: schema.member.organizationId })
              .from(schema.member)
              .where(eq(schema.member.userId, data.userId))
              .limit(1);

            return {
              data: {
                ...data,
                activeOrganizationId: membership?.organizationId ?? null,
              },
            };
          },
        },
      },
    },

    plugins: [
      organization({
        /**
         * How an invitation actually reaches somebody.
         *
         * Without this, Better Auth creates the row and returns — the invite
         * exists but nobody is ever told about it, which is indistinguishable
         * from the feature not working. Delivery failures are logged rather
         * than thrown: the invitation is valid either way, and the inviter can
         * always copy the link from the members list.
         */
        async sendInvitationEmail(data: {
          id: string;
          email: string;
          organization: { name: string };
          inviter: { user: { name: string; email: string } };
        }) {
          // A self-hosted install that does not know its address gets a link
          // someone can see is wrong and fix, rather than no invitation.
          const url = `${publicUrl() ?? "http://localhost:3000"}/invite/${data.id}`;
          const inviter = data.inviter.user.name || data.inviter.user.email;
          await mail("invitation", data.email, `${inviter} invited you to ${data.organization.name} on Bussola`, [
            `${inviter} has invited you to join ${data.organization.name} on Bussola.`,
            "",
            `Accept the invitation: ${url}`,
            "",
            "If you were not expecting this, you can ignore this email.",
          ]);
        },

        /**
         * Seats are what the Team plan sells, so an invitation that would take
         * an organization past its allowance is refused before it is sent —
         * far better than letting someone accept and then bounce off a limit.
         */
        async beforeCreateInvitation({
          organization: org,
        }: {
          organization: { id: string };
        }) {
          const { entitlementsFor } = await import(
            "@/lib/billing/entitlements"
          );
          const entitlements = await entitlementsFor(org.id);
          if (!Number.isFinite(entitlements.limits.seats)) return;

          const [members] = await db
            .select({ value: count() })
            .from(schema.member)
            .where(eq(schema.member.organizationId, org.id));
          const [pending] = await db
            .select({ value: count() })
            .from(schema.invitation)
            .where(
              and(
                eq(schema.invitation.organizationId, org.id),
                eq(schema.invitation.status, "pending"),
              ),
            );

          const used = (members?.value ?? 0) + (pending?.value ?? 0);
          if (used >= entitlements.limits.seats) {
            throw new APIError("PAYMENT_REQUIRED", {
              message: `Your ${entitlements.planName} plan includes ${entitlements.limits.seats} ${entitlements.limits.seats === 1 ? "seat" : "seats"}.`,
            });
          }
        },
        // Self-hosted has exactly one organization; cloud lets an owner run
        // several (agency with multiple clients, say).
        allowUserToCreateOrganization: isCloud,
        // Deleting the account does this, and cancels the plan on the way.
        disableOrganizationDeletion: true,
        // An invitation is addressed to an email; only someone who has proven
        // they hold it may accept.
        requireEmailVerificationOnInvitation: verifyEmail,
      }),
      // Must stay last: it lets Better Auth set cookies from server actions.
      nextCookies(),
    ],
  });
}

/** Inferred from the concrete configuration so plugin routes stay typed. */
type Auth = Awaited<ReturnType<typeof build>>;

export function getAuth(): Promise<Auth> {
  authPromise ??= build();
  return authPromise;
}
