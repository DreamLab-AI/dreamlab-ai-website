/**
 * The photographs the site may use, ready to spread into <Photo>, and the
 * equipment list. They show the house where teams stay, eat and work round the
 * table: never caption one as a lab, a session or equipment. Files in
 * public/images/venue that are missing here are not to be used (watermarks,
 * renders, a screen showing "bypass permissions").
 */
export interface VenuePhoto {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
}

export const VENUE = {
  /** The village from the air. 1024px original: never wider than 720 CSS px. */
  aerial: {
    src: "/images/venue/aerial.webp",
    srcSet: "/images/venue/aerial-640.webp 640w, /images/venue/aerial.webp 1024w",
    width: 1024,
    height: 576,
    alt: "The house among trees and white cottages, with the Lake District fells behind",
  },
  /** aerialHouse cropped to 16:9 on the house and fell: the hero. */
  aerialHouseWide: {
    src: "/images/venue/aerial-house-wide.webp",
    srcSet: "/images/venue/aerial-house-wide-960.webp 960w, /images/venue/aerial-house-wide.webp 1360w",
    width: 1360,
    height: 765,
    alt: "The white house from the air, slate roofs and terrace, with the wooded fell behind in low cloud",
  },
  aerialHouse: {
    src: "/images/venue/aerial-house.webp",
    srcSet: "/images/venue/aerial-house-960.webp 960w, /images/venue/aerial-house.webp 1600w",
    width: 1600,
    height: 1200,
    alt: "The white house from the air, slate roofs and terrace, with the wooded fell behind in low cloud",
  },
  front: {
    src: "/images/venue/fairfield-front.webp",
    srcSet: "/images/venue/fairfield-front-960.webp 960w, /images/venue/fairfield-front.webp 2000w",
    width: 2000,
    height: 1230,
    alt: "The front of the house: white render, slate roof and a dry-stone wall",
  },
  back: {
    src: "/images/venue/fairfield-back.webp",
    srcSet: "/images/venue/fairfield-back-960.webp 960w, /images/venue/fairfield-back.webp 2000w",
    width: 2000,
    height: 1184,
    alt: "The back of the house, with a terrace, an outdoor table and a wide window",
  },
  hillside: {
    src: "/images/venue/view3.webp",
    srcSet: "/images/venue/view3-960.webp 960w, /images/venue/view3.webp 1920w",
    width: 1920,
    height: 1434,
    alt: "The house from above on a misty day, folding doors open to the terrace and wooded fells behind",
  },
  openPlan: {
    src: "/images/venue/house-open-plan.webp",
    srcSet: "/images/venue/house-open-plan-960.webp 960w, /images/venue/house-open-plan.webp 1600w",
    width: 1600,
    height: 1068,
    alt: "The main room: sofas round a low table, the dining table and kitchen beyond, and a long window on to trees and fells",
  },
  lounge: {
    src: "/images/venue/house-lounge-fell-view.webp",
    srcSet: "/images/venue/house-lounge-fell-view-960.webp 960w, /images/venue/house-lounge-fell-view.webp 1600w",
    width: 1600,
    height: 1068,
    alt: "Sofas round a low table beside the long window, with a fell in view",
  },
  dining: {
    src: "/images/venue/house-dining.webp",
    srcSet: "/images/venue/house-dining-960.webp 960w, /images/venue/house-dining.webp 1600w",
    width: 1600,
    height: 997,
    alt: "The long oak dining table, with sofas and the wide window behind it",
  },
  commonRoom: {
    src: "/images/venue/house-common-room.webp",
    srcSet: "/images/venue/house-common-room-960.webp 960w, /images/venue/house-common-room.webp 1600w",
    width: 1600,
    height: 1068,
    alt: "The games room: table tennis, pool, sofas and a lit stove",
  },
  fireside: {
    src: "/images/venue/house-fireside.webp",
    srcSet: "/images/venue/house-fireside-960.webp 960w, /images/venue/house-fireside.webp 1600w",
    width: 1600,
    height: 1068,
    alt: "The lit stove in the games room, with table tennis and a pool table",
  },
  kitchen: {
    src: "/images/venue/house-kitchen.webp",
    srcSet: "/images/venue/house-kitchen-960.webp 960w, /images/venue/house-kitchen.webp 1600w",
    width: 1600,
    height: 1068,
    alt: "The kitchen: a long worktop, double oven and doors to the outside",
  },
  coffee: {
    src: "/images/venue/house-coffee.webp",
    srcSet: "/images/venue/house-coffee-960.webp 960w, /images/venue/house-coffee.webp 1600w",
    width: 1600,
    height: 909,
    alt: "A cafetiere, two cups and a plate of biscuits on the kitchen worktop",
  },
  loftBedroom: {
    src: "/images/venue/house-loft-bedroom.webp",
    srcSet: "/images/venue/house-loft-bedroom-960.webp 960w, /images/venue/house-loft-bedroom.webp 1600w",
    width: 1600,
    height: 1068,
    alt: "A loft bedroom with tall sloping windows on to trees and a balcony",
  },
  loftSitting: {
    src: "/images/venue/house-loft-sitting.webp",
    srcSet: "/images/venue/house-loft-sitting-960.webp 960w, /images/venue/house-loft-sitting.webp 1600w",
    width: 1600,
    height: 1064,
    alt: "A loft sitting area with a red leather sofa and balcony windows",
  },
  bedroom: {
    src: "/images/venue/house-bedroom.webp",
    srcSet: "/images/venue/house-bedroom-960.webp 960w, /images/venue/house-bedroom.webp 1600w",
    width: 1600,
    height: 1038,
    alt: "A bedroom under the eaves with a double bed, two armchairs and a door to a balcony",
  },
} as const satisfies Record<string, VenuePhoto>;

/** Existing site wording, not yet re-confirmed by the owner. State it once. */
export const EQUIPMENT = [
  "8x RTX GPU cluster",
  "LED volume stage",
  "24-speaker spatial sound",
  "10G network",
  "6.3kW solar",
] as const;
