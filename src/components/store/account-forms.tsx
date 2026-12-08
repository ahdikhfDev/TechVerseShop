"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label } from "@/components/ui/input";
import { apiFetch } from "@/lib/client-api";

export function ProfileForm({
  name: initialName,
  phone: initialPhone,
  newsletter,
}: {
  name: string;
  phone: string | null;
  newsletter: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [optIn, setOptIn] = useState(newsletter);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/api/account/profile", {
        body: { name, phone, newsletterOptIn: optIn },
      });
      toast.success("Profil diperbarui.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui profil.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <Label htmlFor="profile-name">Nama</Label>
        <Input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} required />
      </div>
      <div>
        <Label htmlFor="profile-phone">Nomor WhatsApp</Label>
        <Input
          id="profile-phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="0812xxxxxxx"
        />
      </div>
      <label className="flex items-center gap-2 text-[12px] text-muted">
        <Checkbox checked={optIn} onChange={(event) => setOptIn(event.target.checked)} />
        Terima update produk dan promo via email
      </label>
      <Button type="submit" size="sm" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : <Save />} Simpan profil
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/api/account/password", { body: { currentPassword, newPassword } });
      toast.success("Password diperbarui.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memperbarui password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <Label htmlFor="current-password">Password saat ini</Label>
        <Input
          id="current-password"
          type="password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          autoComplete="current-password"
        />
      </div>
      <div>
        <Label htmlFor="new-password">Password baru</Label>
        <Input
          id="new-password"
          type="password"
          required
          minLength={12}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          autoComplete="new-password"
        />
      </div>
      <Button type="submit" size="sm" variant="outline" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : null} Ubah password
      </Button>
    </form>
  );
}

export function CancelSubscriptionButton({ subscriptionId }: { subscriptionId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function cancel() {
    if (!window.confirm("Matikan perpanjangan? Akses tetap aktif sampai akhir periode.")) return;
    setLoading(true);
    try {
      await apiFetch("/api/subscription/cancel", { body: { subscriptionId } });
      toast.success("Perpanjangan dimatikan. Akses tetap aktif sampai periode berakhir.");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal membatalkan langganan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button type="button" size="sm" variant="outline" onClick={cancel} disabled={loading}>
      {loading ? <Loader2 className="animate-spin" /> : null} Matikan perpanjangan
    </Button>
  );
}
