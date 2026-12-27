"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { NativeSelect } from "@/components/ui/native-select";
import { useToast } from "@/components/ui/toast";
import type {
  AdminMatchRow,
  AdminMessageRow,
  AdminSkillRow,
  AdminUserRow,
} from "@/lib/admin";

type AdminTab = "users" | "skills" | "matches" | "messages";

type AdminConsoleProps = {
  currentUserId: string;
  users: AdminUserRow[];
  skills: AdminSkillRow[];
  matches: AdminMatchRow[];
  messages: AdminMessageRow[];
};

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "users", label: "Kullanıcılar" },
  { id: "skills", label: "Beceriler" },
  { id: "matches", label: "Eşleşmeler" },
  { id: "messages", label: "Mesajlar" },
];

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(value: Date | string) {
  return dateFormatter.format(new Date(value));
}

function formatDateTime(value: Date | string) {
  return dateTimeFormatter.format(new Date(value));
}

const MATCH_LABELS: Record<AdminMatchRow["status"], string> = {
  PENDING: "Bekliyor",
  ACCEPTED: "Kabul edildi",
  REJECTED: "Reddedildi",
  CANCELLED: "İptal edildi",
};

async function readError(response: Response) {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? "İşlem tamamlanamadı.";
  } catch {
    return "İşlem tamamlanamadı.";
  }
}

export function AdminConsole({
  currentUserId,
  users,
  skills,
  matches,
  messages,
}: AdminConsoleProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState<AdminTab>("users");
  const [pendingId, setPendingId] = React.useState<string | null>(null);

  const refresh = () => router.refresh();

  const changeRole = async (user: AdminUserRow, role: "USER" | "ADMIN") => {
    if (role === user.role) return;
    setPendingId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!response.ok) {
        toast({
          title: "Rol güncellenemedi",
          description: await readError(response),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Rol güncellendi",
        description: `${user.name} artık ${role === "ADMIN" ? "yönetici" : "kullanıcı"}.`,
        variant: "success",
      });
      refresh();
    } finally {
      setPendingId(null);
    }
  };

  const deleteUser = async (user: AdminUserRow) => {
    if (
      !window.confirm(
        `${user.name} (${user.email}) hesabını silmek istediğinize emin misiniz?`
      )
    ) {
      return;
    }
    setPendingId(user.id);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        toast({
          title: "Kullanıcı silinemedi",
          description: await readError(response),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Kullanıcı silindi",
        description: `${user.email} sistemden kaldırıldı.`,
        variant: "success",
      });
      refresh();
    } finally {
      setPendingId(null);
    }
  };

  const deleteSkill = async (skill: AdminSkillRow) => {
    if (
      !window.confirm(
        `${skill.user.name} kullanıcısının "${skill.skill.name}" becerisini silmek istediğinize emin misiniz?`
      )
    ) {
      return;
    }
    setPendingId(skill.id);
    try {
      const response = await fetch(`/api/admin/skills/${skill.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        toast({
          title: "Beceri silinemedi",
          description: await readError(response),
          variant: "destructive",
        });
        return;
      }
      toast({
        title: "Beceri silindi",
        description: `${skill.skill.name} kaydı kaldırıldı.`,
        variant: "success",
      });
      refresh();
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section className="admin-console space-y-4">
      <div
        role="tablist"
        aria-label="Yönetim bölümleri"
        className="admin-tabs flex flex-wrap gap-2"
      >
        {TABS.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              id={`admin-tab-${item.id}`}
              aria-controls={`admin-panel-${item.id}`}
              className={selected ? "admin-tab admin-tab-active" : "admin-tab"}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "users" ? (
        <div
          role="tabpanel"
          id="admin-panel-users"
          aria-labelledby="admin-tab-users"
          className="admin-panel"
        >
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Kullanıcılar</h2>
              <p className="text-sm text-muted-foreground">
                Rol değiştirin veya hesabı sistemden kaldırın.
              </p>
            </div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {users.length} kayıt
            </p>
          </div>

          {users.length === 0 ? (
            <EmptyState
              title="Kayıtlı kullanıcı yok"
              description="Yeni üyeler kayıt oldukça burada listelenir."
            />
          ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>E-posta</th>
                  <th>Rol</th>
                  <th>Beceri</th>
                  <th>Kayıt</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="font-medium">{user.name}</td>
                    <td className="text-muted-foreground">{user.email}</td>
                    <td>
                      <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
                        {user.role}
                      </Badge>
                    </td>
                    <td>{user._count.userSkills}</td>
                    <td>{formatDate(user.createdAt)}</td>
                    <td>
                      <UserActions
                        user={user}
                        currentUserId={currentUserId}
                        pending={pendingId === user.id}
                        onRoleChange={changeRole}
                        onDelete={deleteUser}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 md:hidden">
            {users.map((user) => (
              <li key={user.id} className="admin-mobile-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{user.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
                    {user.role}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {user._count.userSkills} beceri · {formatDate(user.createdAt)}
                </p>
                <div className="mt-3">
                  <UserActions
                    user={user}
                    currentUserId={currentUserId}
                    pending={pendingId === user.id}
                    onRoleChange={changeRole}
                    onDelete={deleteUser}
                  />
                </div>
              </li>
            ))}
          </ul>
          </>
          )}
        </div>
      ) : null}

      {tab === "skills" ? (
        <div
          role="tabpanel"
          id="admin-panel-skills"
          aria-labelledby="admin-tab-skills"
          className="admin-panel"
        >
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Tüm beceriler</h2>
              <p className="text-sm text-muted-foreground">
                Kullanıcı profillerindeki beceri kayıtları.
              </p>
            </div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {skills.length} kayıt
            </p>
          </div>

          {skills.length === 0 ? (
            <EmptyState
              title="Beceri kaydı yok"
              description="Kullanıcılar beceri ekledikçe burada görünür."
            />
          ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Beceri</th>
                  <th>Kategori</th>
                  <th>Sahibi</th>
                  <th>Tür</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {skills.map((skill) => (
                  <tr key={skill.id}>
                    <td className="font-medium">{skill.skill.name}</td>
                    <td>{skill.skill.category}</td>
                    <td>
                      <div className="min-w-0">
                        <p>{skill.user.name}</p>
                        <p className="text-xs text-muted-foreground">{skill.user.email}</p>
                      </div>
                    </td>
                    <td>{skill.type === "TEACH" ? "Öğretir" : "Öğrenir"}</td>
                    <td>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={pendingId === skill.id}
                        onClick={() => deleteSkill(skill)}
                      >
                        Sil
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid grid-cols-1 gap-3 md:hidden">
            {skills.map((skill) => (
              <li key={skill.id} className="admin-mobile-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{skill.skill.name}</p>
                    <p className="text-sm text-muted-foreground">{skill.skill.category}</p>
                  </div>
                  <Badge variant={skill.type === "TEACH" ? "teach" : "learn"}>
                    {skill.type === "TEACH" ? "Öğretir" : "Öğrenir"}
                  </Badge>
                </div>
                <p className="mt-2 text-sm">{skill.user.name}</p>
                <p className="text-xs text-muted-foreground">{skill.user.email}</p>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  className="mt-3"
                  disabled={pendingId === skill.id}
                  onClick={() => deleteSkill(skill)}
                >
                  Sil
                </Button>
              </li>
            ))}
          </ul>
          </>
          )}
        </div>
      ) : null}

      {tab === "matches" ? (
        <div
          role="tabpanel"
          id="admin-panel-matches"
          aria-labelledby="admin-tab-matches"
          className="admin-panel"
        >
          <div className="mb-4">
            <h2 className="font-display text-xl font-semibold">Eşleşmeler</h2>
            <p className="text-sm text-muted-foreground">
              Sistemdeki son takas istekleri.
            </p>
          </div>
          {matches.length === 0 ? (
            <EmptyState
              title="Eşleşme kaydı yok"
              description="Takas istekleri oluştukça burada listelenir."
            />
          ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Gönderen</th>
                  <th>Alıcı</th>
                  <th>Durum</th>
                  <th>Skor</th>
                  <th>Tarih</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((match) => (
                  <tr key={match.id}>
                    <td>{match.requester.name}</td>
                    <td>{match.receiver.name}</td>
                    <td>{MATCH_LABELS[match.status]}</td>
                    <td>{match.score}</td>
                    <td>{formatDate(match.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="grid grid-cols-1 gap-3 md:hidden">
            {matches.map((match) => (
              <li key={match.id} className="admin-mobile-card">
                <p className="font-medium">
                  {match.requester.name} → {match.receiver.name}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {MATCH_LABELS[match.status]} · skor {match.score} ·{" "}
                  {formatDate(match.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          </>
          )}
        </div>
      ) : null}

      {tab === "messages" ? (
        <div
          role="tabpanel"
          id="admin-panel-messages"
          aria-labelledby="admin-tab-messages"
          className="admin-panel"
        >
          <div className="mb-4">
            <h2 className="font-display text-xl font-semibold">Mesajlar</h2>
            <p className="text-sm text-muted-foreground">
              Son gönderilen sistem mesajlarının özeti.
            </p>
          </div>
          {messages.length === 0 ? (
            <EmptyState
              title="Mesaj kaydı yok"
              description="Kabul edilen eşleşmelerde mesajlaşmalar burada özetlenir."
            />
          ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Gönderen</th>
                  <th>Konuşma</th>
                  <th>İçerik</th>
                  <th>Tarih</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr key={message.id}>
                    <td>{message.sender.name}</td>
                    <td>
                      {message.conversation.userA.name} / {message.conversation.userB.name}
                    </td>
                    <td className="max-w-xs truncate">{message.content}</td>
                    <td>{formatDateTime(message.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="grid grid-cols-1 gap-3 md:hidden">
            {messages.map((message) => (
              <li key={message.id} className="admin-mobile-card">
                <p className="font-medium">{message.sender.name}</p>
                <p className="text-xs text-muted-foreground">
                  {message.conversation.userA.name} / {message.conversation.userB.name}
                </p>
                <p className="mt-2 text-sm">{message.content}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {formatDateTime(message.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          </>
          )}
        </div>
      ) : null}
    </section>
  );
}

function UserActions({
  user,
  currentUserId,
  pending,
  onRoleChange,
  onDelete,
}: {
  user: AdminUserRow;
  currentUserId: string;
  pending: boolean;
  onRoleChange: (user: AdminUserRow, role: "USER" | "ADMIN") => void;
  onDelete: (user: AdminUserRow) => void;
}) {
  const isSelf = user.id === currentUserId;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <NativeSelect
        aria-label={`${user.name} rolü`}
        className="h-9 min-w-[7.5rem] rounded-full"
        value={user.role}
        disabled={isSelf || pending}
        onChange={(event) =>
          onRoleChange(user, event.target.value as "USER" | "ADMIN")
        }
      >
        <option value="USER">USER</option>
        <option value="ADMIN">ADMIN</option>
      </NativeSelect>
      <Button
        type="button"
        size="sm"
        variant="destructive"
        disabled={isSelf || pending}
        onClick={() => onDelete(user)}
      >
        Sil
      </Button>
    </div>
  );
}
