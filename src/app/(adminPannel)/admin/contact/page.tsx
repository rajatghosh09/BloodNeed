"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Mail,
  Phone,
  Calendar,
  Inbox,
  AlertCircle,
  Heart,
  Handshake,
  MessageSquare,
  Trash2,
  Loader2,
} from "lucide-react";
import { useContacts, useDeleteContact } from "@/hooks/admin.contacts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ContactMsg {
  id: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  created_at: string;
}

const TOPIC_CONFIG: Record<
  string,
  {
    label: string;
    color: string;
    icon: React.ComponentType<{ className?: string }>;
    bg: string;
  }
> = {
  request: {
    label: "Urgent Request",
    color: "text-red-700",
    bg: "bg-red-50 ring-red-200/80",
    icon: AlertCircle,
  },
  donation: {
    label: "Donation",
    color: "text-blue-700",
    bg: "bg-blue-50 ring-blue-200/80",
    icon: Heart,
  },
  partnership: {
    label: "Partnership",
    color: "text-emerald-700",
    bg: "bg-emerald-50 ring-emerald-200/80",
    icon: Handshake,
  },
  general: {
    label: "General",
    color: "text-slate-700",
    bg: "bg-slate-100 ring-slate-200/80",
    icon: MessageSquare,
  },
};

const TABS = [
  { key: "all", label: "All Messages" },
  { key: "request", label: "Urgent Request" },
  { key: "donation", label: "Donation" },
  { key: "partnership", label: "Partnership" },
  { key: "general", label: "General" },
];

const getInitials = (name?: string) => {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
};

const formatDate = (dateString?: string) => {
  if (!dateString) return "Just now";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

const ContactSkeleton = () => (
  <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8 animate-pulse">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="space-y-2">
        <div className="h-8 w-56 rounded-lg bg-slate-200/80" />
        <div className="h-4 w-72 rounded-md bg-slate-200/60" />
      </div>
      <div className="h-10 w-72 rounded-xl bg-slate-200/70" />
    </div>
    <div className="flex gap-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-9 w-28 rounded-xl bg-slate-200/70" />
      ))}
    </div>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="h-52 rounded-2xl border border-slate-200/70 bg-white" />
      ))}
    </div>
  </div>
);

const AdminContacts = () => {
  const { data: contactsData, isLoading, isError } = useContacts();
  const deleteContact = useDeleteContact();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [contactToDelete, setContactToDelete] = useState<ContactMsg | null>(null);

  const contacts = useMemo(
    () => (contactsData as ContactMsg[]) || [],
    [contactsData]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: contacts.length };
    contacts.forEach((c) => {
      const key = (c.topic || "general").toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [contacts]);

  const filteredContacts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return contacts.filter((contact) => {
      const matchesSearch =
        !q ||
        contact.name.toLowerCase().includes(q) ||
        contact.email.toLowerCase().includes(q) ||
        (contact.phone || "").toLowerCase().includes(q) ||
        (contact.message || "").toLowerCase().includes(q);

      const matchesTab =
        activeTab === "all" || (contact.topic || "general").toLowerCase() === activeTab;

      return matchesSearch && matchesTab;
    });
  }, [contacts, searchTerm, activeTab]);

  const handleConfirmDelete = () => {
    if (!contactToDelete) return;
    deleteContact.mutate(contactToDelete.id, {
      onSuccess: () => setContactToDelete(null),
    });
  };

  if (isLoading) return <ContactSkeleton />;

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm font-medium text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          Failed to load messages. Please try refreshing the page.
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header Row */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Inbox Messages
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You have{" "}
            <span className="font-semibold text-slate-900 tabular-nums">
              {contacts.length}
            </span>{" "}
            total {contacts.length === 1 ? "message" : "messages"} from users and partners.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, or message..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition-all focus:border-red-300 focus:ring-4 focus:ring-red-500/10"
          />
        </div>
      </motion.div>

      {/* Topic Filter Tabs with Counts */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          const count = tabCounts[tab.key] || 0;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                isActive
                  ? "text-white shadow-sm shadow-red-600/20"
                  : "border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="contactActiveTab"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-red-600 to-rose-600"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              <span
                className={`relative z-10 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Messages Grid */}
      {filteredContacts.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Inbox className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            No messages found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            We couldn&apos;t find any messages matching your current filters or search query.
          </p>
        </motion.div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence>
            {filteredContacts.map((contact) => {
              const topicMeta =
                TOPIC_CONFIG[contact.topic?.toLowerCase()] || TOPIC_CONFIG.general;
              const TopicIcon = topicMeta.icon;
              const isDeletingRow =
                deleteContact.isPending && deleteContact.variables === contact.id;

              return (
                <motion.div
                  key={contact.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.2 }}
                  className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-slate-300/80 hover:shadow-md hover:shadow-slate-900/5"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-700 ring-1 ring-slate-200/70">
                        {getInitials(contact.name)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          {contact.name}
                        </h3>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <Calendar className="h-3 w-3" />
                          {formatDate(contact.created_at)}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${topicMeta.bg} ${topicMeta.color}`}
                    >
                      <TopicIcon className="h-3 w-3" />
                      {topicMeta.label}
                    </span>
                  </div>

                  {/* Contact Info Row */}
                  <div className="my-3.5 flex flex-wrap gap-x-4 gap-y-1.5 border-y border-slate-100 py-2.5 text-xs">
                    <a
                      href={`mailto:${contact.email}`}
                      className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-red-600"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate max-w-[175px]">{contact.email}</span>
                    </a>
                    <a
                      href={`tel:${contact.phone}`}
                      className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-red-600"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{contact.phone || "No phone"}</span>
                    </a>
                  </div>

                  {/* Message Body */}
                  <div className="flex-1 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      {contact.message}
                    </p>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-3.5 flex items-center justify-between pt-0.5">
                    <a
                      href={`mailto:${contact.email}?subject=Re: BloodNeed Support`}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply
                    </a>

                    <button
                      type="button"
                      onClick={() => setContactToDelete(contact)}
                      disabled={isDeletingRow}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeletingRow ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!contactToDelete}
        onOpenChange={(open) => {
          if (!open && !deleteContact.isPending) setContactToDelete(null);
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Delete message?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the message from{" "}
              <span className="font-semibold text-slate-900">
                {contactToDelete?.name}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setContactToDelete(null)}
              disabled={deleteContact.isPending}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleteContact.isPending}
              className="gap-1.5 rounded-xl"
            >
              {deleteContact.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminContacts;
