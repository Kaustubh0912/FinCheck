// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { SplitOptionsSection } from "./SplitOptionsSection";

describe("SplitOptionsSection", () => {
  it("shows equal-share controls and clamps the people count at two", () => {
    const onSplitModeChange = vi.fn();
    const onNumPeopleChange = vi.fn();
    render(
      <SplitOptionsSection splitMode="equal" onSplitModeChange={onSplitModeChange}
        numPeople={2} onNumPeopleChange={onNumPeopleChange} amount="30" myShare=""
        onMyShareChange={vi.fn()} symbol="$" />
    );

    expect(screen.getByText("Your share: $15.00")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons[2]).toBeDisabled();
    fireEvent.click(buttons[2]);
    expect(onNumPeopleChange).not.toHaveBeenCalled();
    fireEvent.click(buttons[3]);
    const increment = onNumPeopleChange.mock.calls[0]?.[0] as (count: number) => number;
    expect(increment(2)).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: /Unequal/i }));
    expect(onSplitModeChange).toHaveBeenCalledWith("unequal");
  });

  it("shows a manual share input in unequal mode and supports decrement", () => {
    const onSplitModeChange = vi.fn();
    const onNumPeopleChange = vi.fn();
    const onMyShareChange = vi.fn();
    const { rerender } = render(
      <SplitOptionsSection splitMode="unequal" onSplitModeChange={onSplitModeChange}
        numPeople={4} onNumPeopleChange={onNumPeopleChange} amount="0" myShare="8.50"
        onMyShareChange={onMyShareChange} symbol="₹" />
    );

    const input = screen.getByPlaceholderText("0");
    fireEvent.change(input, { target: { value: "9.25" } });
    expect(onMyShareChange).toHaveBeenCalledWith("9.25");
    expect(screen.queryByText(/Your share:/)).not.toBeInTheDocument();

    rerender(
      <SplitOptionsSection splitMode="equal" onSplitModeChange={onSplitModeChange}
        numPeople={4} onNumPeopleChange={onNumPeopleChange} amount="40" myShare=""
        onMyShareChange={onMyShareChange} symbol="₹" />
    );
    const decrement = screen.getAllByRole("button")[2];
    fireEvent.click(decrement);
    const reduce = onNumPeopleChange.mock.calls[0]?.[0] as (count: number) => number;
    expect(reduce(4)).toBe(3);
    expect(reduce(2)).toBe(2);
  });
});
