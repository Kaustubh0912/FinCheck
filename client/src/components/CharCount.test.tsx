// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import { CharCount } from "./CharCount";

describe("CharCount", () => {
  it("stays hidden until the text reaches three quarters of its limit", () => {
    const { rerender } = render(<CharCount current={74} max={100} />);
    expect(screen.queryByText("74/100")).not.toBeInTheDocument();

    rerender(<CharCount current={75} max={100} />);
    expect(screen.getByText("75/100")).toBeInTheDocument();
    expect(screen.getByText("75/100")).not.toHaveClass("near-limit", "limit-reached");
  });

  it("marks near-limit and at-limit counts with their respective states", () => {
    const { rerender } = render(<CharCount current={90} max={100} />);
    expect(screen.getByText("90/100")).toHaveClass("near-limit");

    rerender(<CharCount current={100} max={100} />);
    expect(screen.getByText("100/100")).toHaveClass("limit-reached");

    rerender(<CharCount current={110} max={100} />);
    expect(screen.getByText("110/100")).toHaveClass("limit-reached");
  });
});
