import { toast } from "sonner";
import api, { setAuthSession } from "./axios";
import { normalizeApiError } from "./errorHelper.js";
import { getSafeRedirect } from "./authHelper";
import { redirect } from "react-router-dom";

async function handleRegister(
  { email, password, confirmPassword },
  redirectTo
) {
  // Client-side validation: match passwords
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return {
      success: false,
      error: [
        {
          field: "confirmPassword",
          message: "Passwords do not match",
        },
      ],
    };
  }

  try {
    const res = await api.post("/register", {
      email,
      password,
    });

    const { user, token } = res.data;

    setAuthSession(user, token);

    const channel = new BroadcastChannel("auth_channel");

    channel.postMessage({ type: "AUTH", user });
    channel.close();

    toast.success("Registration successful");

    return redirect(redirectTo);
  } catch (err) {
    return normalizeApiError(err);
  }
}

async function registerAction({ request }) {
  const formData = await request.formData();
  const data = Object.fromEntries(formData);
  const redirectTo = getSafeRedirect(request);

  return handleRegister(data, redirectTo);
}

export { registerAction };
