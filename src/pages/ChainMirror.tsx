import { useEffect, useState } from "react";
import { verifyEvent, type Event } from "nostr-tools/pure";
import { Container, FactList, FactRow, Heading, PageIntro, SiteLayout, TextLink } from "@/components/site";

const CHAINS = [
  {
    id: "sidestr:dream",
    label: "DREAM",
    parent: "Bitcoin testnet5",
    signer: "d67d8a3bee60335c4d857a059c6920ebc6bae20b9ab42acb4502cae19ba5ef5f",
    repo: "sidestr-dream",
  },
  {
    id: "sidestr:dreamlab",
    label: "dreamlab",
    parent: "Bitcoin testnet4",
    signer: "7092810a05359b29acfa1f884d0e1a8e0290309e1133198b0f059447a4c76d62",
    repo: "sidestr-dreamlab",
  },
  {
    id: "sidestr:dreamlab-txbt4",
    label: "dreamlab txbt4",
    parent: "BLAKE2b testnet4",
    signer: "5e05b5bae0b9eff8dfd893444817558f67a6acfc8d47b0b65022d5c7c6665f2f",
    repo: "sidestr-dreamlab-txbt4",
  },
] as const;

type ChainId = (typeof CHAINS)[number]["id"];
type Tip = { height: number; time: number; eventId: string };

const RELAYS = ["wss://relay.damus.io", "wss://relay.primal.net"];

function tag(event: Event, name: string): string | undefined {
  return event.tags.find((entry) => entry[0] === name)?.[1];
}

function useSignedTips() {
  const [tips, setTips] = useState<Partial<Record<ChainId, Tip>>>({});

  useEffect(() => {
    const sockets: WebSocket[] = [];
    for (const relay of RELAYS) {
      const socket = new WebSocket(relay);
      sockets.push(socket);
      socket.onopen = () => socket.send(JSON.stringify([
        "REQ", "dreamlab-chain", { kinds: [33333], "#d": CHAINS.map((chain) => chain.id), limit: 10 },
      ]));
      socket.onmessage = ({ data }) => {
        try {
          const message = JSON.parse(String(data));
          if (message[0] !== "EVENT" || message[1] !== "dreamlab-chain") return;
          const event = message[2] as Event;
          const chain = CHAINS.find((item) => item.id === tag(event, "d"));
          const height = Number(tag(event, "tip"));
          if (!chain || event.kind !== 33333 || event.pubkey !== chain.signer ||
              !verifyEvent(event) || !Number.isSafeInteger(height) || height < 0) return;
          setTips((previous) => {
            const current = previous[chain.id];
            if (current && current.time >= event.created_at) return previous;
            return { ...previous, [chain.id]: { height, time: event.created_at, eventId: event.id } };
          });
        } catch { /* Ignore malformed relay messages. */ }
      };
    }
    return () => sockets.forEach((socket) => socket.close());
  }, []);

  return tips;
}

export default function ChainMirror() {
  const tips = useSignedTips();

  useEffect(() => { document.title = "Experimental chains | dreamlab AI"; }, []);

  return (
    <SiteLayout>
      <PageIntro
        eyebrow="Open chain data"
        title="Experimental chains"
        lede="These are zero value test chains. Our local producers sign tip announcements over Nostr and commit public block snapshots to Git. The files below are available directly without a build or deployment for every block."
      >
        <TextLink to="/ecosystem">Ecosystem</TextLink>
      </PageIntro>
      <Container className="pb-section">
        <div className="grid gap-x-12 gap-y-stack lg:grid-cols-2">
          {CHAINS.map((chain) => {
            const tip = tips[chain.id];
            const source = `https://raw.githubusercontent.com/DreamLab-AI/${chain.repo}/main`;
            return (
              <section key={chain.id} aria-labelledby={chain.repo}>
                <Heading id={chain.repo} size={3} className="mb-4">
                  {chain.label}
                </Heading>
                <FactList>
                  <FactRow label="Parent">{chain.parent}</FactRow>
                  <FactRow label="Chain">
                    <span className="break-all font-mono text-small">{chain.id}</span>
                  </FactRow>
                  <FactRow label="Latest signed Nostr tip">
                    {tip ? `Block ${tip.height.toLocaleString()}` : "Listening for a tip…"}
                    {tip && (
                      <span className="block text-small text-dlm-muted">
                        Announced {new Date(tip.time * 1000).toLocaleString()}
                      </span>
                    )}
                  </FactRow>
                </FactList>
                <div className="mt-3 flex flex-wrap gap-x-6">
                  <TextLink to={`${source}/chain.json`}>Chain document</TextLink>
                  <TextLink to={`${source}/blocks.json`}>Block index</TextLink>
                  <TextLink to={`${source}/blocks.dat`}>Block data</TextLink>
                  <TextLink to={`https://github.com/DreamLab-AI/${chain.repo}`}>Git history</TextLink>
                </div>
              </section>
            );
          })}
        </div>
        <p className="mt-stack text-small text-dlm-muted">
          Nostr tips identify the signer and height. These test chains carry no monetary value.
        </p>
      </Container>
    </SiteLayout>
  );
}
