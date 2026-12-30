import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// --- Mocks (must be set up before importing Contact) ---
// vi.mock factories are hoisted above all imports, so locals referenced inside
// them must be created via vi.hoisted to be hoisted alongside. We mock the
// dependency boundary (`@/lib/nostr`) — the enquiry form now submits over the
// NIP-17 end-to-end-encrypted gift-wrap ingress.
const {
  generateEphemeralIdentityMock,
  buildEnquiryRumorMock,
  wrapDmMock,
  publishGiftWrapMock,
} = vi.hoisted(() => ({
  generateEphemeralIdentityMock: vi.fn(),
  buildEnquiryRumorMock: vi.fn(),
  wrapDmMock: vi.fn(),
  publishGiftWrapMock: vi.fn(),
}));

vi.mock("@/lib/nostr", () => ({
  generateEphemeralIdentity: generateEphemeralIdentityMock,
  buildEnquiryRumor: buildEnquiryRumorMock,
  wrapDm: wrapDmMock,
  publishGiftWrap: publishGiftWrapMock,
  publishMonitorCopy: vi.fn().mockResolvedValue(undefined),
}));

// useOGMeta is a side-effect hook; stub it so we don't touch document head.
vi.mock("@/hooks/useOGMeta", () => ({
  useOGMeta: () => undefined,
  default: () => undefined,
}));

// og-meta config object — keep the import resolvable.
vi.mock("@/lib/og-meta", () => ({
  PAGE_OG_CONFIGS: { contact: {} },
  updateOGMetaTags: () => undefined,
}));

// Radix Checkbox reads element size via ResizeObserver, which jsdom lacks.
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver =
  globalThis.ResizeObserver ?? (ResizeObserverStub as unknown as typeof ResizeObserver);

const RELAY = "wss://relay.test.solitary-paper-764d.workers.dev";
const ADMIN = "6407eed80e2a8646e41a5ddba0ae6619425fc54af40e2b30482b9623c682425a";
const ENQUIRY_CONTENT = "New enquiry from alice@example.com · training\n\n{...}";
const WRAP = { id: "wrap-id", kind: 1059 };

// Contact reads VITE_RELAY_URL / VITE_ADMIN_PUBKEY into module-level consts at
// import time, so we stub env, reset the module registry, then dynamically
// import the component AND @testing-library/react + react-router from the
// SAME fresh registry (a different React instance than the component would break
// hooks). Auto-cleanup does not survive resetModules, so we unmount per test.
let activeCleanup: (() => void) | null = null;

async function mountContact(opts: { relay?: string; admin?: string } = {}) {
  vi.stubEnv("VITE_RELAY_URL", opts.relay ?? RELAY);
  vi.stubEnv("VITE_ADMIN_PUBKEY", opts.admin ?? ADMIN);
  vi.resetModules();

  const React = await import("react");
  const rtl = await import("@testing-library/react");
  const { BrowserRouter } = await import("react-router");
  const Contact = (await import("../Contact")).default;

  rtl.render(
    React.createElement(BrowserRouter, null, React.createElement(Contact))
  );
  activeCleanup = rtl.cleanup;
  return { screen: rtl.screen, fireEvent: rtl.fireEvent, waitFor: rtl.waitFor };
}

type Screen = Awaited<ReturnType<typeof mountContact>>["screen"];
type FireEvent = Awaited<ReturnType<typeof mountContact>>["fireEvent"];

const fillValidForm = (screen: Screen, fireEvent: FireEvent) => {
  fireEvent.change(screen.getByLabelText(/^name$/i), { target: { value: "Alice Tester" } });
  fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: "alice@example.com" } });
  fireEvent.change(screen.getByLabelText(/what is this about/i), { target: { value: "residential" } });
  fireEvent.change(screen.getByLabelText(/^message$/i), {
    target: { value: "We would like to enquire about a residential AI agent training cohort." },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: /use these details to reply/i }));
};

describe("Contact page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    generateEphemeralIdentityMock.mockReturnValue({ sk: new Uint8Array([1, 2, 3]), pk: "ephemeral-pk" });
    buildEnquiryRumorMock.mockReturnValue({ kind: 14, created_at: 0, content: ENQUIRY_CONTENT, tags: [] });
    wrapDmMock.mockReturnValue(WRAP);
    publishGiftWrapMock.mockResolvedValue({ ok: true, message: "accepted" });
  });

  afterEach(() => {
    activeCleanup?.();
    activeCleanup = null;
    vi.unstubAllEnvs();
  });

  it("shows Zod validation errors when submitting an empty form", async () => {
    const { screen, fireEvent } = await mountContact();

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(await screen.findByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/please choose what this is about/i)).toBeInTheDocument();
    expect(await screen.findByText(/message must be at least 10 characters/i)).toBeInTheDocument();
    expect(await screen.findByText(/please tick the box/i)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/5 fields above need your attention/i);
    expect(screen.getByLabelText(/^name$/i)).toHaveAttribute("aria-invalid", "true");

    expect(publishGiftWrapMock).not.toHaveBeenCalled();
  });

  it("pre-selects the enquiry type a link asks for", async () => {
    window.history.pushState({}, "", "/contact?type=lab-visit");
    const { screen } = await mountContact();
    expect((screen.getByLabelText(/what is this about/i) as HTMLSelectElement).value).toBe("lab-visit");
    window.history.pushState({}, "", "/contact");
  });

  it("ignores an unknown ?type= value", async () => {
    window.history.pushState({}, "", "/contact?type=bogus");
    const { screen } = await mountContact();
    expect((screen.getByLabelText(/what is this about/i) as HTMLSelectElement).value).toBe("");
    window.history.pushState({}, "", "/contact");
  });

  it("offers a direct Nostr DM to the same key the form encrypts to", async () => {
    const { screen } = await mountContact();
    const { npubEncode } = await import("nostr-tools/nip19");
    const npub = npubEncode(ADMIN);
    expect(screen.getByText(npub)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open in your nostr app/i })).toHaveAttribute("href", `nostr:${npub}`);
  });

  it("shows an email-specific error for malformed addresses", async () => {
    const { screen, fireEvent } = await mountContact();

    fireEvent.change(screen.getByLabelText(/^name$/i), { target: { value: "Alice Tester" } });
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: "not-an-email" } });
    fireEvent.change(screen.getByLabelText(/what is this about/i), { target: { value: "sme-sprint" } });
    fireEvent.change(screen.getByLabelText(/^message$/i), {
      target: { value: "This is a sufficiently long enquiry message." },
    });

    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(publishGiftWrapMock).not.toHaveBeenCalled();
  });

  it("publishes a NIP-17 gift wrap to the operator on valid submission", async () => {
    const { screen, fireEvent, waitFor } = await mountContact();

    fillValidForm(screen, fireEvent);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    await waitFor(() => expect(publishGiftWrapMock).toHaveBeenCalledTimes(1));

    // The form fields are threaded into the enquiry rumor.
    expect(buildEnquiryRumorMock).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Alice Tester",
        email: "alice@example.com",
        engagementType: "residential",
        message: expect.stringMatching(/residential AI agent training/i),
      })
    );
    // The rumor is wrapped to the configured admin pubkey with the enquiry subject.
    expect(wrapDmMock).toHaveBeenCalledWith(
      ENQUIRY_CONTENT,
      expect.any(Uint8Array),
      ADMIN,
      "dreamlab website enquiry"
    );
    // The wrap is published to the configured relay.
    expect(publishGiftWrapMock).toHaveBeenCalledWith(RELAY, WRAP, {
      authSk: new Uint8Array([1, 2, 3]),
    });
    // A lasting confirmation takes focus and shows what was sent.
    const panel = await screen.findByRole("group", { name: /your message has been sent/i });
    expect(panel).toHaveFocus();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("Residential programme")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /send message/i })).not.toBeInTheDocument();

    // The visitor can start again from an empty form.
    fireEvent.click(screen.getByRole("button", { name: /send another message/i }));
    expect(screen.getByLabelText(/^name$/i)).toHaveValue("");
  });

  it("reports a failure (no false success) when the relay rejects the wrap", async () => {
    publishGiftWrapMock.mockResolvedValue({ ok: false, message: "not whitelisted" });
    const { screen, fireEvent, waitFor } = await mountContact();

    fillValidForm(screen, fireEvent);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    const alert = await screen.findByText(/your message was not sent/i);
    expect(alert.closest('[role="alert"]')?.querySelector("a")).toHaveAttribute("href", "mailto:info@dreamlab-ai.com");
    expect(alert.closest('[role="alert"]')).toHaveFocus();
    expect(screen.queryByText(/your message has been sent/i)).not.toBeInTheDocument();
    // What they wrote is kept, and trying again works.
    expect(screen.getByLabelText(/^name$/i)).toHaveValue("Alice Tester");
    publishGiftWrapMock.mockResolvedValue({ ok: true, message: "accepted" });
    await waitFor(() => expect(screen.getByRole("button", { name: /send message/i })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByText(/your message has been sent/i)).toBeInTheDocument();
  });

  it("disables the submit button while the publish is in flight", async () => {
    let resolvePublish: (v: { ok: boolean; message: string }) => void = () => undefined;
    publishGiftWrapMock.mockImplementation(
      () => new Promise((res) => { resolvePublish = res; })
    );

    const { screen, fireEvent, waitFor } = await mountContact();

    fillValidForm(screen, fireEvent);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));

    // While in flight: button text becomes "Sending..." and is disabled.
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /sending/i })).toBeDisabled();
    });

    resolvePublish({ ok: true, message: "accepted" });
    expect(await screen.findByText(/your message has been sent/i)).toBeInTheDocument();
  });

  it("shows a lasting error with the email address when the form is not configured", async () => {
    const { screen, fireEvent } = await mountContact({ relay: "" });
    fillValidForm(screen, fireEvent);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(await screen.findByText(/the form is not available/i)).toBeInTheDocument();
    expect(publishGiftWrapMock).not.toHaveBeenCalled();
  });

  it("shows the programme a link names and sends it with the message", async () => {
    window.history.pushState({}, "", "/contact?type=agent-security&programme=securing-ai-agents");
    const { screen, fireEvent, waitFor } = await mountContact();
    expect((screen.getByLabelText(/what is this about/i) as HTMLSelectElement).value).toBe("agent-security");
    expect(screen.getByText("Securing AI Agents")).toBeInTheDocument();
    fillValidForm(screen, fireEvent);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    await waitFor(() =>
      expect(buildEnquiryRumorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringMatching(/^Programme: Securing AI Agents\n\nWe would like/),
          hasConsent: true,
        }),
      ),
    );
    // The confirmation names it too.
    await screen.findByText(/your message has been sent/i);
    expect(screen.getByText("Securing AI Agents")).toBeInTheDocument();
    window.history.pushState({}, "", "/contact");
  });

  it("lets the visitor drop the programme, and ignores one it does not know", async () => {
    window.history.pushState({}, "", "/contact?programme=securing-ai-agents");
    const { screen, fireEvent, waitFor } = await mountContact();
    fireEvent.click(screen.getByRole("button", { name: "Remove Securing AI Agents" }));
    expect(screen.queryByText("Securing AI Agents")).not.toBeInTheDocument();
    fillValidForm(screen, fireEvent);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    await waitFor(() =>
      expect(buildEnquiryRumorMock).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringMatching(/^We would like/) }),
      ),
    );
    activeCleanup?.();
    window.history.pushState({}, "", "/contact?programme=bogus");
    const again = await mountContact();
    expect(again.screen.queryByText(/programme you are asking about/i)).not.toBeInTheDocument();
    window.history.pushState({}, "", "/contact");
  });

  it("carries the email updates form", async () => {
    const { screen } = await mountContact();
    expect(screen.getByRole("heading", { name: /occasional updates/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign up/i })).toBeInTheDocument();
  });

  it("renders the contact form with all required fields visible", async () => {
    const { screen } = await mountContact();
    expect(screen.getByRole("heading", { level: 1, name: /tell us what you're working on/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/^name$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^email$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/what is this about/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^message$/i)).toBeInTheDocument();
  });
});
