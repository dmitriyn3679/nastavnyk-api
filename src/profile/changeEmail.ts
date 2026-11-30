import { ProfileError } from "./errors";
import { userRepository, User } from "../users/userRepository";
import { normalizeEmail, validateEmail } from "../validation/email";

export interface ChangeEmailInput {
  userId: number;
  email: string;
}

export function changeEmail(input: ChangeEmailInput): User {
  const email = normalizeEmail(input.email);

  const user = userRepository.findById(input.userId);
  if (!user) throw new ProfileError("USER_NOT_FOUND");

  if (email === user.email) return user;

  const emailErrors = validateEmail(email);
  if (emailErrors.length) throw new ProfileError("INVALID_INPUT", { email: emailErrors });

  if (userRepository.findByEmail(email)) throw new ProfileError("EMAIL_TAKEN");

  return userRepository.updateEmail(user.id, email);
}
