import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { audit } from "../a11y/audit";
import NotFound from "@/app/not-found";
import ErrorPage from "@/app/error";
import { StoreHydrator } from "@/providers/store-hydrator";

describe("not-found page", () => {
  it("explains and offers a way back, accessibly", async () => {
    const { container } = render(<NotFound />);
    expect(screen.getByRole("heading", { level: 1, name: /couldn't find that page/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to the store" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Browse products" })).toHaveAttribute("href", "/products");
    expect(await audit(container)).toEqual([]);
  });
});

describe("error page", () => {
  it("lets the shopper retry or go home", async () => {
    const reset = vi.fn();
    const { container } = render(<ErrorPage error={new Error("boom")} reset={reset} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.queryByText("boom")).not.toBeInTheDocument(); // internal error text is never shown to the shopper
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
    expect(await audit(container)).toEqual([]);
  });
});

describe("ready signal for browser tests", () => {
  it("marks the page ready once the stores are rehydrated", () => {
    delete document.documentElement.dataset.appReady;
    render(<StoreHydrator />);
    expect(document.documentElement.dataset.appReady).toBe("true");
  });
});
