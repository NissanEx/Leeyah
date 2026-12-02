"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ChevronLeft } from "lucide-react";

/* ============================================================
   TYPES
   ============================================================ */
type Audience = "personal" | "developer";
type HelpItem = { id: string; title: string };
type HelpSection = { id: string; title: string; items: HelpItem[] };
type HelpCategory = { id: string; label: string; sections: HelpSection[] };

/* ============================================================
   DATA
   ============================================================ */
const CATEGORIES: Record<Audience, HelpCategory[]> = {
  personal: [
    {
      id: "getting-started",
      label: "Getting started",
      sections: [
        {
          id: "gs-basics",
          title: "Basics",
          items: [
            { id: "g1", title: "How do I create a Leeyah account?" },
            { id: "g2", title: "What is Leeyah and what can I do with it?" },
            { id: "g3", title: "How do I customize my profile?" },
            { id: "g4", title: "How do I connect with other users?" },
          ],
        },
        {
          id: "gs-nav",
          title: "Navigating Leeyah",
          items: [
            { id: "g5", title: "What is the Dashboard and how do I use it?" },
            { id: "g6", title: "How do I use the sidebar navigation?" },
            { id: "g7", title: "How do I search across Leeyah?" },
          ],
        },
      ],
    },
    {
      id: "ai",
      label: "Leeyah AI",
      sections: [
        {
          id: "ai-usage",
          title: "Using Leeyah AI",
          items: [
            { id: "ai1", title: "What can Leeyah AI help me with?" },
            { id: "ai2", title: "How do I start a conversation with Leeyah AI?" },
            { id: "ai3", title: "Can I attach files to my AI prompts?" },
            { id: "ai4", title: "How do I save AI responses to notes?" },
          ],
        },
        {
          id: "ai-limits",
          title: "Limits & privacy",
          items: [
            { id: "ai5", title: "Is my AI conversation private?" },
            { id: "ai6", title: "What are the usage limits for AI?" },
            { id: "ai7", title: "How do I delete my AI conversation history?" },
          ],
        },
      ],
    },
    {
      id: "communities",
      label: "Communities",
      sections: [
        {
          id: "comm-join",
          title: "Joining & creating",
          items: [
            { id: "c1", title: "How do I create a community?" },
            { id: "c2", title: "How do I join a community?" },
            {
              id: "c3",
              title:
                "What's the difference between public and private communities?",
            },
            { id: "c4", title: "How do I leave a community?" },
          ],
        },
        {
          id: "comm-manage",
          title: "Managing your community",
          items: [
            { id: "c5", title: "How do I invite members to my community?" },
            {
              id: "c6",
              title: "How do I change member roles (admin / moderator)?",
            },
            { id: "c7", title: "How do I create a post in a community?" },
            { id: "c8", title: "How do I schedule an event for my community?" },
            { id: "c9", title: "How do I delete a community?" },
          ],
        },
      ],
    },
    {
      id: "notebook",
      label: "Notebook & Projects",
      sections: [
        {
          id: "nb-manage",
          title: "Managing notes",
          items: [
            { id: "n1", title: "How do I create a new note?" },
            { id: "n2", title: "How do I organize notes into folders?" },
            { id: "n3", title: "How do I import files into my notebook?" },
            { id: "n4", title: "How do I share a note with a collaborator?" },
            { id: "n5", title: "How do I restore a deleted note?" },
          ],
        },
        {
          id: "nb-editor",
          title: "Notepad & Editor",
          items: [
            { id: "n6", title: "How do I use the code Notepad?" },
            { id: "n7", title: "What file formats are supported in Notepad?" },
            { id: "n8", title: "How do I create Word / PPT documents?" },
          ],
        },
      ],
    },
    {
      id: "inbox",
      label: "Inbox & Letters",
      sections: [
        {
          id: "inbox-send",
          title: "Sending & receiving",
          items: [
            { id: "i1", title: "How do I send a letter to someone?" },
            { id: "i2", title: "How do I attach files to a letter?" },
            { id: "i3", title: "What's the difference between Inbox and Sent?" },
            { id: "i4", title: "How do I star or archive a letter?" },
          ],
        },
        {
          id: "inbox-attach",
          title: "Attachments",
          items: [
            { id: "i5", title: "What file types can I attach?" },
            { id: "i6", title: "How do I attach a note from my Notebook?" },
            { id: "i7", title: "How do I download all attachments at once?" },
          ],
        },
      ],
    },
    {
      id: "connectivity",
      label: "Connectivity",
      sections: [
        {
          id: "conn-network",
          title: "Your network",
          items: [
            { id: "cn1", title: "How do I add a new connection?" },
            { id: "cn2", title: "What is the connection graph view?" },
            { id: "cn3", title: "How do I remove a connection?" },
            { id: "cn4", title: "How do I accept or reject requests?" },
          ],
        },
        {
          id: "conn-chat",
          title: "Chat & messaging",
          items: [
            { id: "cn5", title: "How do I send a direct message?" },
            { id: "cn6", title: "Can I share notes in chat?" },
            { id: "cn7", title: "How do I share images in chat?" },
          ],
        },
      ],
    },
    {
      id: "calendar",
      label: "Calendar & Schedule",
      sections: [
        {
          id: "cal-manage",
          title: "Managing events",
          items: [
            { id: "cal1", title: "How do I create a calendar event?" },
            { id: "cal2", title: "How do I edit or delete an event?" },
            { id: "cal3", title: "Can I change the view to day/week/month?" },
          ],
        },
        {
          id: "cal-sync",
          title: "Integration",
          items: [
            {
              id: "cal4",
              title: "How do community schedules sync with my calendar?",
            },
            { id: "cal5", title: "How do I see events from my communities?" },
          ],
        },
      ],
    },
    {
      id: "terminal",
      label: "Terminal",
      sections: [
        {
          id: "term-use",
          title: "Using the Terminal",
          items: [
            { id: "t1", title: "What is the Leeyah Terminal?" },
            {
              id: "t2",
              title: "Why can I only use Terminal in the Desktop App?",
            },
            { id: "t3", title: "How do I navigate folders in Terminal?" },
            { id: "t4", title: "How do I run commands like ls, git, npm?" },
          ],
        },
        {
          id: "term-trouble",
          title: "Troubleshooting",
          items: [
            { id: "t5", title: "Why is my Terminal command failing?" },
            { id: "t6", title: "Why is my Terminal showing wrong directory?" },
          ],
        },
      ],
    },
    {
      id: "reports",
      label: "Reports",
      sections: [
        {
          id: "rep-view",
          title: "Viewing reports",
          items: [
            { id: "r1", title: "What metrics are available in Reports?" },
            { id: "r2", title: "How do I export a report?" },
            { id: "r3", title: "How do I filter reports by date range?" },
          ],
        },
      ],
    },
    {
      id: "settings",
      label: "Settings & Account",
      sections: [
        {
          id: "set-account",
          title: "Account",
          items: [
            { id: "s1", title: "How do I change my password?" },
            { id: "s2", title: "How do I update my email or avatar?" },
            { id: "s3", title: "How do I delete my account?" },
          ],
        },
        {
          id: "set-notif",
          title: "Notifications",
          items: [
            { id: "s4", title: "How do I manage notification preferences?" },
            { id: "s5", title: "Can I mute notifications from a community?" },
          ],
        },
        {
          id: "set-billing",
          title: "Plans & billing",
          items: [
            { id: "s6", title: "What's included in the Pro plan?" },
            { id: "s7", title: "How do I upgrade or cancel my subscription?" },
            { id: "s8", title: "How do I view my billing history?" },
          ],
        },
      ],
    },
  ],
  developer: [
    {
      id: "desktop",
      label: "Desktop App",
      sections: [
        {
          id: "d-install",
          title: "Installation",
          items: [
            { id: "d1", title: "How do I install the Leeyah Desktop App?" },
            { id: "d2", title: "Which platforms are supported?" },
            { id: "d3", title: "How do I update the Desktop App?" },
          ],
        },
        {
          id: "d-features",
          title: "Desktop-only features",
          items: [
            { id: "d4", title: "What features are only in the Desktop App?" },
            { id: "d5", title: "How does the native Terminal work?" },
            { id: "d6", title: "How does the Notebook filesystem work?" },
          ],
        },
      ],
    },
    {
      id: "api",
      label: "API & Integrations",
      sections: [
        {
          id: "api-access",
          title: "Access",
          items: [
            { id: "a1", title: "How do I get an API key?" },
            { id: "a2", title: "What is the rate limit?" },
            { id: "a3", title: "Where can I find the API docs?" },
          ],
        },
        {
          id: "api-use",
          title: "Usage",
          items: [
            { id: "a4", title: "How do I authenticate requests?" },
            { id: "a5", title: "What endpoints are available?" },
          ],
        },
      ],
    },
    {
      id: "extensions",
      label: "Extensions",
      sections: [
        {
          id: "ext-build",
          title: "Building extensions",
          items: [
            { id: "e1", title: "How do I build an extension?" },
            { id: "e2", title: "What SDK is available?" },
            { id: "e3", title: "How do I publish my extension?" },
          ],
        },
      ],
    },
  ],
};

/* ============================================================
   PAGE
   ============================================================ */
export default function SupportPage() {
  const router = useRouter();
  const [audience, setAudience] = useState<Audience>("personal");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>(
    CATEGORIES.personal[0].id
  );

  const categories = CATEGORIES[audience];

  const handleAudienceChange = (a: Audience) => {
    setAudience(a);
    setActiveCategory(CATEGORIES[a][0]?.id ?? "");
  };

  const currentCategory = useMemo(
    () => categories.find((c) => c.id === activeCategory) ?? categories[0],
    [categories, activeCategory]
  );

  const filteredSections = useMemo(() => {
    if (!search.trim()) return currentCategory?.sections ?? [];
    const q = search.toLowerCase();
    return (currentCategory?.sections ?? [])
      .map((s) => ({
        ...s,
        items: s.items.filter((i) => i.title.toLowerCase().includes(q)),
      }))
      .filter((s) => s.items.length > 0);
  }, [currentCategory, search]);

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#0a0a0a] text-white">
      {/* TOP */}
      <div className="shrink-0 border-b border-white/5 bg-[#0a0a0a]">
        <div className="mx-auto max-w-6xl px-8 pt-14 pb-6">
          <h1 className="text-[38px] font-bold leading-tight tracking-tight text-white">
            How can we help?
          </h1>

          <div className="mt-6 flex h-12 w-full max-w-md items-center gap-3 border border-white/10 bg-white/[0.02] px-4 transition-colors focus-within:border-white/25">
            <Search size={16} className="shrink-0 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search help articles"
              className="flex-1 bg-transparent text-[14px] text-white placeholder-gray-500 outline-none"
            />
          </div>
        </div>

        <div className="mx-auto flex max-w-6xl gap-6 px-8">
          {(
            [
              { id: "personal", label: "PERSONAL" },
              { id: "developer", label: "DEVELOPER" },
            ] as const
          ).map((t) => {
            const active = audience === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleAudienceChange(t.id)}
                className={`relative pb-3 text-[11px] font-bold uppercase tracking-[0.15em] transition-colors ${
                  active ? "text-white" : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* BODY */}
      <div className="min-h-0 flex-1 overflow-y-auto bg-[#0a0a0a] [scrollbar-width:thin]">
        <div className="mx-auto max-w-6xl px-8 py-10">
          <button
            onClick={() => router.push("/dashboard")}
            className="mb-8 inline-flex items-center gap-1.5 text-[13px] text-gray-500 transition-colors hover:text-white"
          >
            <ChevronLeft size={14} />
            For {audience === "personal" ? "Personal" : "Developer"} Users
          </button>

          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[200px_1fr]">
            {/* Sidebar */}
            <aside className="space-y-2">
              {categories.map((c) => {
                const active = activeCategory === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveCategory(c.id)}
                    className={`block w-full text-left text-[13px] transition-colors ${
                      active
                        ? "font-semibold text-white"
                        : "text-gray-500 hover:text-gray-200"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </aside>

            {/* Content */}
            <div>
              <h2 className="mb-8 text-[30px] font-bold leading-tight tracking-tight text-white">
                {currentCategory?.label ?? "Support"}
              </h2>

              {filteredSections.length === 0 && (
                <p className="text-[14px] text-gray-500">
                  Tidak ada hasil untuk "{search}".
                </p>
              )}

              <div className="grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
                {filteredSections.map((section) => (
                  <div key={section.id}>
                    <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                      {section.title}
                    </h3>
                    <ul className="space-y-3">
                      {section.items.map((item) => (
                        <li key={item.id}>
                          <button
                            onClick={() =>
                              router.push(
                                `/support/${currentCategory?.id}/${item.id}`
                              )
                            }
                            className="text-left text-[13px] leading-snug text-gray-400 transition-colors hover:text-white hover:underline"
                          >
                            {item.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}