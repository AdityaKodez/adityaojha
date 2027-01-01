"use client";

import {
  ContactChannels,
  type ContactChannelsProps,
} from "@/components/ui/contact-channels";
import { FaGithub, FaDiscord, FaMailchimp } from "react-icons/fa";
import { MessageCircle } from "lucide-react";
const sampleChannels = [
  {
    id: "github",
    platform: "GitHub",
    handle: "@octocat",
    href: "https://github.com",
    action: "external" as const,
    tooltip: "open github",
    icon: <FaGithub className="size-4" />,
  },
  {
    id: "email",
    platform: "Email",
    handle: "hi@example.com",
    action: "copy" as const,
    copyValue: "hi@example.com",
    tooltip: "copy email",
    icon: <FaMailchimp className="size-4" />,
  },
  {
    id: "discord",
    platform: "Discord",
    handle: "@example",
    href: "https://discord.com",
    action: "external" as const,
    tooltip: "join the server",
    icon: <FaDiscord className="size-4" />,
  },
  {
    id: "office",
    platform: "Office hours",
    handle: "book a slot",
    href: "https://example.com/book",
    action: "external" as const,
    tooltip: "open booking link",
    icon: <MessageCircle className="size-4" />,
  },
];

/**
 * The grid column count is a prop now, driven by the detail page's props
 * panel. The sample channels stay baked in, and the default matches the two
 * column grid this demo always rendered.
 */
export function ContactChannelsDemo({
  copySoundSrc,
  columns = 2,
  shortcuts = true,
}: Partial<ContactChannelsProps> & { shortcuts?: boolean } = {}) {
  const items = shortcuts
    ? sampleChannels.map((item) =>
        item.id === "email" ? { ...item, shortcutKey: "e" } : item,
      )
    : sampleChannels;
  return (
    <div className="w-full max-w-xl">
      <ContactChannels
        items={items}
        columns={columns}
        copySoundSrc={copySoundSrc}
      />
    </div>
  );
}
