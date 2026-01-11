import { useState, useMemo } from 'react';
import { Plus, LayoutGrid, Eye, Users, BarChart3, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PopupForm } from '@/components/admin/PopupForm';
import { PopupCard } from '@/components/admin/PopupCard';
import { PopupPreview } from '@/components/admin/PopupPreview';
import { StatsCard } from '@/components/admin/StatsCard';
import {
  usePopupsWithStats,
  useCreatePopup,
  useUpdatePopup,
  useDeletePopup,
} from '@/hooks/usePopupHero';

const AdminPopupPage = () => {
  const { data: popups, isLoading, error } = usePopupsWithStats();
  const createPopup = useCreatePopup();
  const updatePopup = useUpdatePopup();
  const deletePopup = useDeletePopup();

  // Log any errors
  if (error) {
    console.error('Error loading popups:', error);
  }

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPopup, setEditingPopup] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [previewPopup, setPreviewPopup] = useState(null);

  const stats = useMemo(() => {
    if (!popups) return { total: 0, active: 0, views: 0, sessions: 0 };
    return {
      total: popups.length,
      active: popups.filter((p) => p.is_active).length,
      views: popups.reduce((sum, p) => sum + (p.views_count || 0), 0),
      sessions: popups.reduce((sum, p) => sum + (p.unique_sessions || 0), 0),
    };
  }, [popups]);

  const handleCreate = (data) => {
    createPopup.mutate(data, {
      onSuccess: () => {
        setIsFormOpen(false);
      },
    });
  };

  const handleUpdate = (data) => {
    if (!editingPopup) return;
    updatePopup.mutate(
      { id: editingPopup.id, ...data },
      {
        onSuccess: () => {
          setEditingPopup(null);
        },
      }
    );
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deletePopup.mutate(deleteId, {
      onSuccess: () => {
        setDeleteId(null);
      },
    });
  };

  const handleToggleActive = (popup) => {
    updatePopup.mutate({ id: popup.id, is_active: !popup.is_active });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-primary to-primary/60">
              <LayoutGrid className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl">Popup Hero</h1>
              <p className="text-sm text-muted-foreground">Management System</p>
            </div>
          </div>
          <Button onClick={() => setIsFormOpen(true)} className="gap-2 gradient-primary">
            <Plus className="h-4 w-4" />
            Create Popup
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Popups"
            value={stats.total}
            icon={LayoutGrid}
          />
          <StatsCard
            title="Active Now"
            value={stats.active}
            icon={BarChart3}
          />
          <StatsCard
            title="Total Views"
            value={stats.views.toLocaleString()}
            icon={Eye}
          />
          <StatsCard
            title="Unique Sessions"
            value={stats.sessions.toLocaleString()}
            icon={Users}
          />
        </section>

        <section>
          <h2 className="font-display font-semibold text-lg mb-4">All Popups</h2>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 bg-muted rounded-lg animate-pulse" />
              ))}
            </div>
          ) : popups && popups.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {popups.map((popup) => (
                <PopupCard
                  key={popup.id}
                  popup={popup}
                  onEdit={setEditingPopup}
                  onDelete={setDeleteId}
                  onToggleActive={handleToggleActive}
                  onPreview={setPreviewPopup}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-card rounded-xl border border-dashed">
              <div className="p-4 rounded-full bg-muted inline-block mb-4">
                <LayoutGrid className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="font-display font-semibold text-lg mb-2">No popups yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first popup to get started
              </p>
              <Button onClick={() => setIsFormOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Create Popup
              </Button>
            </div>
          )}
        </section>
      </main>

      {(isFormOpen || editingPopup) && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 flex items-center justify-between p-4 border-b bg-background">
              <h2 className="font-display text-xl">
                {editingPopup ? 'Edit Popup' : 'Create New Popup'}
              </h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingPopup(null);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="p-4">
              <PopupForm
                popup={editingPopup}
                onSubmit={editingPopup ? handleUpdate : handleCreate}
                onCancel={() => {
                  setIsFormOpen(false);
                  setEditingPopup(null);
                }}
                isLoading={createPopup.isPending || updatePopup.isPending}
              />
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <div className="p-6 space-y-4">
              <h2 className="font-display font-semibold text-lg">Delete Popup</h2>
              <p className="text-sm text-muted-foreground">
                Are you sure you want to delete this popup? This action cannot be undone.
                All view statistics will also be deleted.
              </p>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setDeleteId(null)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={deletePopup.isPending}
                  className="flex-1"
                >
                  Delete
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {previewPopup && (
        <PopupPreview
          popup={previewPopup}
          onClose={() => setPreviewPopup(null)}
        />
      )}
    </div>
  );
};

export default AdminPopupPage;
