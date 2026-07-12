export const APP_NAME = "ParcelWork BD";
export const APP_TAGLINE = "বাড়িতে বসেই আয় করুন - Trust Built on Real Results";
export const APP_DESCRIPTION =
  "Bangladesh's most trusted parcel-based home work platform. Real work, real salary, real community.";

export const DISTRICTS = [
  "Dhaka", "Chittagong", "Khulna", "Rajshahi", "Sylhet", "Barisal",
  "Rangpur", "Mymensingh", "Comilla", "Narayanganj", "Gazipur", "Bogra",
  "Dinajpur", "Tangail", "Jashore", "Cox's Bazar", "Natore", "Pabna",
  "Kushtia", "Faridpur", "Kishoreganj", "Netrokona", "Jamalpur", "Sherpur",
];

export const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "how-it-works", label: "How It Works" },
  { id: "community", label: "Community" },
  { id: "videos", label: "Videos" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
] as const;

export type ViewId =
  | "home"
  | "how-it-works"
  | "community"
  | "videos"
  | "about"
  | "contact"
  | "login"
  | "signup"
  | "profile"
  | "admin";

export const CONTACT_INFO = {
  email: "support@parcelworkbd.com",
  phone: "+880 1700-000000",
  whatsapp: "https://wa.me/8801700000000",
  messenger: "https://m.me/parcelworkbd",
  facebook: "https://facebook.com/parcelworkbd",
  address: "Level 5, BDBL Bhaban, 12 Kawran Bazar, Dhaka-1215, Bangladesh",
};

export const BOT_REPLY_STYLES = {
  allowed: ["supportive", "celebratory", "curious", "experienced"],
  forbidden: ["promotional", "spammy", "aggressive", "off-topic"],
};

export const DEFAULT_BAD_WORDS = [
  { word: "scam", language: "EN" },
  { word: "fraud", language: "EN" },
  { word: "fake", language: "EN" },
  { word: "cheat", language: "EN" },
  { word: "চুরি", language: "BN" },
  { word: "প্রতারণা", language: "BN" },
  { word: "জালিয়াতি", language: "BN" },
];
