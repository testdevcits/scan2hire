import { render, screen } from "@testing-library/react";
import App from "./App";
jest.mock("./router/index", () => () => "App routes rendered");

test("renders the application route outlet", () => {
  render(<App />);
  expect(screen.getByText("App routes rendered")).toBeInTheDocument();
});
