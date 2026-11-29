import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { backend } from "@/backend";
import type { PublicUser } from "@/backend/types";
import { ChatHeader } from "@/components/chat-header";
import { ChatTranscript } from "@/components/chat-transcript";
import { Composer } from "@/components/composer";
import { HashtagField } from "@/components/hashtag-field";
import { Hashtags } from "@/components/hashtags";
import { Persona } from "@/components/persona";
import { attachmentPreview } from "@/lib/files";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFloor } from "@/hooks/use-floor";
import { useNow } from "@/hooks/use-now";

export function RoomScreen({ roomId, backTo }: { roomId: string; backTo: string }) {
  const { rooms, chatters, usersById, me, joinedRoomIds, session, topHashtags } = useFloor();
  const room = rooms.find((item) => item.id === roomId);
  const navigate = useNavigate();
  const now = useNow();
  const joined = joinedRoomIds.includes(roomId);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [pin, setPin] = useState(0);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [blurb, setBlurb] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [editError, setEditError] = useState<string | null>(null);

  const lines = useMemo(
    () => chatters.filter((chatter) => chatter.roomId === roomId),
    [chatters, roomId],
  );
  const bubbles = useMemo(
    () =>
      lines.map((line) => ({
        id: line.id,
        senderId: line.authorId,
        body: line.body,
        createdAt: line.createdAt,
        news: line.news,
        attachment: line.attachment,
        moderation: line.moderation,
      })),
    [lines],
  );

  const people = useMemo(() => {
    const latest = new Map<string, { at: number; text: string }>();
    for (const line of lines) {
      const text = line.body || (line.attachment ? attachmentPreview(line.attachment) : line.news?.title || "");
      const prev = latest.get(line.authorId);
      if (!prev || line.createdAt > prev.at) latest.set(line.authorId, { at: line.createdAt, text });
    }
    return [...latest.entries()]
      .map(([id, entry]) => {
        const user = usersById.get(id);
        if (!user) return null;
        return { user, ...entry };
      })
      .filter((item): item is { user: PublicUser; at: number; text: string } => !!item)
      .sort((a, b) => b.at - a.at);
  }, [lines, usersById]);

  function openProfile(userId: string) {
    setDetailsOpen(false);
    navigate(userId === me?.id ? "/you" : `/profile/${userId}`);
  }

  function beginEdit() {
    if (!room) return;
    setName(room.name);
    setCategory(room.category ?? "");
    setBlurb(room.blurb);
    setTags(room.hashtags);
    setEditError(null);
    setEditing(true);
  }

  function saveRoom(event: FormEvent) {
    event.preventDefault();
    if (!room) return;
    const result = backend.updateRoom({ roomId: room.id, name, category, blurb, hashtags: tags });
    if (!result.ok) {
      setEditError(result.error);
      return;
    }
    setEditing(false);
    toast("Room updated");
  }

  if (!room) {
    return (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <ChatHeader backTo={backTo} backLabel="Back" title="Room" />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
          <p className="text-sm text-muted-foreground">That room isn't here.</p>
          <Button variant="outline" asChild>
            <Link to={backTo}>Back</Link>
          </Button>
        </div>
      </div>
    );
  }

  const countLabel = `${room.listeners} ${room.listeners === 1 ? "user" : "users"}`;
  const canEdit = session?.operator === true && room.official === true;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ChatHeader
        backTo={backTo}
        backLabel="Back"
        title={room.name}
        subtitle={room.category ?? countLabel}
        onTitle={() => setDetailsOpen(true)}
        titleLabel={`${room.name}, room details`}
        aside={
          <>
            {room.category ? (
              <span className="shrink-0 px-1 text-[11px] tabular-nums text-muted-foreground">{countLabel}</span>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              className="size-11 shrink-0"
              aria-label="Room details"
              onClick={() => setDetailsOpen(true)}
            >
              <MoreHorizontal />
            </Button>
          </>
        }
      />
      <ChatTranscript
        messages={bubbles}
        meId={me?.id ?? null}
        aliasFor={(senderId) => usersById.get(senderId)?.alias}
        showAliases
        conversationId={room.id}
        pin={pin}
        now={now}
        empty="No one has spoken in here yet."
        onAlias={openProfile}
      />
      {joined ? (
        <Composer roomId={room.id} placeholder="Message" onSent={() => setPin((value) => value + 1)} />
      ) : (
        <div className="sticky bottom-0 z-20 shrink-0 border-t bg-background/95 px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur">
          <Button
            type="button"
            className="h-11 w-full"
            onClick={() => {
              const result = backend.joinRoom(room.id);
              if (!result.ok) toast.error(result.error);
              else toast(`Joined ${room.name}`);
            }}
          >
            Join room
          </Button>
        </div>
      )}
      <Dialog
        open={detailsOpen}
        onOpenChange={(open) => {
          setDetailsOpen(open);
          if (!open) setEditing(false);
        }}
      >
        <DialogContent className="flex max-h-[min(36rem,85dvh)] flex-col gap-3 overflow-hidden sm:max-w-md">
          <DialogHeader className="pr-8">
            <DialogTitle>{room.name}</DialogTitle>
            {room.category ? <p className="text-sm text-foreground/70">{room.category}</p> : null}
            <DialogDescription>{room.blurb || "No description yet."}</DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground tabular-nums">{countLabel}</p>
          {editing ? (
            <form onSubmit={saveRoom} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
              <div className="space-y-1.5">
                <Label htmlFor="edit-room-name">Room name</Label>
                <Input id="edit-room-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={64} className="h-10" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-room-category">Category</Label>
                <Input
                  id="edit-room-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  maxLength={80}
                  className="h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-room-blurb">Description</Label>
                <Textarea
                  id="edit-room-blurb"
                  value={blurb}
                  onChange={(event) => setBlurb(event.target.value)}
                  maxLength={400}
                  rows={4}
                />
              </div>
              <HashtagField
                label="Hashtags"
                hint="At least one. These are how the room is found."
                suggestions={topHashtags.map((item) => item.tag)}
                value={tags}
                onChange={setTags}
                max={5}
              />
              {editError ? <p className="text-sm text-destructive">{editError}</p> : null}
              <Button type="submit" className="h-11">
                Save room
              </Button>
              <Button type="button" variant="outline" className="h-11" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </form>
          ) : (
            <>
              <Hashtags
                tags={room.hashtags}
                onTag={(tag) => {
                  setDetailsOpen(false);
                  navigate(`/?q=${encodeURIComponent(`#${tag}`)}`);
                }}
              />
              <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">People</p>
              <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
                {people.length === 0 ? (
                  <li className="px-1 py-6 text-center text-sm text-muted-foreground">No one has spoken in here yet.</li>
                ) : (
                  people.map(({ user, text }) => (
                    <li key={user.id}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-2 text-left hover:bg-muted"
                        onClick={() => openProfile(user.id)}
                      >
                        <Persona label={user.alias} avatar={user.avatar} className="size-8 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {user.alias}
                            {user.id === me?.id ? (
                              <span className="ml-2 text-[10px] font-medium tracking-[0.14em] text-primary uppercase">You</span>
                            ) : null}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">{text || "…"}</span>
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
              {canEdit ? (
                <Button type="button" variant="outline" className="h-11" onClick={beginEdit}>
                  Edit room
                </Button>
              ) : null}
              {joined ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={() => {
                    const result = backend.leaveRoom(room.id);
                    if (!result.ok) toast.error(result.error);
                    else {
                      toast(`Left ${room.name}`);
                      setDetailsOpen(false);
                      if (backTo === "/mine") navigate("/mine");
                    }
                  }}
                >
                  Leave room
                </Button>
              ) : null}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
