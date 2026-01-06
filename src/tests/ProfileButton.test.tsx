import { render, screen, fireEvent } from "@testing-library/react";
import { ProfileButton } from "@/components/navbar/ProfileButton";
import { useUserCtx } from "@/contexts/UserContext";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect } from "vitest";

describe("ProfileButton", () => {
  vi.mock("@/contexts/UserContext", () => ({
    useUserCtx: vi.fn(),
  }));

  const user = userEvent.setup();

  it("powinien otwierać menu i pozwalać na wylogowanie", async () => {
    const mockLogout = vi.fn();

    (useUserCtx as any).mockReturnValue({
      userId: "123",
      logout: mockLogout,
    });

    render(<ProfileButton />);

    // menu nie jest otwarte podstawowo
    expect(screen.queryByText("Wyloguj się")).not.toBeInTheDocument();

    // tu działa tekst z aria-label
    await user.click(screen.getByLabelText(/Otwórz menu profilu/i));

    const logoutBtn = screen.getByText("Wyloguj się");
    expect(logoutBtn).toBeInTheDocument();

    await user.click(logoutBtn);
    expect(mockLogout).toHaveBeenCalled();
  });

  it("powinien przejść do profilu użytkownika", async () => {
    render(<ProfileButton />);

    await user.click(screen.getByLabelText(/Otwórz menu profilu/i));

    const viewProfileLink = screen.getByRole("link", { name: "Zobacz profil" });
    expect(viewProfileLink).toHaveAttribute("href", "/profile/123");

    await user.click(viewProfileLink);

    // Po kliknięciu menu powinno być zamknięte, a "Wyloguj się" nie widoczne
    expect(screen.queryByText("Wyloguj się")).not.toBeInTheDocument();
  });
});
