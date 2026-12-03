"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Edit3,
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  Star,
  Trash2,
  User,
} from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import {
  PHONE_HTML_PATTERN,
  PHONE_VALIDATION_MESSAGE,
  isValidPhone,
} from "@aquacare/ui/lib/validation";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";

type AddressItem = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

const EMPTY_ADDR = {
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export function AccountClient({
  user: initialUser,
  addresses: initialAddresses,
  orders,
  wishlist,
}: {
  user: {
    name: string;
    email: string;
    phone: string | null;
  };
  addresses: AddressItem[];
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    grandTotal: number;
    createdAt: string;
  }>;
  wishlist: Array<{
    id: string;
    slug: string;
    name: string;
    sellingPrice: number;
    imageUrl: string;
  }>;
}) {
  const router = useRouter();
  const [user, setUser] = React.useState(initialUser);
  const [addresses, setAddresses] = React.useState<AddressItem[]>(initialAddresses);

  // Profile state
  const [showProfileForm, setShowProfileForm] = React.useState(false);
  const [profileName, setProfileName] = React.useState(initialUser.name);
  const [profilePhone, setProfilePhone] = React.useState(initialUser.phone || "");
  const [profileMsg, setProfileMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  // Address form state
  const [showAddrForm, setShowAddrForm] = React.useState(false);
  const [editingAddrId, setEditingAddrId] = React.useState<string | null>(null);
  const [addrForm, setAddrForm] = React.useState(EMPTY_ADDR);
  const [addrError, setAddrError] = React.useState<string | null>(null);
  const [savingAddr, setSavingAddr] = React.useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const trimmedPhone = profilePhone.trim();
    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      setProfileMsg({ ok: false, text: PHONE_VALIDATION_MESSAGE });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "profile",
          name: profileName,
          phone: trimmedPhone || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setProfileMsg({ ok: false, text: d.error || "Failed to update profile" });
        return;
      }
      setUser((prev) => ({ ...prev, name: d.user.name, phone: d.user.phone }));
      setProfileMsg({ ok: true, text: "Profile updated" });
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  async function reloadAddresses() {
    const res = await fetch("/api/account/addresses");
    if (res.ok) {
      const d = await res.json();
      setAddresses(d.addresses || []);
    }
  }

  function openNewAddress() {
    setEditingAddrId(null);
    setAddrForm({
      ...EMPTY_ADDR,
      fullName: user.name,
      phone: user.phone || "",
      isDefault: addresses.length === 0,
    });
    setAddrError(null);
    setShowAddrForm(true);
  }

  function openEditAddress(a: AddressItem) {
    setEditingAddrId(a.id);
    setAddrForm({
      label: a.label,
      fullName: a.fullName,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2 || "",
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: a.isDefault,
    });
    setAddrError(null);
    setShowAddrForm(true);
  }

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    setAddrError(null);
    const trimmedPhone = addrForm.phone.trim();
    if (!isValidPhone(trimmedPhone)) {
      setAddrError(PHONE_VALIDATION_MESSAGE);
      return;
    }

    setSavingAddr(true);
    try {
      const url = editingAddrId
        ? `/api/account/addresses/${editingAddrId}`
        : "/api/account/addresses";
      const res = await fetch(url, {
        method: editingAddrId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...addrForm, phone: trimmedPhone }),
      });
      const d = await res.json();
      if (!res.ok) {
        setAddrError(d.error || "Could not save address");
        return;
      }
      setShowAddrForm(false);
      setEditingAddrId(null);
      await reloadAddresses();
    } finally {
      setSavingAddr(false);
    }
  }

  async function setDefaultAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (res.ok) await reloadAddresses();
  }

  async function deleteAddress(id: string) {
    const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE" });
    if (res.ok) await reloadAddresses();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <div className="aqua-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-secondary p-3 text-primary">
            <User className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">{user.name}</h1>
            <p className="text-xs text-muted-foreground">
              {user.email} {user.phone ? `· ${user.phone}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowProfileForm((v) => !v)}
            className="gap-1.5 rounded-full"
          >
            <Edit3 className="size-4" /> {showProfileForm ? "Close Profile" : "Edit Profile"}
          </Button>
          <Button variant="outline" onClick={logout} className="gap-1.5 rounded-full">
            <LogOut className="size-4" /> Sign Out
          </Button>
        </div>
      </div>

      {showProfileForm && (
        <form onSubmit={saveProfile} className="aqua-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <User className="size-5 text-primary" /> Profile Details
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowProfileForm(false)}
              className="rounded-full text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </Button>
          </div>
          {profileMsg && (
            <div
              className={`rounded-xl p-3 text-xs font-semibold ${
                profileMsg.ok
                  ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                  : "bg-destructive/10 text-destructive"
              }`}
            >
              {profileMsg.text}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Mobile Number</Label>
              <Input
                type="tel"
                inputMode="tel"
                pattern={PHONE_HTML_PATTERN}
                title={PHONE_VALIDATION_MESSAGE}
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="+91-98XXXXXXXX"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={savingProfile} className="rounded-full font-bold px-6">
              {savingProfile ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="aqua-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Package className="size-5 text-primary" /> Order History ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven&apos;t placed an order yet.</p>
          ) : (
            <div className="space-y-2.5">
              {orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.orderNumber}`}
                  className="flex items-center justify-between rounded-xl border border-border p-3 hover:bg-secondary/50"
                >
                  <div>
                    <p className="font-mono font-bold text-sm text-primary">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">{formatINR(o.grandTotal)}</p>
                    <Badge variant="aqua">{o.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="aqua-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <MapPin className="size-5 text-primary" /> Saved Addresses ({addresses.length})
            </h2>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openNewAddress}
              className="gap-1 rounded-full"
            >
              <Plus className="size-3.5" /> Add Address
            </Button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={saveAddress}
              className="rounded-2xl border border-primary/20 bg-secondary/30 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  {editingAddrId ? "Edit Address" : "New Delivery Address"}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
              {addrError && (
                <div className="rounded-lg bg-destructive/10 p-2 text-xs font-semibold text-destructive">
                  {addrError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-xs">Label</Label>
                  <Input
                    required
                    value={addrForm.label}
                    onChange={(e) => setAddrForm((f) => ({ ...f, label: e.target.value }))}
                    placeholder="Home / Office"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Full Name</Label>
                  <Input
                    required
                    value={addrForm.fullName}
                    onChange={(e) => setAddrForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Phone</Label>
                  <Input
                    required
                    type="tel"
                    inputMode="tel"
                    pattern={PHONE_HTML_PATTERN}
                    title={PHONE_VALIDATION_MESSAGE}
                    placeholder="+91 98401 12233"
                    value={addrForm.phone}
                    onChange={(e) => setAddrForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Address Line 1</Label>
                <Input
                  required
                  value={addrForm.line1}
                  onChange={(e) => setAddrForm((f) => ({ ...f, line1: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Address Line 2 (Optional)</Label>
                <Input
                  value={addrForm.line2}
                  onChange={(e) => setAddrForm((f) => ({ ...f, line2: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-xs">City</Label>
                  <Input
                    required
                    value={addrForm.city}
                    onChange={(e) => setAddrForm((f) => ({ ...f, city: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">State</Label>
                  <Input
                    required
                    value={addrForm.state}
                    onChange={(e) => setAddrForm((f) => ({ ...f, state: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Pincode</Label>
                  <Input
                    required
                    value={addrForm.pincode}
                    onChange={(e) => setAddrForm((f) => ({ ...f, pincode: e.target.value }))}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm((f) => ({ ...f, isDefault: e.target.checked }))}
                />
                Set as default delivery address
              </label>
              <Button type="submit" size="sm" disabled={savingAddr} className="rounded-full font-bold">
                {savingAddr ? "Saving..." : editingAddrId ? "Update Address" : "Save Address"}
              </Button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Save your delivery address here for faster one-click checkout.
            </p>
          ) : (
            <div className="space-y-2.5">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                    a.isDefault ? "border-primary/40 bg-secondary/30" : "border-border"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary">{a.label}</Badge>
                      {a.isDefault && <Badge variant="success">Default</Badge>}
                    </div>
                    <div className="flex items-center gap-1">
                      {!a.isDefault && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => setDefaultAddress(a.id)}
                          title="Set as default"
                          className="h-7 px-2 text-[11px] gap-1"
                        >
                          <Star className="size-3" /> Set Default
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => openEditAddress(a)}
                        aria-label="Edit address"
                      >
                        <Edit3 className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => deleteAddress(a.id)}
                        aria-label="Delete address"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <p className="font-bold text-sm">
                    {a.fullName} · <span className="font-normal text-muted-foreground">{a.phone}</span>
                  </p>
                  <p className="text-muted-foreground">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} - {a.pincode}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div id="wishlist" className="aqua-card p-6 space-y-4">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <Heart className="size-5 text-destructive" /> Saved Wishlist ({wishlist.length})
        </h2>
        {wishlist.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tap the heart icon on any purifier to save it for later.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {wishlist.map((w) => (
              <Link
                key={w.id}
                href={`/products/${w.slug}`}
                className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary"
              >
                <img
                  src={w.imageUrl}
                  alt={w.name}
                  className="size-14 rounded-lg object-contain bg-white border border-border shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{w.name}</p>
                  <p className="text-sm font-extrabold text-primary">{formatINR(w.sellingPrice)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
