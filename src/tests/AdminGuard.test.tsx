import { render, screen } from "@testing-library/react";
import { AdminGuard } from "@/components/guards/AdminGuard";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { vi, describe, it, expect, beforeEach, Mock } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
}));

vi.mock("@/contexts/UserContext", () => ({
  useUserCtx: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    getUser: vi.fn(),
  },
}));

describe("AdminGuard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("powinien wyświetlić dzieci (children), gdy użytkownik jest zalogowany jako admin", () => {
    (useUserCtx as any).mockReturnValue({
      userId: "admin_1",
      session_token: "valid_token",
      isLoading: false,
    });
    (db.getUser as Mock).mockReturnValue({ id: "admin_1", role: "ADMIN" });

    render(
      <AdminGuard>
        <div data-testid="admin-content">Secret Panel</div>
      </AdminGuard>
    );

    expect(screen.getByTestId("admin-content")).toBeDefined();
    expect(screen.getByText("Secret Panel")).toBeDefined();
  });

  it("powinien wywołać notFound(), gdy użytkownik nie jest zalogowany jako admin", () => {
    (useUserCtx as any).mockReturnValue({
      userId: "user_1",
      session_token: "valid_token",
      isLoading: false,
    });
    (db.getUser as Mock).mockReturnValue({ id: "user_1", role: "USER" });

    render(
      <AdminGuard>
        <div>Secret Panel</div>
      </AdminGuard>
    );

    expect(notFound).toHaveBeenCalled();
  });

  it("powinien zwrócić null (pusty ekran), gdy dane są w trakcie ładowania", () => {
    (useUserCtx as Mock).mockReturnValue({
      userId: null,
      session_token: null,
      isLoading: true,
    });

    const { container } = render(
      <AdminGuard>
        <div>Secret Panel</div>
      </AdminGuard>
    );

    expect(container.firstChild).toBeNull();
  });
});
