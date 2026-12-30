/**
 * The words of the tour. No three.js here: the page shows these captions
 * before the model loads and when it cannot be shown at all.
 */
import { EQUIPMENT } from "@/data/venue";

export type StopId = "house" | "grounds" | "above" | "lab";
export type LabItemId = "led" | "audio" | "gpu" | "table";

export interface LabItem {
  id: LabItemId;
  label: string;
  fact: string;
}

export interface Stop {
  id: StopId;
  title: string;
  text: string;
  facts: string[];
  items?: LabItem[];
  /** What to say instead when the landscape beyond the site is not shown. */
  withoutLandscape?: Pick<Stop, "title" | "text" | "facts">;
}

export const STOPS: Stop[] = [
  {
    id: "house",
    title: "The house",
    text: "Fairfield House is where teams stay, eat and work around the table. The view opens on the garden side; the front door faces the road.",
    facts: ["Eskdale Green, Lake District", "White render, slate roofs"],
  },
  {
    id: "grounds",
    title: "The grounds and the valley",
    text: "Paved terraces and a gravel yard step down to the garden. Beyond them the ground falls away into the valley on one side and climbs a wooded hillside on the other. Its shape comes from airborne laser survey.",
    facts: ["Ground shown: out to about 220 m", "Trees beyond the garden: simplified"],
    withoutLandscape: {
      title: "The grounds",
      text: "Paved terraces and a gravel yard step down to the garden. The ground around the house follows the real slope, taken from airborne laser survey.",
      facts: ["Ground shown: about 72 m × 72 m", "Terraces, yard, walls and lane"],
    },
  },
  {
    id: "above",
    title: "From above",
    text: "The three-storey main house and the lower wing meet at a first-floor terrace. The lab is on the ground floor of the wing, at the garden end.",
    facts: ["Main house: 3 storeys", "Wing: lab on the ground floor"],
  },
  {
    id: "lab",
    title: "The lab",
    text: "The wing is cut away to show the room where teams build and test. Schematic layout: equipment positions are indicative.",
    facts: ["Room: about 8.0 m × 6.8 m", "Network: 10G"],
    items: [
      { id: "led", label: "LED wall", fact: "6 m × 2.5 m LED wall." },
      {
        id: "audio",
        label: "Spatial sound",
        fact: "24 speakers on aluminium box truss: 9 overhead, 13 at ear level and 2 subwoofers.",
      },
      { id: "gpu", label: "GPU cluster", fact: `${EQUIPMENT[0]}.` },
      { id: "table", label: "Work table", fact: "One table for a team of four." },
    ],
  },
];
