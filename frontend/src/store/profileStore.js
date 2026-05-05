import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useProfileStore = create(
  persist(
    (set) => ({
      profiles: [],
      activeProfileId: null,

      setProfiles: (profiles) => {
        set({ profiles });
        // Set active profile to owner profile if not set
        if (profiles.length > 0) {
          const ownerProfile = profiles.find(p => p.is_owner);
          set((state) => ({ 
            activeProfileId: state.activeProfileId || (ownerProfile ? ownerProfile.id : profiles[0].id) 
          }));
        }
      },

      setActiveProfile: (profileId) => set({ activeProfileId: profileId }),

      addProfile: (profile) =>
        set((state) => ({ profiles: [...state.profiles, profile] })) ,

      updateProfile: (id, data) =>
        set((state) => ({
          profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...data } : p)),
        })),

      removeProfile: (id) =>
        set((state) => ({
          profiles: state.profiles.filter((p) => p.id !== id),
          activeProfileId: state.activeProfileId === id ? null : state.activeProfileId,
        })),
    }),
    {
      name: 'profile-storage',
      partialize: (state) => ({
        profiles: state.profiles,
        activeProfileId: state.activeProfileId,
      }),
    }
  )
);

export default useProfileStore;