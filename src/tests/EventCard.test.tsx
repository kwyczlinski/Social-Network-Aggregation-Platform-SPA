import { render, screen, fireEvent } from "@testing-library/react";
import { EventCard } from "@/components/events/EventCard";
import { describe, it, expect, vi } from "vitest";
import { db } from "@/lib/db";

vi.mock("@/contexts/UserContext", () => ({
  useUserCtx: () => ({ userId: "user_1", session_token: "mock_token" }),
}));

vi.mock("@/lib/db", () => ({
  db: {
    takePartInSocialEvent: vi.fn(),
    withdrawFromSocialEvent: vi.fn(),
  },
}));

describe("EventCard", () => {
  const mockNewEvent = {
    id: "1",
    organiserId: "user_1",
    title: "Mecz piłki nożnej",
    description: "Przyjacielski mecz piłki nożnej lokalnych drużyn",
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    location: "Stary stadion",
    participants: ["user_2"],
  };

  const mockEvent = {
    id: "2",
    organiserId: "user_2",
    title: "Mecz siatkówki",
    description: "Mecz kobiet",
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    location: "Nowa hala",
    participants: ["user_1", "user_2"],
  };

  it("powinien wyświetlić tytuł wydarzenia i liczbę uczestników", () => {
    render(<EventCard event={mockNewEvent} isPast={false} />);

    expect(screen.getByText("Mecz piłki nożnej")).toBeDefined();
    expect(screen.getByText(/👥/)).toBeDefined();
  });

  it("powinien wywołać funkcję dołączania po kliknięciu przycisku", () => {
    render(<EventCard event={mockNewEvent} isPast={false} />);

    const button = screen.getByRole("button", { name: /wezmę udział/i });
    fireEvent.click(button);

    expect(db.takePartInSocialEvent).toBeCalled();
  });

  it("powinien wywołać funkcję zrezygnowania po kliknięciu przycisku", () => {
    render(<EventCard event={mockEvent} isPast={false} />);

    const button = screen.getByRole("button", { name: /Zrezygnuj/i });
    fireEvent.click(button);

    expect(db.withdrawFromSocialEvent).toBeCalled();
  });
});
