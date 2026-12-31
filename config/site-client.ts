import type {
  PersonalInfo,
  PortfolioConfig,
} from "@/config/types";

export const siteUrl = "https://akoder.xyz";

export const personalClientConfig: PersonalInfo = {
  fullName: "Aditya Ojha",
  firstName: "Aditya",
  avatar: {
    src: "/images/profile-mascot-sticker.webp",
    alt: "Paper-cut sticker of Aditya's spiky-haired avatar",
    fallback: "AK",
  },
  location: {
    label: "New Delhi, India",
    timeZone: "Asia/Kolkata",
  },
  githubUsername: "AdityaKodez",
};

export const bannerClientConfig: PortfolioConfig["banner"] = {
  openSourceUrl: "https://github.com/AdityaKodez/adityaojha",
  openSourceTooltip: "This project is open source!",
  themeToggleLabel: "Toggle theme",
  themeShortcut: "D",
  themeTooltip: "Toggle theme",
  switchAudioSrc: "/switch.mp3",
};
