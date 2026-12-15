/** Offices with the addresses from the original site (reference/eximroutes.WordPress export). Shared by the globe + footer. */
export type Office = { name: string; country: string; lat: number; lon: number; hub?: boolean; /** tag side on the globe (London sits right next to Berlin) */ tag?: "left"; addr: string[]; email: string; phone?: string };

export const OFFICES: Office[] = [
  { name: "Gurugram", country: "India", lat: 28.41, lon: 77.06, hub: true, email: "accounts@eximroutes.in", phone: "+91 99110 90003",
    addr: ["Unit 421, 4th Floor, Suncity Success Tower", "Golf Course Extension Road, Sector 65", "Gurugram, Haryana 122005"] },
  { name: "Singapore", country: "Singapore", lat: 1.44, lon: 103.79, email: "sales@eximroutes.sg", phone: "+65 8263 8442",
    addr: ["11 Woodlands Close, #04-36", "Woodlands 11", "Singapore 737853"] },
  { name: "Claymont", country: "USA", lat: 39.8, lon: -75.46, email: "ersales@eximroutes.us",
    addr: ["2803 Philadelphia Pike, Suite B1468", "Claymont, DE 19703"] },
  { name: "London", country: "United Kingdom", lat: 51.55, lon: -0.11, tag: "left", email: "exports@eximroutes.uk", phone: "+44 7583 031000",
    addr: ["40 Ada Lewis House, 1 Dalmeny Avenue", "London N7 0LD"] },
  { name: "Berlin", country: "Germany", lat: 52.54, lon: 13.42, email: "sales@goodearthscm.com",
    addr: ["Good Earth SCM GmbH", "Prenzlauer Allee 192, Berlin"] },
  { name: "Durban", country: "South Africa", lat: -29.79, lon: 31.03, email: "sales@eximroutes.in",
    addr: ["22 Ennisdale Drive, Durban North", "KwaZulu-Natal 4051"] },
];

export const mapsUrl = (o: Office) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([...o.addr, o.country].join(", "))}`;
