import { redirect } from "react-router-dom";
import { toast } from "sonner";
import api, { setAuthSession } from "./axios";
import { normalizeApiError } from "./errorHelper.js";
import { getSafeRedirect } from "./authHelper";

async function handleLogin({ email, password }, redirectTo) {
  try {
    const res = await api.post("/login", {
      email,
      password,
    });

    const { token, user } = res.data;

    setAuthSession(user, token);

    const channel = new BroadcastChannel("auth_channel");
    channel.postMessage({ type: "AUTH", user });
    channel.close();

    toast.success("Login successful! Welcome back!");
    return redirect(redirectTo);
  } catch (err) {
    const status = err?.status;

    if (status === 409) {
      throw redirect(redirectTo);
    }

    return normalizeApiError(err);
  }
}

async function loginAction({ request }) {
  const formData = await request.formData();
  const data = Object.fromEntries(formData);
  const redirectTo = getSafeRedirect(request);

  return handleLogin(data, redirectTo);
}

export { loginAction };
