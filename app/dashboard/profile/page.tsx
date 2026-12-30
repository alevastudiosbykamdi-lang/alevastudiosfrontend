"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Copy,
  Gift,
  LayoutGrid,
  Loader2,
  Pencil,
  Share2,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

import {
  useMe,
  useUpdateMe,
  useReferralOverview,
  type UpdateProfilePayload,
  type RewardStatus,
} from "@/src/api/features/profile";


const formatPrice = (value: number | string) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (value: string | null, fallback = "—") =>
  value
    ? new Date(value).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : fallback;

const getInitials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const rewardStatus: Record<RewardStatus, { label: string; style: string }> = {
  pending: { label: "Pending", style: "bg-amber-50 text-amber-700" },
  granted: { label: "Available", style: "bg-emerald-50 text-emerald-700" },
  redeemed: { label: "Redeemed", style: "bg-stone-100 text-stone-600" },
  expired: { label: "Expired", style: "bg-rose-50 text-rose-600" },
  revoked: { label: "Revoked", style: "bg-rose-50 text-rose-600" },
};

const referralStatus = {
  registered: { label: "Registered", style: "bg-amber-50 text-amber-700" },
  rewarded: { label: "Reward earned", style: "bg-emerald-50 text-emerald-700" },
  expired: { label: "Attribution expired", style: "bg-stone-100 text-stone-600" },
};

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "details", label: "Personal details", icon: UserRound },
  { id: "rewards", label: "Refer & earn", icon: Gift },
] as const;

type Tab = (typeof tabs)[number]["id"];


export default function ProfilePage() {
  const { data: user, isLoading: userLoading } = useMe();
  const {
    data: referral,
    isLoading: referralLoading,
    isError: referralError,
  } = useReferralOverview();
  const updateProfile = useUpdateMe();

  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState<UpdateProfilePayload>({});

  if (userLoading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#7B6B52]" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center px-5 text-center">
        <UserRound className="mb-4 h-10 w-10 text-[#7B6B52]" />
        <h1 className="font-serif text-2xl text-[#332B25]">Your Account</h1>
        <p className="mt-2 text-sm text-[#8A8076]">
          Sign in to view your profile and referral rewards.
        </p>
      </main>
    );
  }

  // Copy the saved values into the form each time editing starts,
  // so cancelled changes never linger on screen.
  const startEditing = () => {
    setForm({
      fullName: user.fullName,
      phone: user.phone,
      preferredContactMethod: user.preferredContactMethod ?? undefined,
      country: user.country,
      state: user.state,
      city: user.city,
      address: user.address,
    });
    setNotice("");
    setEditing(true);
    setTab("details");
  };

  const updateField = (field: keyof UpdateProfilePayload, value: string) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setNotice("");
    try {
      await updateProfile.mutateAsync(form);
      setEditing(false);
      setNotice("Your profile has been updated.");
    } catch {
      setNotice("Unable to update your profile. Please try again.");
    }
  };

  const copyLink = async () => {
    if (!referral?.referralLink) return;
    try {
      await navigator.clipboard.writeText(referral.referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice("Unable to copy your referral link.");
    }
  };

  const shareLink = async () => {
    if (!referral?.referralLink) return;
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({
        title: "Join me at Aleva",
        text: "Join Aleva using my referral link.",
        url: referral.referralLink,
      });
    } catch {
      // Sharing was cancelled.
    }
  };

  const location = [user.city, user.state, user.country]
    .filter(Boolean)
    .join(", ");

  const missing = [
    !user.phone && "phone number",
    !user.preferredContactMethod && "preferred contact",
    !user.address && "address",
    !user.city && "city",
  ].filter(Boolean);

  const contactLabel =
    user.preferredContactMethod === "whatsapp"
      ? "WhatsApp"
      : user.preferredContactMethod === "email"
        ? "Email"
        : "";

  return (
    <main className="min-h-screen bg-[#FAF7F2] pb-16 text-[#332B25]">
      {/* Identity header */}
      <header className="border-b border-[#EAE1D6] bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-5 px-4 py-10 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#EDE3D6] font-serif text-3xl text-[#75664F] ring-4 ring-[#FAF7F2]">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              getInitials(user.fullName || "Aleva Customer")
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="break-words font-serif text-3xl">{user.fullName}</h1>
            <p className="mt-1 break-all text-sm text-[#8A8076]">{user.email}</p>
            {location && (
              <p className="mt-1 text-sm text-[#8A8076]">{location}</p>
            )}
          </div>

          <button
            onClick={startEditing}
            className="flex items-center gap-2 rounded-full border border-[#E8DED1] px-5 py-2.5 text-sm hover:bg-[#F8F3EC]"
          >
            <Pencil className="h-4 w-4" />
            Edit profile
          </button>
        </div>

        <nav
          aria-label="Account sections"
          className="mx-auto flex max-w-5xl gap-6 overflow-x-auto px-4 sm:px-6"
        >
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 border-b-2 py-3 text-sm ${
                tab === id
                  ? "border-[#332B25] font-medium"
                  : "border-transparent text-[#8A8076] hover:text-[#332B25]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        {notice && (
          <p
            role="status"
            className="mb-5 rounded-xl bg-[#EDE3D6] px-4 py-3 text-sm"
          >
            {notice}
          </p>
        )}

        {/* Overview */}
        {tab === "overview" && (
          <div className="space-y-5">
            {missing.length > 0 && (
              <button
                onClick={startEditing}
                className="flex w-full items-center justify-between gap-4 rounded-2xl border border-[#D6C3A9] bg-[#EDE3D6] p-5 text-left"
              >
                <span>
                  <span className="block font-serif text-lg">
                    Finish your profile
                  </span>
                  <span className="mt-1 block text-sm text-[#75664F]">
                    Add your {missing.join(", ")}.
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0" />
              </button>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              <Card
                title="Contact"
                action="Manage"
                onAction={() => setTab("details")}
              >
                <dl className="divide-y divide-[#F0E9E0]">
                  <Row label="Email" value={user.email} />
                  <Row label="Phone" value={user.phone} />
                  <Row label="Prefers" value={contactLabel} />
                </dl>
              </Card>

              <Card
                title="Rewards"
                action="View"
                onAction={() => setTab("rewards")}
              >
                {referralLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : referral ? (
                  <>
                    <p className="text-xs text-[#95816A]">Available credit</p>
                    <p className="mt-1 font-serif text-4xl">
                      {formatPrice(referral.availableRewardBalance)}
                    </p>
                    <p className="mt-3 text-sm text-[#8A8076]">
                      Referrals: {referral.totalReferredCustomers} · Pending
                      rewards: {referral.pendingRewards}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-[#8A8076]">
                    Rewards are unavailable right now.
                  </p>
                )}
              </Card>
            </div>
          </div>
        )}

        {/* Personal details */}
        {tab === "details" && (
          <Card
            title="Personal details"
            action={editing ? undefined : "Edit"}
            onAction={startEditing}
          >
            {editing ? (
              <form onSubmit={handleSave}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Full name"
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(v) => updateField("fullName", v)}
                  />
                  <Field
                    label="Phone number"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(v) => updateField("phone", v)}
                  />
                  <label className="block text-xs text-[#958A7E]">
                    Preferred contact
                    <select
                      value={form.preferredContactMethod ?? ""}
                      onChange={(e) =>
                        setForm((previous) => ({
                          ...previous,
                          preferredContactMethod:
                            (e.target.value as "email" | "whatsapp") ||
                            undefined,
                        }))
                      }
                      className="mt-2 w-full rounded-xl border border-[#E7DDD0] bg-[#FAF7F2] px-3 py-3 text-sm text-[#332B25]"
                    >
                      <option value="">Select preference</option>
                      <option value="email">Email</option>
                      <option value="whatsapp">WhatsApp</option>
                    </select>
                  </label>
                  <Field
                    label="Country"
                    autoComplete="country-name"
                    value={form.country}
                    onChange={(v) => updateField("country", v)}
                  />
                  <Field
                    label="State"
                    autoComplete="address-level1"
                    value={form.state}
                    onChange={(v) => updateField("state", v)}
                  />
                  <Field
                    label="City"
                    autoComplete="address-level2"
                    value={form.city}
                    onChange={(v) => updateField("city", v)}
                  />
                  <div className="sm:col-span-2">
                    <Field
                      label="Address"
                      autoComplete="street-address"
                      value={form.address}
                      onChange={(v) => updateField("address", v)}
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setNotice("");
                    }}
                    className="rounded-full border border-[#E8DED1] px-5 py-3 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updateProfile.isPending}
                    className="flex items-center gap-2 rounded-full bg-[#332B25] px-5 py-3 text-sm text-white disabled:opacity-60"
                  >
                    {updateProfile.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Save changes
                  </button>
                </div>
              </form>
            ) : (
              <dl className="divide-y divide-[#F0E9E0]">
                <Row label="Full name" value={user.fullName} />
                <Row label="Email address" value={user.email} />
                <Row label="Phone number" value={user.phone} />
                <Row label="Preferred contact" value={contactLabel} />
                <Row label="Address" value={user.address} />
                <Row label="City" value={user.city} />
                <Row label="State" value={user.state} />
                <Row label="Country" value={user.country} />
              </dl>
            )}
          </Card>
        )}

        {/* Refer & earn */}
        {tab === "rewards" &&
          (referralLoading ? (
            <Loader2 className="mx-auto h-6 w-6 animate-spin" />
          ) : referralError || !referral ? (
            <p className="rounded-2xl bg-white p-6 text-sm">
              Unable to load your referral details. Please try again later.
            </p>
          ) : (
            <div className="space-y-5">
              <section className="rounded-3xl bg-[#EDE3D6] p-6 sm:p-8">
                <h2 className="font-serif text-2xl">
                  Good things are better when shared.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-6 text-[#75664F]">
                  When someone registers through your link, completes their first
                  qualifying booking and pays in full, you earn credit for your
                  own photography or shared-service bookings.
                </p>
                <p className="mt-5 text-xs text-[#95816A]">
                  Your referral code
                </p>
                <p className="break-all font-serif text-2xl tracking-[0.12em]">
                  {referral.referralCode}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    onClick={copyLink}
                    className="flex items-center gap-2 rounded-full bg-[#332B25] px-5 py-3 text-sm text-white"
                  >
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? "Copied" : "Copy link"}
                  </button>
                  <button
                    onClick={shareLink}
                    className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
                  </button>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat
                  icon={<Wallet className="h-4 w-4" />}
                  label="Available"
                  value={formatPrice(referral.availableRewardBalance)}
                />
                <Stat
                  icon={<Gift className="h-4 w-4" />}
                  label="Total earned"
                  value={formatPrice(referral.totalRewardsGranted)}
                />
                <Stat
                  icon={<Clock3 className="h-4 w-4" />}
                  label="Pending rewards"
                  value={String(referral.pendingRewards)}
                />
                <Stat
                  icon={<Users className="h-4 w-4" />}
                  label="Referrals"
                  value={String(referral.totalReferredCustomers)}
                />
              </div>

              <Card title="People you’ve referred">
                <Timeline
                  emptyText="Friends who register through your link will appear here."
                  items={referral.referrals.map((person) => ({
                    id: person.id,
                    date: formatDate(person.attributed_at),
                    title: person.customer_name || "Customer",
                    badge: <Badge {...referralStatus[person.status]} />,
                    filled: person.status === "rewarded",
                  }))}
                />
              </Card>

              <Card title="Reward history">
                <Timeline
                  emptyText="Your rewards will appear here once you earn them."
                  items={referral.rewards.map((reward) => ({
                    id: reward.id,
                    date: formatDate(reward.granted_at, "Not granted yet"),
                    title: `${formatPrice(reward.amount)} · ${
                      reward.booking_type === "studio"
                        ? "Photography booking"
                        : "Shared service booking"
                    }`,
                    detail: `${formatPrice(reward.remaining_amount)} left · Expires ${formatDate(reward.expires_at, "never")}`,
                    badge: <Badge {...rewardStatus[reward.status]} />,
                    filled: reward.status === "granted",
                  }))}
                />
              </Card>
            </div>
          ))}
      </div>
    </main>
  );
}


type TimelineItem = {
  id: string;
  date: string;
  title: string;
  detail?: string;
  badge: ReactNode;
  filled: boolean;
};

function Timeline({
  items,
  emptyText,
  limit = 3,
}: {
  items: TimelineItem[];
  emptyText: string;
  limit?: number;
}) {
  const [expanded, setExpanded] = useState(false);

  if (!items.length) {
    return <p className="text-sm text-[#958A7E]">{emptyText}</p>;
  }

  const visible = expanded ? items : items.slice(0, limit);
  const hidden = items.length - limit;

  return (
    <>
      <ol>
        {visible.map((item, index) => (
          <li key={item.id} className="relative pb-7 pl-9 last:pb-0">
            {index < visible.length - 1 && (
              <span
                aria-hidden
                className="absolute bottom-0 left-[7px] top-5 w-px bg-[#DDD4C5]"
              />
            )}
            <span
              aria-hidden
              className={`absolute left-0 top-0.5 h-[15px] w-[15px] rounded-full border-2 ring-4 ${
                item.filled
                  ? "border-[#B89562] bg-[#B89562] ring-[#F7F0E8]"
                  : "border-[#D6C3A9] bg-white ring-transparent"
              }`}
            />
            <p className="text-[11px] uppercase tracking-[0.15em] text-[#95816A]">
              {item.date}
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">{item.title}</p>
              {item.badge}
            </div>
            {item.detail && (
              <p className="mt-1 text-xs text-[#958A7E]">{item.detail}</p>
            )}
          </li>
        ))}
      </ol>

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
          className="mt-5 flex items-center gap-1 pl-9 text-sm text-[#806B4D] underline underline-offset-4"
        >
          {expanded ? "Show less" : `See ${hidden} more`}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </button>
      )}
    </>
  );
}


function Card({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#EAE1D6] bg-white p-5 sm:p-7">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-serif text-xl">{title}</h2>
        {action && (
          <button
            onClick={onAction}
            className="text-sm text-[#806B4D] underline underline-offset-4"
          >
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex flex-col gap-1 py-3.5 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="text-sm text-[#958A7E]">{label}</dt>
      <dd className="break-words text-sm sm:text-right">
        {value || "Not provided"}
      </dd>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
}: {
  label: string;
  value?: string | null;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-xs text-[#958A7E]">
      {label}
      <input
        type={type}
        autoComplete={autoComplete}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="mt-2 w-full rounded-xl border border-[#E7DDD0] bg-[#FAF7F2] px-3 py-3 text-sm text-[#332B25] outline-none focus:border-[#99866A]"
      />
    </label>
  );
}

function Badge({ label, style }: { label: string; style: string }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs ${style}`}>{label}</span>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-[#EAE1D6] bg-white p-4">
      <div className="flex items-center gap-2 text-xs text-[#95816A]">
        {icon}
        {label}
      </div>
      <p className="mt-3 break-words font-serif text-2xl">{value}</p>
    </div>
  );
}