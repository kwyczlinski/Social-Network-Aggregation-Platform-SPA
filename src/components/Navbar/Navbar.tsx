import { Search } from "@/components/Navbar/Search";
import { Logo } from "@/components/Navbar/Logo";
import { ProfileButton } from "@/components/Navbar/ProfileButton";
import { NotificationMenu } from "@/components/Navbar/NotificationMenu";
import { db } from "@/lib/db";

export function Navbar() {
  return (
    <div>
      <Search />
      <Logo />
      <NotificationMenu />
      <ProfileButton />
      <button
        onClick={() =>
          db.addNotification({
            recipientId: "1767038048675_9eollgc3",
            actorId: "1767038048675_9eollgc3",
            message: "test",
            type: "comment",
          })
        }
      >
        test Notify
      </button>
    </div>
  );
}
