import { create } from "zustand";
import { authClient } from "@/lib/auth-client";
import { type CurrentUser, getCurrentUser } from "./actions";

type UserStore = {
  user: CurrentUser | null;
  fetchUser: () => Promise<void>;
  signOut: () => Promise<void>;
};

export const useUserStore = create<UserStore>((set) => ({
  user: null,
  fetchUser: async () => set({ user: await getCurrentUser() }),
  signOut: async () => {
    await authClient.signOut();
    set({ user: null });
  },
}));

export default useUserStore;
