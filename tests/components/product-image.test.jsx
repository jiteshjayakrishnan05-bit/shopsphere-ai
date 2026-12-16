import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { audit } from "../a11y/audit";

vi.mock("next/image", () => ({ default: ({ fill, priority, ...p }) => <img {...p} /> }));
import { ProductImage } from "@/components/common/product-image";
import { ProductCard } from "@/components/products/product-card";
import { normalizeProduct } from "@/services/api/normalize-product";
import { rawProduct } from "../helpers";

const box = (ui) => render(<div className="relative">{ui}</div>);

describe("ProductImage", () => {
  it("renders the image when there is a source", () => {
    box(<ProductImage src="a.png" alt="Lamp" />);
    expect(screen.getByRole("img", { name: "Lamp" })).toHaveAttribute("src", "a.png");
  });
  it("shows a placeholder, not a blank hole, when the source is missing", () => {
    const { container } = box(<ProductImage src="" alt="Lamp" />);
    expect(screen.getByRole("img", { name: "Lamp (image unavailable)" })).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });
  it("falls back to the placeholder when the image fails to load", () => {
    box(<ProductImage src="broken.png" alt="Lamp" />);
    fireEvent.error(screen.getByRole("img", { name: "Lamp" }));
    expect(screen.getByRole("img", { name: "Lamp (image unavailable)" })).toBeInTheDocument();
  });
  it("hides the placeholder from assistive technology when the image is decorative", async () => {
    const { container } = box(<ProductImage src="" alt="" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(await audit(container)).toEqual([]);
  });
  it("gives a changed source a fresh try after an earlier failure", () => {
    const { rerender } = box(<ProductImage src="broken.png" alt="Lamp" />);
    fireEvent.error(screen.getByRole("img", { name: "Lamp" }));
    rerender(<div className="relative"><ProductImage src="good.png" alt="Lamp" /></div>);
    expect(screen.getByRole("img", { name: "Lamp" })).toHaveAttribute("src", "good.png");
  });
});

describe("product card with a broken image", () => {
  it("still looks complete and stays usable", () => {
    const product = normalizeProduct(rawProduct(1, { thumbnail: "", images: [] }));
    render(<ProductCard product={product} />);
    expect(screen.getByRole("heading", { level: 3, name: "Product 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add to cart" })).toBeEnabled();
  });
});
