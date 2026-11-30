import { AUTH_CHANNEL_DETAILS } from "@/constants/authConstants";

class AuthChannel extends BroadcastChannel {
  constructor() {
    super(AUTH_CHANNEL_DETAILS.NAME);
  }

  static broadcastUser(user) {
    const channel = new AuthChannel();

    channel.postMessage({
      type: AUTH_CHANNEL_DETAILS.TYPE,
      user,
    });
    channel.close();
  }
}

export { AuthChannel };
