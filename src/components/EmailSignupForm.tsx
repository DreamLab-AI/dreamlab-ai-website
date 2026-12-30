import { useState } from "react";
import { Button } from "@/components/site";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { isValidEmail, MAX_EMAIL_LEN, MAX_NAME_LEN } from "@/lib/utils";
import {
  generateEphemeralIdentity,
  buildContactRumor,
  wrapDm,
  publishGiftWrap,
  publishMonitorCopy,
} from "@/lib/nostr";

// --- Constants ---
const SUCCESS_MESSAGE = "Thanks for signing up! We'll be in touch soon.";
const ERROR_MESSAGE_INVALID_EMAIL = "Please enter a valid email address";
const ERROR_MESSAGE_CONSENT = "Please accept our privacy policy to sign up";
const ERROR_MESSAGE_SUBMISSION = "Failed to sign up. Please try again later.";
const ERROR_MESSAGE_UNAVAILABLE = "Service temporarily unavailable. Please try again later.";
const SUBMITTING_TEXT = "Submitting...";
const SUBMIT_TEXT = "Sign up";

const FIELD = "h-12 rounded-control border-white/40 bg-dlm-field px-4 text-base text-dlm-fg md:text-base";

// Signup submissions are delivered to the site operator as an anonymous,
// end-to-end-encrypted NIP-17 gift-wrapped DM (ADR-041). The relay stores
// only the encrypted event. Relay + admin recipient are read from the build env, mirroring the
// old module-level env pattern; if either is unset the form degrades gracefully.
const RELAY_URL = import.meta.env.VITE_RELAY_URL || "";
const ADMIN_PUBKEY = import.meta.env.VITE_ADMIN_PUBKEY || "";
const MONITOR_PUBKEY = import.meta.env.VITE_MONITOR_PUBKEY || "";
const SIGNUP_SUBJECT = "dreamlab website signup";

/**
 * The email updates form, with an optional name field and consent checkbox.
 * On submit it wraps the details as a client-side, end-to-end-encrypted DM to
 * the site operator and publishes it to the Nostr relay (ADR-041). Success is
 * reported only when the relay confirms the event with OK-true; an OK-false
 * (e.g. recipient not yet whitelisted) or timeout surfaces as a failure rather
 * than a false positive.
 */
export const EmailSignupForm = () => {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [hasConsent, setHasConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate email format
    if (!isValidEmail(email)) {
      toast.error(ERROR_MESSAGE_INVALID_EMAIL);
      return;
    }

    // Validate consent
    if (!hasConsent) {
      toast.error(ERROR_MESSAGE_CONSENT);
      return;
    }

    // Degrade gracefully if the ingress isn't configured for this build.
    if (!RELAY_URL || !ADMIN_PUBKEY) {
      toast.error(ERROR_MESSAGE_UNAVAILABLE);
      return;
    }

    setIsSubmitting(true);

    try {
      // One-shot ephemeral sender key: minted, used once, then discarded. The
      // sender is anonymous and unlinkable across submissions (ADR-041 D2).
      const identity = generateEphemeralIdentity();
      const rumor = buildContactRumor({
        name: name.trim() || undefined,
        email: email.trim().toLowerCase(),
        hasConsent,
        source: "website_signup_form",
        pageUrl: window.location.href,
      });
      const wrap = wrapDm(rumor.content, identity.sk, ADMIN_PUBKEY, SIGNUP_SUBJECT);
      const result = await publishGiftWrap(RELAY_URL, wrap, { authSk: identity.sk });

      // Do not log the raw relay message client-side — an OK-false reason can
      // leak internal relay / whitelist detail (matches the Contact form's
      // no-raw-error policy). Success is gated strictly on the relay OK-true so
      // a rejected publish never shows a false success (ADR-041 D4).
      if (!result.ok) {
        toast.error(ERROR_MESSAGE_SUBMISSION);
        return;
      }

      void publishMonitorCopy(RELAY_URL, rumor.content, identity.sk, MONITOR_PUBKEY, ADMIN_PUBKEY, SIGNUP_SUBJECT);
      setEmail("");
      setName("");
      setHasConsent(false);
      toast.success(SUCCESS_MESSAGE);
    } catch {
      toast.error(ERROR_MESSAGE_SUBMISSION);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Email updates" className="w-full max-w-xl space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name-signup" className="text-small font-medium text-dlm-fg">
            Name (optional)
          </Label>
          <Input
            id="name-signup"
            type="text"
            autoComplete="name"
            value={name}
            maxLength={MAX_NAME_LEN}
            onChange={(e) => setName(e.target.value)}
            className={FIELD}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email-signup" className="text-small font-medium text-dlm-fg">
            Email address
          </Label>
          <Input
            id="email-signup"
            type="email"
            autoComplete="email"
            value={email}
            maxLength={MAX_EMAIL_LEN}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD}
            required
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="flex items-start gap-3">
        <Checkbox
          id="consent"
          checked={hasConsent}
          onCheckedChange={(checked) => setHasConsent(checked === true)}
          disabled={isSubmitting}
          className="relative mt-0.5 h-5 w-5 border-white/40 after:absolute after:-inset-3"
        />
        <div className="text-small">
          <Label htmlFor="consent" className="cursor-pointer text-small font-normal text-dlm-body">
            I agree to receive emails from dreamlab about projects, opportunities, and news. You can unsubscribe at
            any time.
          </Label>{" "}
          <span className="text-dlm-muted">
            See the{" "}
            <a
              href="/privacy/"
              className="text-dlm-fg underline decoration-dlm-hairline2 underline-offset-4 hover:decoration-dlm-bright"
            >
              privacy policy
            </a>
            .
          </span>
        </div>
      </div>

      <Button type="submit" variant="secondary" disabled={isSubmitting}>
        {isSubmitting ? SUBMITTING_TEXT : SUBMIT_TEXT}
      </Button>
    </form>
  );
};
