import { changeEmail } from "./changeEmail";
import { ProfileError } from "./errors";
import { userRepository } from "../users/userRepository";

function catchError(fn: () => unknown): ProfileError {
  try {
    fn();
  } catch (error) {
    if (error instanceof ProfileError) return error;
    throw error;
  }
  throw new Error("Expected ProfileError to be thrown");
}

beforeEach(() => {
  userRepository.reset();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("changeEmail", () => {
  it("changes the email, trimmed and lower-cased", () => {
    const user = changeEmail({ userId: 1, email: "  John.New@Example.com " });

    expect(user).toEqual({ id: 1, email: "john.new@example.com", username: "John_Doe" });
    expect(userRepository.findByEmail("john.new@example.com")?.id).toBe(1);
    expect(userRepository.findByEmail("john@example.com")).toBeUndefined();
  });

  it("rejects an invalid email and keeps the current one", () => {
    const error = catchError(() => changeEmail({ userId: 1, email: "not-an-email" }));

    expect(error.message).toBe("Please check the highlighted fields");
    expect(error.code).toBe("INVALID_INPUT");
    expect(error.fields).toEqual({ email: ["must be a valid email"] });
    expect(userRepository.findById(1)?.email).toBe("john@example.com");
  });

  it("rejects an email that belongs to another user", () => {
    const error = catchError(() => changeEmail({ userId: 1, email: "Olena@Example.com" }));

    expect(error.message).toBe("Email already registered");
    expect(error.code).toBe("EMAIL_TAKEN");
    expect(userRepository.findById(1)?.email).toBe("john@example.com");
    expect(userRepository.findById(2)?.email).toBe("olena@example.com");
  });

  it("does nothing when the new email equals the current one", () => {
    const updateEmail = jest.spyOn(userRepository, "updateEmail");

    const user = changeEmail({ userId: 1, email: " JOHN@example.com " });

    expect(user).toEqual({ id: 1, email: "john@example.com", username: "John_Doe" });
    expect(updateEmail).not.toHaveBeenCalled();
  });

  it("does nothing for the current email even if it fails today's format check", () => {
    userRepository.updateEmail(1, "legacy@localhost");
    const updateEmail = jest.spyOn(userRepository, "updateEmail");

    const user = changeEmail({ userId: 1, email: "Legacy@Localhost" });

    expect(user.email).toBe("legacy@localhost");
    expect(updateEmail).not.toHaveBeenCalled();
  });

  it("rejects an unknown user", () => {
    const error = catchError(() => changeEmail({ userId: 999, email: "new@example.com" }));

    expect(error.message).toBe("User not found");
    expect(error.code).toBe("USER_NOT_FOUND");
  });
});
