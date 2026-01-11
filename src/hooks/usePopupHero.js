import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { toast } from '@/components/ui/use-toast';

// Fetch all popups for admin
export const useAllPopups = () => {
  return useQuery({
    queryKey: ['popups', 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('popup_hero')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });
};

// Fetch popup with view stats
export const usePopupsWithStats = () => {
  return useQuery({
    queryKey: ['popups', 'with-stats'],
    queryFn: async () => {
      try {
        const { data: popups, error: popupsError } = await supabase
          .from('popup_hero')
          .select('*')
          .order('created_at', { ascending: false });

        if (popupsError) {
          console.error('Error fetching popups:', popupsError);
          throw popupsError;
        }

        const { data: views, error: viewsError } = await supabase
          .from('popup_hero_views')
          .select('popup_id, session_id')
          .order('created_at', { ascending: false });

        if (viewsError) {
          console.error('Error fetching popup views:', viewsError);
          throw viewsError;
        }

        console.log('Total popups:', popups?.length, 'Total views:', views?.length);

        const popupsWithStats = (popups || []).map((popup) => {
          const popupViews = (views || []).filter((v) => v.popup_id === popup.id);
          const uniqueSessions = new Set(popupViews.map((v) => v.session_id)).size;

          console.log(`Popup "${popup.title}": ${popupViews.length} views, ${uniqueSessions} unique sessions`);

          return {
            ...popup,
            views_count: popupViews.length,
            unique_sessions: uniqueSessions,
          };
        });

        return popupsWithStats;
      } catch (error) {
        console.error('Error in usePopupsWithStats:', error);
        throw error;
      }
    },
    refetchInterval: 5000, // Refetch every 5 seconds to get latest stats
  });
};

// Fetch active popup for public display
export const useActivePopup = () => {
  return useQuery({
    queryKey: ['popups', 'active'],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('popup_hero')
        .select('*')
        .eq('is_active', true)
        .lte('start_date', now)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data || null;
    },
  });
};

// Create popup
export const useCreatePopup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (popup) => {
      const { data, error } = await supabase
        .from('popup_hero')
        .insert(popup)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['popups'] });
      toast({
        title: 'Success',
        description: 'Popup created successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to create popup: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
};

// Update popup
export const useUpdatePopup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...popup }) => {
      const { data, error } = await supabase
        .from('popup_hero')
        .update(popup)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['popups'] });
      toast({
        title: 'Success',
        description: 'Popup updated successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update popup: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
};

// Delete popup
export const useDeletePopup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('popup_hero')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['popups'] });
      toast({
        title: 'Success',
        description: 'Popup deleted successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to delete popup: ${error.message}`,
        variant: 'destructive',
      });
    },
  });
};

// Record popup view
export const useRecordView = () => {
  return useMutation({
    mutationFn: async ({ popupId, sessionId }) => {
      const { error } = await supabase
        .from('popup_hero_views')
        .insert({
          popup_id: popupId,
          session_id: sessionId,
        });

      if (error && !error.message.includes('duplicate')) {
        throw error;
      }
    },
  });
};
