import { Search } from "@/components/navbar/Search";
import { Logo } from "@/components/navbar/Logo";
import { ProfileButton } from "@/components/navbar/ProfileButton";
import { NotificationMenu } from "@/components/navbar/NotificationMenu";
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
            senderId: "1767038048675_9eollgc3",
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
